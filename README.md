# AVATAR Monorepo

Independent Systems Workshop monorepo containing the public web presence and the Go-powered **RADAR** network analytics tool.

## Workspace Layout

```text
.
├── apps/
│   ├── web/            # Next.js 16 bilingual website (EN/ID) + RADAR Live Workbench
│   └── radar/          # Go 1.23+ MikroTik-first, offline-first network analytics engine & CLI
├── package.json        # Monorepo root scripts
├── pnpm-workspace.yaml # Workspace definition
└── .env.example        # Configurable environment variables (no secrets)
```

## Quickstart

### 1. Web App (`apps/web`)
```bash
npm run dev      # Starts Next.js on http://localhost:3000
npm run build    # Production build for apps/web
npm run lint     # TypeScript check for apps/web
npm run test:web # Runs unit tests for shared RADAR analytics logic
```

### 2. RADAR Go Engine (`apps/radar`)
Requires Go 1.23+ (zero external dependencies; uses Go standard library only):
```bash
npm run radar:test   # Run Go unit tests across classifier, parser, analytics, and HTTP API
npm run radar:build  # Compile binary to apps/radar/bin/radar
npm run radar:serve  # Start local RADAR API daemon on http://127.0.0.1:8787
```

When `RADAR_API_URL=http://127.0.0.1:8787` is set for `apps/web`, the server-side `/api/radar` route connects live to the Go daemon. Without a running daemon, `/api/radar` falls back cleanly to an identical in-memory analytics engine so the interactive workbench remains functional offline.
