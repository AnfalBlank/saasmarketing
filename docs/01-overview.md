# 01 — Overview

## Apa itu Manggala AI Marketing OS

Platform SaaS AI yang membantu **bisnis, agency, dan tim marketing** untuk:

1. Membuat konten konsisten (caption, script, ide, SEO, dll)
2. Menjaga identitas brand otomatis di setiap output
3. Mengelola seluruh workflow marketing dalam satu tempat
4. Memprediksi tren & menjalankan campaign autonomous

Bukan sekadar AI content generator. Ini **operating system marketing** dengan
brand memory, multi-agent workflow, dan auto-posting pipeline.

## Untuk siapa

| Segmen | Use case utama |
|--------|----------------|
| **UMKM / brand kecil** | Tidak punya tim copywriter, butuh konsistensi konten |
| **Agency** | Multiple client, voice masing-masing brand harus terjaga |
| **Tim marketing korporat** | Multi-branch / franchise, approval workflow ketat |

## Yang membedakan dari ChatGPT / Jasper / Copy.ai

| Aspek | ChatGPT | SaaS umum | Manggala AI |
|-------|---------|-----------|-------------|
| Brand context | Manual paste tiap call | Template prompt | Brand Brain auto-inject ke setiap call |
| Knowledge base | ❌ | Limited | Per-brand corpus |
| Multi-tenant | ❌ | Per user | Org → multi-brand → multi-team |
| Approval workflow | ❌ | Sebagian | 5 stage native (draft→review→revision→approved→published) |
| Multi-agent chaining | Manual | ❌ | Pipeline visual builder dengan output cascading |
| AI provider | OpenAI only | Lock-in | Provider-agnostic (OpenAI, Z.ai, Gemini, Groq, OpenRouter) |
| Memory & similarity | ❌ | ❌ | Auto-capture hooks/CTAs, prevent repetition |
| Auto-posting | ❌ | Per-platform | Worker pipeline ready (mock + IG Graph integration) |
| Trend prediction | ❌ | ❌ | AI forecaster per niche/horizon |
| BYOK API key | ❌ | Some | AES-256-GCM encrypted at rest |
| Mock fallback | ❌ | ❌ | Demo tanpa biaya AI |

## 19 Fitur tervalidasi

### Phase 1 — MVP Foundation
- Authentication multi-tenant (email/password + Google OAuth)
- Brand Brain System (profile, tone, rules, knowledge base, colors, logo)
- AI Content Generator (6 tools: caption, ideas, script, SEO, landing, carousel)
- Memory Engine (auto-capture + inject + brand health score)
- BYOK Settings (provider switcher dengan AES-encryption)
- Audit Log + Rate Limiting

### Phase 2 — Workflow & Approval
- AI Workflow Engine real chaining (Strategist → Copy → SEO → Reviewer)
- Approval Workflow lengkap (comments, activity timeline, bulk actions)
- Content Planner dengan drag-and-drop reschedule

### Phase 3 — Intelligence
- Competitor Real Scraper (URL fetch + AI analysis dengan heuristic fallback)
- Multi-Agent Visual Builder (drag/reorder steps)
- Advanced Analytics (cost estimate, velocity, weekly comparison, tool efficiency)

### Phase 4 — Autonomous
- Autonomous Campaigns (AI rancang strategi + generate batch konten otomatis)
- Auto Posting OAuth-ready (mock + Instagram Graph + 4 platform stub)
- Trend Prediction (AI forecaster dengan rising score per category)

## Stack teknologi

**Frontend**
- Next.js 16 (App Router, Turbopack)
- TypeScript
- TailwindCSS v4
- Lucide icons
- Zustand state management

**Backend**
- NestJS 10
- Drizzle ORM
- Turso (libSQL) — serverless SQLite
- Passport JWT + Google OAuth
- OpenAI SDK (provider-agnostic)
- bcryptjs + AES-256-GCM encryption
- @nestjs/throttler rate limiting

**AI providers** (via OpenAI-compatible interface)
- Google Gemini (gratis, recommended untuk dev)
- OpenAI GPT
- Z.ai (GLM)
- Groq, OpenRouter, DeepSeek (drop-in)

**Database**: Turso libSQL (managed). 19 tables.

## Arsitektur high-level

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│  Frontend    │────────▶│   Backend    │────────▶│    Turso     │
│  Next.js 16  │  REST   │  NestJS 10   │ libSQL  │  (managed)   │
│  port 3000   │  + JWT  │  port 4000   │         │              │
└──────────────┘         └──────┬───────┘         └──────────────┘
                                │
                                ├──▶ AI provider (Gemini/OpenAI/dst)
                                ├──▶ Web scraper (competitors)
                                ├──▶ Publishing worker (15s scan)
                                └──▶ AES vault (BYOK keys)
```

## Status implementasi

✅ **Selesai (Phase 1-4)**: 19 modul backend, 19 routes frontend, 60+ endpoints, 19 tabel DB, 4 phase PRD lengkap

⚠️ **Butuh production hardening sebelum go-live**:
- Image hosting (S3/CDN) untuk Instagram Graph publish
- Real OAuth flow Meta/TikTok/LinkedIn (bukan mock)
- Redis-backed queue untuk worker yang scale
- Sentry/error monitoring
- Database connection pool tuning untuk traffic produksi

Lihat [10 — Roadmap](./10-roadmap.md) untuk detail.
