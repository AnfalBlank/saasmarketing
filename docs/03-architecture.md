# 03 — Architecture

## High-level

```
┌──────────────────┐         ┌────────────────────────┐
│  Frontend        │         │   Backend (NestJS)     │
│  Next.js 16      │  REST   │ ┌──────────────────┐   │
│  Zustand stores  │◀──JWT──▶│ │ Auth + Multi-    │   │
│  Tailwind v4     │         │ │ tenant guards    │   │
│  port 3000       │         │ └──────────────────┘   │
└──────────────────┘         │                        │
                             │ ┌──────────────────┐   │
                             │ │ 19 modules:      │   │
                             │ │ Brands, AI,      │   │
                             │ │ Contents, etc.   │   │
                             │ └──────────────────┘   │
                             │                        │
                             │ ┌──────────────────┐   │
                             │ │ Publishing       │   │
                             │ │ worker (15s tick)│   │
                             │ └──────────────────┘   │
                             │   port 4000            │
                             └──────┬─────────────────┘
                                    │
        ┌───────────────────────────┼───────────────────────┐
        │                           │                       │
        ▼                           ▼                       ▼
┌──────────────┐            ┌──────────────┐     ┌─────────────────┐
│  Turso       │            │ AI Provider  │     │ Social Provider │
│  libSQL      │            │ (gemini/etc) │     │ (IG/mock/...)   │
│  19 tables   │            │ via OpenAI   │     │                 │
│              │            │ compat layer │     │                 │
└──────────────┘            └──────────────┘     └─────────────────┘
```

## Backend modul

| Modul | Tanggung jawab | Endpoints |
|-------|----------------|-----------|
| `auth` | Register, login, JWT, Google OAuth | `/auth/*` |
| `brands` | Brand Brain CRUD + logo upload | `/brands/*` |
| `knowledge` | Knowledge base (text/URL/files) | `/knowledge/*` |
| `ai` | 6 generator + history + usage | `/ai/*` |
| `contents` | Content CRUD + status workflow | `/contents/*` |
| `campaigns` | Campaign metadata (manual) | `/campaigns/*` |
| `competitors` | Real scraper + AI analysis | `/competitors/*` |
| `workflows` | Multi-agent pipeline + runs | `/workflows/*` |
| `images` | Design brief storage | `/images/*` |
| `team` | Member invite + role mgmt | `/team/*` |
| `analytics` | Overview + advanced metrics | `/analytics/*` |
| `memory` | Auto-capture + brand health | `/brand-health`, `/brands/:id/memory` |
| `audit` | Activity log | `/audit/*` |
| `settings` | Org settings + BYOK | `/settings/*` |
| `publishing` | Auto-post worker + jobs | `/publish-jobs/*`, `/social-accounts/*` |
| `ai-campaigns` | Autonomous campaign generator | `/ai-campaigns/*` |
| `trends` | AI trend prediction | `/trends/*` |

Plus `health` (`/health`) untuk monitoring + `db` (global, no controller).

## Auth flow

### Email/password

```
1. POST /auth/register           → user + org + default brand created, JWT returned
2. POST /auth/login              → JWT
3. JWT disimpan di localStorage  → setiap request inject `Authorization: Bearer ...`
4. Backend JwtStrategy validate  → req.user = {userId, email, organizationId, role}
5. Multi-tenant guard            → semua query filter by `organizationId`
```

### Google OAuth

```
1. /auth/google                  → redirect ke Google consent
2. /auth/google/callback         → backend exchange code → token, find/create user
3. Redirect ke /auth/callback#token=...  (frontend)
4. Frontend extract token dari hash → simpan ke localStorage → /dashboard
```

Aktivasi Google OAuth: lihat [06 — Configuration](./06-configuration.md#google-oauth).

## AI flow (RAG-style)

```
User request (POST /ai/generate)
       │
       ▼
┌─────────────────────────────────┐
│ AiService.generate()            │
│ 1. Resolve brand (with memory)  │
│ 2. Resolve AI client            │
│    (BYOK or env)                │
│ 3. Build system prompt:         │
│    - brand.toneOfVoice          │
│    - brand.rules                │
│    - brand.forbiddenWords       │
│    - recent memory (hooks/CTAs) │
│ 4. Build user prompt (per tool) │
│ 5. Call AI (OpenAI-compat)      │
│ 6. Parse JSON output            │
│ 7. Persist ai_generations       │
│ 8. captureMemory()              │
│    → save hooks/CTAs/captions   │
└─────────────────────────────────┘
       │
       ▼
Response with data + tokens used
```

Memory engine memastikan output berikutnya tidak repetitif.

## Publishing worker

```
OnApplicationBootstrap → start interval
       │
       ▼ (every 15s)
┌──────────────────────────────────┐
│ tick()                           │
│ ┌──────────────────────────────┐ │
│ │ SELECT * FROM publish_jobs   │ │
│ │ WHERE status='pending'       │ │
│ │   AND scheduledAt <= now     │ │
│ │ LIMIT 10                     │ │
│ └──────────────────────────────┘ │
│         │                        │
│         ▼ for each               │
│ ┌──────────────────────────────┐ │
│ │ processJob(id)               │ │
│ │ 1. Lock to 'running'         │ │
│ │ 2. Resolve content + account │ │
│ │ 3. Decrypt access token      │ │
│ │ 4. provider.publish(...)     │ │
│ │ 5. On ok: status='success',  │ │
│ │    flip content to published │ │
│ │ 6. On retryable fail:        │ │
│ │    requeue (max 3 attempts)  │ │
│ │ 7. On hard fail: 'failed'    │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Provider abstraction:
- `MockPublishProvider` — simulate, untuk testing
- `InstagramPublishProvider` — Graph API real (Business + ImageURL)
- TikTok/Facebook/LinkedIn/Twitter — stub, butuh implementation

## Database schema

19 tabel. Multi-tenant: setiap row di-scope dengan `organization_id`.

### Identity & access
| Tabel | Tujuan |
|-------|--------|
| `organizations` | Tenant root (id, name, plan) |
| `users` | Member (orgId, email, role: owner/admin/editor/reviewer/viewer) |
| `org_settings` | Per-org BYOK settings (AES-encrypted token) |
| `audit_logs` | Activity log (action, resource, ip, ua) |

### Brand & knowledge
| Tabel | Tujuan |
|-------|--------|
| `brands` | Brand Brain (tone, CTA style, rules, colors, logo) |
| `brand_knowledge` | KB documents (text/URL/PDF/DOCX) |
| `memories` | Hooks/CTAs/captions auto-captured untuk consistency |

### Content production
| Tabel | Tujuan |
|-------|--------|
| `contents` | Generated/manual content (status workflow) |
| `content_comments` | Threaded comments per content |
| `content_activity` | Status timeline (created, transitioned, edited, scheduled) |
| `campaigns` | Manual campaigns (objective, dates) |
| `ai_generations` | Audit log token usage per generation |

### AI orchestration
| Tabel | Tujuan |
|-------|--------|
| `workflows` | Multi-agent pipeline definitions |
| `workflow_runs` | Run history dengan step output |
| `ai_campaigns` | Autonomous campaigns (goal, schedule, generated content IDs) |
| `image_generations` | Image brief metadata |

### Intelligence
| Tabel | Tujuan |
|-------|--------|
| `competitors` | Tracked competitors + analysis (JSON) |

### Distribution
| Tabel | Tujuan |
|-------|--------|
| `social_accounts` | OAuth tokens (encrypted) per platform |
| `publish_jobs` | Worker queue (pending/running/success/failed/cancelled) |

## Security

| Layer | Mekanisme |
|-------|-----------|
| Authentication | JWT HS256 7-day expiry, password bcrypt cost 10 |
| Authorization | Per-route `JwtAuthGuard` + service-level `organizationId` filter |
| Secret at rest | AES-256-GCM, key derived dari `JWT_SECRET` (`scrypt` salt=manggala-salt-v1) |
| Rate limit | Global throttler 10 req/sec + 200 req/min (NestJS Throttler) |
| Audit | `audit_logs` table dengan IP + user agent untuk auth events |
| Input validation | `class-validator` global pipe (whitelist + transform) |
| Error handling | Global exception filter, structured error response |

## Frontend state management

3 Zustand stores:

```
auth-store    user, organization, status, login(), logout(), refresh()
              ↳ persist (localStorage) untuk hydration
brand-store   brands list, current, fetchAll(), update(), create()
generation-store  current, history, isGenerating, generate()
```

Plus per-page local state untuk form + UI mode.

## Folder structure

```
backend/
├── src/
│   ├── auth/              # JWT + Google OAuth
│   ├── brands/            # Brand Brain
│   ├── knowledge/         # Knowledge base
│   ├── ai/                # 6 generators + memory injection
│   ├── memory/            # Brand health + memory engine
│   ├── contents/          # Content CRUD + workflow
│   ├── campaigns/         # Manual campaigns
│   ├── competitors/       # Scraper + AI analysis
│   ├── workflows/         # Multi-agent pipeline
│   ├── ai-campaigns/      # Autonomous campaigns
│   ├── trends/            # Trend prediction
│   ├── images/            # Design brief
│   ├── team/              # Member management
│   ├── analytics/         # Overview + advanced
│   ├── publishing/        # Worker + providers
│   ├── settings/          # Org settings + BYOK
│   ├── audit/             # Activity log
│   ├── common/            # crypto, decorators, types, filters
│   ├── db/                # Drizzle schema + module
│   ├── app.module.ts
│   └── main.ts
└── drizzle.config.ts

frontend/
├── src/
│   ├── app/
│   │   ├── (auth)/        # login, register
│   │   ├── (dashboard)/   # 13 pages (incl. Phase 4)
│   │   ├── auth/callback/ # OAuth callback
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx       # Landing
│   ├── components/
│   │   ├── ui/            # button, input, card, etc.
│   │   ├── dashboard/     # sidebar, topbar, page-header
│   │   ├── auth/          # auth provider
│   │   └── marketing/     # navbar, footer
│   ├── lib/
│   │   ├── api.ts         # typed API client
│   │   └── utils.ts       # cn, formatters
│   └── stores/            # Zustand
└── next.config.ts
```
