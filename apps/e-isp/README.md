# AVATAR E-ISP (`apps/e-isp`)

Standalone portable ISP & RT/RW Net billing engine written in zero-dependency Go (stdlib only).

**Architecture Boundary:**
- `apps/radar` (`127.0.0.1:8787`) = **Mata Router** (MikroTik discovery, DNS/DHCP/PPPoE telemetry, analytics).
- `apps/e-isp` (`127.0.0.1:8788`) = **Kasir & Eksekutor Portabel** (consumes router discovery from RADAR via HTTP or offline JSON file, issues monthly bills & EMVCo QRIS with CRC16-CCITT, auto-restores isolated lines on payment, and exports sanitized RouterOS v7 `.rsc` execution packs).

## Quick Start

```bash
# 1. Run RADAR daemon (router reader)
npm run radar:serve

# 2. Run E-ISP standalone billing daemon (pairs with RADAR)
npm run eisp:serve

# 3. Or execute one-shot CLI operations anytime from a laptop / mini PC / STB
cd apps/e-isp
go run ./cmd/eisp sync --radar http://127.0.0.1:8787 --data ./data/eisp-ledger.json
go run ./cmd/eisp bill --data ./data/eisp-ledger.json
go run ./cmd/eisp script --data ./data/eisp-ledger.json
```

## Web Bridge Configuration

Set `EISP_API_URL=http://127.0.0.1:8788` in `apps/web` server environment to connect `/api/eisp` directly to your local `apps/e-isp` daemon. When unset or unreachable, the web workbench falls back cleanly to its deterministic portable simulator.
