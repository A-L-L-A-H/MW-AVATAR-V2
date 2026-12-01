package server

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/avatar-workshop/radar/internal/classifier"
	"github.com/avatar-workshop/radar/internal/engine"
	"github.com/avatar-workshop/radar/internal/mikrotik"
	"github.com/avatar-workshop/radar/internal/model"
	"github.com/avatar-workshop/radar/internal/store"
)

const (
	maxBodyBytes     = 256 << 10 // 256 KiB per JSON payload
	maxIngestLines   = 500
	maxDomainLength  = 253
	maxLabelLength   = 80
)

// Handler serves RADAR's local HTTP API.
type Handler struct {
	store *store.MemoryStore
	mux   *http.ServeMux
}

// NewHandler constructs the HTTP API router backed by the local store.
func NewHandler(st *store.MemoryStore) *Handler {
	h := &Handler{
		store: st,
		mux:   http.NewServeMux(),
	}
	h.mux.HandleFunc("/api/v1/health", h.handleHealth)
	h.mux.HandleFunc("/api/v1/overview", h.handleOverview)
	h.mux.HandleFunc("/api/v1/devices", h.handleDevices)
	h.mux.HandleFunc("/api/v1/devices/map", h.handleDeviceMap)
	h.mux.HandleFunc("/api/v1/events", h.handleEvents)
	h.mux.HandleFunc("/api/v1/ingest", h.handleIngest)
	h.mux.HandleFunc("/api/v1/classify", h.handleClassify)
	h.mux.HandleFunc("/api/v1/report", h.handleReport)
	return h
}

// ServeHTTP applies baseline security headers before delegating to routes.
func (h *Handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("X-Frame-Options", "DENY")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.Header().Set("Cache-Control", "no-store")
	h.mux.ServeHTTP(w, r)
}

func (h *Handler) handleHealth(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"engine":  "radar-go",
		"version": model.Version,
		"time":    time.Now().UTC().Format(time.RFC3339),
	})
}

func (h *Handler) handleOverview(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	devices, obs := h.store.Snapshot()
	overview := engine.BuildOverview(devices, obs, time.Now().UTC())
	writeJSON(w, http.StatusOK, overview)
}

func (h *Handler) handleDevices(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	devices, obs := h.store.Snapshot()
	overview := engine.BuildOverview(devices, obs, time.Now().UTC())
	writeJSON(w, http.StatusOK, map[string]any{"devices": overview.Devices})
}

func (h *Handler) handleEvents(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	devices, obs := h.store.Snapshot()
	overview := engine.BuildOverview(devices, obs, time.Now().UTC())
	writeJSON(w, http.StatusOK, map[string]any{"observations": overview.Observations})
}

func (h *Handler) handleDeviceMap(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req struct {
		DeviceID string `json:"deviceId"`
		Label    string `json:"label"`
		Owner    string `json:"owner"`
		Group    string `json:"group"`
	}
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	req.DeviceID = strings.TrimSpace(req.DeviceID)
	req.Label = strings.TrimSpace(req.Label)
	req.Owner = strings.TrimSpace(req.Owner)
	req.Group = strings.TrimSpace(req.Group)

	if req.DeviceID == "" {
		writeError(w, http.StatusBadRequest, "deviceId is required")
		return
	}
	if len(req.Label) > maxLabelLength || len(req.Owner) > maxLabelLength || len(req.Group) > maxLabelLength {
		writeError(w, http.StatusBadRequest, "label, owner, and group must be 80 characters or fewer")
		return
	}
	if req.Label == "" && req.Owner == "" && req.Group == "" {
		writeError(w, http.StatusBadRequest, "provide at least one field to update")
		return
	}

	dev, ok := h.store.UpdateDeviceMapping(req.DeviceID, req.Label, req.Owner, req.Group)
	if !ok {
		writeError(w, http.StatusNotFound, "device not found")
		return
	}
	devices, obs := h.store.Snapshot()
	overview := engine.BuildOverview(devices, obs, time.Now().UTC())
	writeJSON(w, http.StatusOK, map[string]any{
		"device":   dev,
		"overview": overview,
	})
}

func (h *Handler) handleIngest(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req struct {
		Router string `json:"router"`
		RawLog string `json:"rawLog"`
	}
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if strings.TrimSpace(req.RawLog) == "" {
		writeError(w, http.StatusBadRequest, "rawLog is required")
		return
	}
	if len(strings.Split(req.RawLog, "\n")) > maxIngestLines {
		writeError(w, http.StatusBadRequest, "maximum 500 log lines per request")
		return
	}

	batch := mikrotik.ParseLines(req.RawLog, req.Router, time.Now().UTC())
	if len(batch.Devices) == 0 && len(batch.Observations) == 0 {
		writeError(w, http.StatusBadRequest, "no valid MikroTik DNS, DHCP, firewall, or CSV lines found")
		return
	}

	newFromDHCP := h.store.UpsertDevices(batch.Devices)
	newFromObs := h.store.AddObservations(batch.Observations)
	devices, obs := h.store.Snapshot()
	overview := engine.BuildOverview(devices, obs, time.Now().UTC())

	writeJSON(w, http.StatusOK, map[string]any{
		"result": model.IngestResult{
			ParsedCount:  len(batch.Observations) + len(batch.Devices),
			SkippedCount: batch.Skipped,
			NewDevices:   newFromDHCP + newFromObs,
			Observations: batch.Observations,
			Warnings:     batch.Warnings,
		},
		"overview": overview,
	})
}

func (h *Handler) handleClassify(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req struct {
		Domain string `json:"domain"`
	}
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	domain := strings.TrimSpace(req.Domain)
	if domain == "" || len(domain) > maxDomainLength {
		writeError(w, http.StatusBadRequest, "domain must be between 1 and 253 characters")
		return
	}
	writeJSON(w, http.StatusOK, classifier.Classify(domain))
}

func (h *Handler) handleReport(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	format := r.URL.Query().Get("format")
	if format == "" {
		format = "json"
	}
	devices, obs := h.store.Snapshot()
	overview := engine.BuildOverview(devices, obs, time.Now().UTC())
	body, contentType, err := engine.FormatReport(overview, format)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	w.Header().Set("Content-Type", contentType)
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(body))
}

func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return errors.New("invalid JSON request body")
	}
	return nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
