# Manggala AI Marketing OS

AI Marketing Operating System untuk bisnis modern Indonesia.

Bukan sekadar AI content generator — ini operating system marketing dengan
**brand memory**, **multi-agent workflow**, **autonomous campaigns**, dan
**auto-posting pipeline**.

## Quick start (10 menit)

```bash
# Backend
cd backend
npm install
# Edit .env (DATABASE_URL, JWT_SECRET, AI_API_KEY) — lihat docs/06-configuration.md
npm run db:push -- --force
npm run start:dev
# → http://localhost:4000/api

# Frontend
cd frontend
npm install
# .env.local: NEXT_PUBLIC_API_URL=http://localhost:4000/api
npm run dev
# → http://localhost:3000
```

Buka `http://localhost:3000`, klik **Get Started**, register, dan generate caption pertama Anda.

## Status

✅ **Phase 1-4 selesai** sesuai PRD section 15. 19 modul backend, 19 routes
frontend, 60+ API endpoints, 19 tabel DB. Tested end-to-end dengan real AI
provider (Gemini).

⚠️ **Production hardening** masih pending: image hosting (S3), Meta App
registration, error monitoring, distributed worker queue.

## Dokumentasi

📚 **Lengkap di [`docs/`](./docs/)**:

| Dokumen | Untuk |
|---------|-------|
| [01 — Overview](./docs/01-overview.md) | Apa platform ini |
| [02 — Quick Start](./docs/02-quick-start.md) | Setup dari nol |
| [03 — Architecture](./docs/03-architecture.md) | Stack, modul, DB |
| [04 — User Manual](./docs/04-user-manual.md) | Cara pakai tiap fitur |
| [05 — API Reference](./docs/05-api-reference.md) | Semua endpoint |
| [06 — Configuration](./docs/06-configuration.md) | Env vars |
| [07 — Operations](./docs/07-operations.md) | Run, monitor, scale |
| [08 — Production Setup](./docs/08-production-setup.md) | Deploy production |
| [09 — Troubleshooting](./docs/09-troubleshooting.md) | Error & solusi |
| [10 — Roadmap](./docs/10-roadmap.md) | Changelog + next phases |

Mulai dari [`docs/README.md`](./docs/README.md) untuk navigation.

## Stack

**Frontend**: Next.js 16, TypeScript, TailwindCSS v4, Zustand
**Backend**: NestJS 10, Drizzle ORM, Passport JWT
**Database**: Turso libSQL (managed serverless SQLite)
**AI**: Provider-agnostic (Gemini/OpenAI/Z.ai/Groq/OpenRouter via OpenAI-compat)

## Struktur

```
ToolMarketing/
├── prd.md                  # Product Requirements
├── README.md               # ← Anda di sini
├── docs/                   # Dokumentasi lengkap
│   ├── README.md           # Index
│   ├── 01-overview.md
│   ├── ...
│   └── 10-roadmap.md
├── backend/                # NestJS API + worker
│   ├── src/                # 19 modules
│   ├── package.json
│   └── .env                # (gitignored)
└── frontend/               # Next.js dashboard
    ├── src/                # 19 routes
    ├── package.json
    └── .env.local          # (gitignored)
```

## Fitur

**Phase 1 — Foundation**
Auth multi-tenant, Brand Brain, AI Studio (6 generators), Memory Engine,
BYOK Settings, Audit Log + Rate Limiting

**Phase 2 — Workflow**
Multi-agent Workflow Engine, Approval polish (comments + activity + bulk),
Planner drag-and-drop

**Phase 3 — Intelligence**
Competitor Real Scraper, Visual Workflow Builder, Advanced Analytics

**Phase 4 — Autonomous**
Autonomous Campaigns, Auto Posting OAuth-ready, Trend Prediction

Detail: [01 — Overview](./docs/01-overview.md).

## License

Proprietary — PT. Manggala Utama Indonesia.

---

Dibangun di Indonesia 🇮🇩 dengan AI co-pilot.
