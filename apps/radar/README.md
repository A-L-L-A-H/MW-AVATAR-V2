# RADAR — MikroTik-First Network Activity & Usage Analytics (Go)

**Product File 001** from AVATAR — Independent Systems Workshop.

RADAR observes router-level network metadata (DNS signals, DHCP leases, interface counters, and MikroTik syslog/REST snapshots) to give you a clear picture of local network activity **without decrypting HTTPS or inspecting private payloads**.

## Design Principles

- **MikroTik-first**: Native parser for RouterOS DNS/firewall/DHCP syslog lines and optional RouterOS REST API collector.
- **Offline-first & Self-hosted**: Zero external cloud dependencies, standard-library Go binary, local JSON state persistence, binds to `127.0.0.1:8787` by default.
- **Honest Observability**: Classifies observable domain metadata and traffic patterns without claiming visibility into encrypted TLS bodies.

## CLI Usage

```bash
# Start local HTTP API daemon with deterministic demo seed data
go run ./cmd/radar serve --addr 127.0.0.1:8787 --seed

# Start local daemon persisting state to a local JSON file
go run ./cmd/radar serve --addr 127.0.0.1:8787 --data ./data/radar-state.json

# Classify one or more observable domains
go run ./cmd/radar classify api.github.com rr1.googlevideo.com graph.instagram.com

# Analyze a MikroTik syslog / DNS export file and print a summary
go run ./cmd/radar analyze --file ./mikrotik.log --format markdown

# Generate a usage report from local state (json, csv, or markdown)
go run ./cmd/radar report --data ./data/radar-state.json --format csv

# Run all unit tests
go test -v ./...
```

## HTTP API Endpoints

| Method | Path | Description |
| ------ | ---- | ----------- |
| `GET` | `/api/v1/health` | Health check and engine metadata |
| `GET` | `/api/v1/overview` | Full analytics snapshot (KPIs, hourly traffic, categories, devices, observations) |
| `GET` | `/api/v1/devices` | Mapped devices with bandwidth and observation counts |
| `POST` | `/api/v1/devices/map` | Update device friendly name, owner, or group mapping |
| `GET` | `/api/v1/events` | Recent observable DNS/traffic events |
| `POST` | `/api/v1/ingest` | Parse & ingest raw MikroTik RouterOS syslog / DNS / DHCP lines |
| `POST` | `/api/v1/classify` | Classify an observable domain using RADAR's rule set |
| `GET` | `/api/v1/report?format=json\|csv\|markdown` | Export usage report |
