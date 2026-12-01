package model

import "time"

// Version identifies the RADAR Go engine build.
const Version = "0.1.0"

// Device represents a mapped host observed via DHCP, ARP, or traffic logs.
type Device struct {
	ID            string    `json:"id"`
	IP            string    `json:"ip"`
	MAC           string    `json:"mac"`
	Hostname      string    `json:"hostname"`
	Label         string    `json:"label"`
	Owner         string    `json:"owner"`
	Group         string    `json:"group"`
	Interface     string    `json:"interface"`
	RxBytes       int64     `json:"rxBytes"`
	TxBytes       int64     `json:"txBytes"`
	QueryCount    int       `json:"queryCount"`
	TopCategory   string    `json:"topCategory"`
	LastSeen      time.Time `json:"lastSeen"`
	RouterSource  string    `json:"routerSource"`
}

// Observation represents one observable network metadata event (DNS query,
// connection metadata, or RouterOS firewall/accounting log).
type Observation struct {
	ID          string    `json:"id"`
	Timestamp   time.Time `json:"timestamp"`
	SourceIP    string    `json:"sourceIp"`
	DeviceID    string    `json:"deviceId"`
	DeviceLabel string    `json:"deviceLabel"`
	Domain      string    `json:"domain"`
	Category    string    `json:"category"`
	MatchedRule string    `json:"matchedRule"`
	Protocol    string    `json:"protocol"`
	Port        int       `json:"port"`
	RxBytes     int64     `json:"rxBytes"`
	TxBytes     int64     `json:"txBytes"`
	SignalType  string    `json:"signalType"` // "dns", "connection", "dhcp", "mikrotik-syslog"
	Router      string    `json:"router"`
}

// CategoryStat aggregates observable traffic by domain category.
type CategoryStat struct {
	Category   string  `json:"category"`
	Queries    int     `json:"queries"`
	TotalBytes int64   `json:"totalBytes"`
	SharePct   float64 `json:"sharePct"`
	TopDomains []string `json:"topDomains"`
}

// TrafficBucket represents an hourly traffic pattern point.
type TrafficBucket struct {
	HourLabel  string `json:"hourLabel"`
	RxBytes    int64  `json:"rxBytes"`
	TxBytes    int64  `json:"txBytes"`
	Queries    int    `json:"queries"`
}

// ClassificationResult explains how RADAR categorized an observable domain.
type ClassificationResult struct {
	Domain      string `json:"domain"`
	Normalized  string `json:"normalized"`
	Category    string `json:"category"`
	MatchedRule string `json:"matchedRule"`
	Confidence  string `json:"confidence"`
	Note        string `json:"note"`
}

// Overview is the complete snapshot served by /api/v1/overview.
type Overview struct {
	Engine        string          `json:"engine"`
	Version       string          `json:"version"`
	GeneratedAt   time.Time       `json:"generatedAt"`
	TotalRxBytes  int64           `json:"totalRxBytes"`
	TotalTxBytes  int64           `json:"totalTxBytes"`
	ActiveDevices int             `json:"activeDevices"`
	TotalSignals  int             `json:"totalSignals"`
	TopCategory   string          `json:"topCategory"`
	PeakHour      string          `json:"peakHour"`
	Categories    []CategoryStat  `json:"categories"`
	TrafficSeries []TrafficBucket `json:"trafficSeries"`
	Devices       []Device        `json:"devices"`
	Observations  []Observation   `json:"observations"`
}

// IngestResult summarizes a MikroTik log ingestion batch.
type IngestResult struct {
	ParsedCount    int           `json:"parsedCount"`
	SkippedCount   int           `json:"skippedCount"`
	NewDevices     int           `json:"newDevices"`
	Observations   []Observation `json:"observations"`
	Warnings       []string      `json:"warnings,omitempty"`
}

// StateSnapshot is persisted to disk in offline-first JSON format.
type StateSnapshot struct {
	Version      string        `json:"version"`
	SavedAt      time.Time     `json:"savedAt"`
	Devices      []Device      `json:"devices"`
	Observations []Observation `json:"observations"`
}
