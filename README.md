# Hospital Bed & Resource Management System

Production-oriented React + Node.js + PostgreSQL + Redis stack for live bed, patient, staff, equipment, alert, analytics, report, and audit workflows.

## Quick Start

```bash
docker compose up --build
```

Open:

- App: http://localhost
- Backend health: http://localhost:5000/health
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (`admin` / `admin`)
- pgAdmin: http://localhost:5050 (`admin@hospital.local` / `admin`)
- Redis Commander: http://localhost:8081

Seeded app login:

- Email: `admin@hospital.local`
- Password: `Admin123!`

## Local Development

```bash
cd backend
npm install
npm run dev

cd ../frontend
npm install
npm run dev
```

## Verification

```bash
cd backend && npm test && npm run lint
cd ../frontend && npm test && npm run lint && npm run build
docker compose config
```

## Included Capabilities

- JWT access tokens plus Redis-backed 7-day refresh sessions.
- Redis response caching, invalidation, Pub/Sub Socket.io adapter, sliding-window rate limiting, Bull alert queue, and distributed bed-assignment locks.
- Role-based access for `ADMIN`, `DOCTOR`, `NURSE`, and `VIEWER`.
- Real-time events for bed, patient, staff, equipment, alert, and dashboard updates.
- Auto-alert rules for high occupancy, low equipment stock, and staff-to-patient ratio.
- PDF and XLSX report exports.
- QR code endpoint per bed.
- Audit logging for authenticated mutating API actions.
- Prometheus custom metrics and pre-provisioned Grafana dashboard.
- GitHub Actions pipeline for lint, tests, Docker build, push, and SSH deploy.
