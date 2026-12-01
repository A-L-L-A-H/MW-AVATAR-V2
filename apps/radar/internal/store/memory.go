package store

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/avatar-workshop/radar/internal/model"
)

const maxStoredObservations = 2000

// MemoryStore holds RADAR devices and observations in memory with optional
// local JSON file persistence (offline-first).
type MemoryStore struct {
	mu           sync.RWMutex
	dataFile     string
	devices      map[string]model.Device
	observations []model.Observation
}

// New creates a new MemoryStore. If dataFile exists on disk it loads it;
// otherwise if seedDemo is true it seeds deterministic MikroTik workshop data.
func New(dataFile string, seedDemo bool) (*MemoryStore, error) {
	s := &MemoryStore{
		dataFile:     strings.TrimSpace(dataFile),
		devices:      make(map[string]model.Device),
		observations: make([]model.Observation, 0, 128),
	}

	if s.dataFile != "" {
		if err := s.loadFromDisk(); err != nil && !errors.Is(err, os.ErrNotExist) {
			return nil, err
		}
	}

	if len(s.devices) == 0 && len(s.observations) == 0 && seedDemo {
		devices, observations := DefaultSeed(time.Now().UTC())
		for _, d := range devices {
			s.devices[d.ID] = d
		}
		s.observations = append(s.observations, observations...)
	}

	return s, nil
}

// Snapshot returns copies of all devices and observations.
func (s *MemoryStore) Snapshot() ([]model.Device, []model.Observation) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	devices := make([]model.Device, 0, len(s.devices))
	for _, d := range s.devices {
		devices = append(devices, d)
	}
	sort.Slice(devices, func(i, j int) bool {
		return devices[i].IP < devices[j].IP
	})

	obs := make([]model.Observation, len(s.observations))
	copy(obs, s.observations)
	return devices, obs
}

// UpsertDevices inserts or merges device records and returns how many were newly created.
func (s *MemoryStore) UpsertDevices(incoming []model.Device) int {
	s.mu.Lock()
	defer s.mu.Unlock()

	created := 0
	for _, d := range incoming {
		if d.ID == "" {
			continue
		}
		existing, ok := s.devices[d.ID]
		if !ok {
			s.devices[d.ID] = d
			created++
			continue
		}
		if d.MAC != "" {
			existing.MAC = d.MAC
		}
		if d.Hostname != "" {
			existing.Hostname = d.Hostname
		}
		if existing.Label == "" || existing.Label == existing.IP {
			existing.Label = d.Label
		}
		if d.LastSeen.After(existing.LastSeen) {
			existing.LastSeen = d.LastSeen
		}
		s.devices[d.ID] = existing
	}

	_ = s.persistLocked()
	return created
}

// AddObservations records parsed network signals and ensures each source IP has a device entry.
func (s *MemoryStore) AddObservations(incoming []model.Observation) int {
	s.mu.Lock()
	defer s.mu.Unlock()

	newDevices := 0
	for i := range incoming {
		obs := incoming[i]
		dev, exists := s.devices[obs.DeviceID]
		if !exists {
			dev = model.Device{
				ID:           obs.DeviceID,
				IP:           obs.SourceIP,
				MAC:          "OBSERVED-L3",
				Hostname:     obs.SourceIP,
				Label:        "Host " + obs.SourceIP,
				Owner:        "Unassigned",
				Group:        "LAN",
				Interface:    "bridge-local",
				LastSeen:     obs.Timestamp,
				RouterSource: obs.Router,
			}
			s.devices[dev.ID] = dev
			newDevices++
		} else if obs.Timestamp.After(dev.LastSeen) {
			dev.LastSeen = obs.Timestamp
			s.devices[dev.ID] = dev
		}
		obs.DeviceLabel = dev.Label
		s.observations = append([]model.Observation{obs}, s.observations...)
	}

	if len(s.observations) > maxStoredObservations {
		s.observations = s.observations[:maxStoredObservations]
	}

	_ = s.persistLocked()
	return newDevices
}

// UpdateDeviceMapping updates user-defined identity metadata for an existing device.
func (s *MemoryStore) UpdateDeviceMapping(id, label, owner, group string) (model.Device, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()

	dev, ok := s.devices[id]
	if !ok {
		return model.Device{}, false
	}
	if strings.TrimSpace(label) != "" {
		dev.Label = strings.TrimSpace(label)
	}
	if strings.TrimSpace(owner) != "" {
		dev.Owner = strings.TrimSpace(owner)
	}
	if strings.TrimSpace(group) != "" {
		dev.Group = strings.TrimSpace(group)
	}
	s.devices[id] = dev

	for i := range s.observations {
		if s.observations[i].DeviceID == id {
			s.observations[i].DeviceLabel = dev.Label
		}
	}

	_ = s.persistLocked()
	return dev, true
}

func (s *MemoryStore) loadFromDisk() error {
	raw, err := os.ReadFile(s.dataFile)
	if err != nil {
		return err
	}
	var snap model.StateSnapshot
	if err := json.Unmarshal(raw, &snap); err != nil {
		return err
	}
	for _, d := range snap.Devices {
		s.devices[d.ID] = d
	}
	s.observations = snap.Observations
	return nil
}

func (s *MemoryStore) persistLocked() error {
	if s.dataFile == "" {
		return nil
	}
	dir := filepath.Dir(s.dataFile)
	if err := os.MkdirAll(dir, 0o750); err != nil {
		return err
	}
	devices := make([]model.Device, 0, len(s.devices))
	for _, d := range s.devices {
		devices = append(devices, d)
	}
	snap := model.StateSnapshot{
		Version:      model.Version,
		SavedAt:      time.Now().UTC(),
		Devices:      devices,
		Observations: s.observations,
	}
	encoded, err := json.MarshalIndent(snap, "", "  ")
	if err != nil {
		return err
	}
	tmp := s.dataFile + ".tmp"
	if err := os.WriteFile(tmp, encoded, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.dataFile)
}
