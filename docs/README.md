# Manggala AI Marketing OS — Documentation

Dokumentasi lengkap **Manggala AI Marketing OS** — AI Marketing Operating System untuk bisnis Indonesia.

## Daftar dokumen

| Dokumen | Untuk siapa | Apa isinya |
|---------|-------------|------------|
| [01 — Overview](./01-overview.md) | Semua | Apa platform ini, fitur utama, value proposition |
| [02 — Quick Start](./02-quick-start.md) | Developer baru | Setup dari nol sampai jalan dalam 10 menit |
| [03 — Architecture](./03-architecture.md) | Engineer | Stack, modul, database, alur AI, deployment |
| [04 — User Manual](./04-user-manual.md) | End user | Cara pakai tiap fitur dengan screenshot flow |
| [05 — API Reference](./05-api-reference.md) | Integrator | Semua endpoint, request/response, auth |
| [06 — Configuration](./06-configuration.md) | Ops | Env vars, AI provider, Google OAuth, BYOK |
| [07 — Operations](./07-operations.md) | Ops | Run, monitor, troubleshoot, backup, scale |
| [08 — Production Setup](./08-production-setup.md) | DevOps | Deploy, Meta App, image hosting, secrets |
| [09 — Troubleshooting](./09-troubleshooting.md) | Semua | Error umum + solusi |
| [10 — Changelog & Roadmap](./10-roadmap.md) | Stakeholder | Apa yang sudah, apa yang berikutnya |

## Versi

- **Tanggal**: Mei 2026
- **MVP Phase**: 1-4 selesai sesuai PRD
- **Status**: Demo/staging-ready, butuh production hardening untuk go-live

## Struktur project

```
ToolMarketing/
├── prd.md              # Product Requirements Document
├── README.md           # Repo README
├── backend/            # NestJS API + worker
├── frontend/           # Next.js 16 dashboard
└── docs/               # ← Anda di sini
```

## Quick links

- 🚀 **Mulai dari nol** → [02 — Quick Start](./02-quick-start.md)
- 👤 **Cara pakai sebagai user** → [04 — User Manual](./04-user-manual.md)
- 🔌 **Integrate via API** → [05 — API Reference](./05-api-reference.md)
- 🚨 **Ada error?** → [09 — Troubleshooting](./09-troubleshooting.md)
