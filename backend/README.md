# Manggala AI Marketing OS — Backend

NestJS backend untuk **Manggala AI Marketing OS**. Stack:

- **NestJS 10** (Express, modular DI)
- **Drizzle ORM** + **Turso (libSQL)** — serverless SQLite database
- **Passport JWT** untuk auth
- **OpenAI SDK** untuk AI generation (dengan deterministic mock fallback)
- **bcryptjs** untuk password hashing

## Struktur

```
src/
├── auth/             # Register, login, JWT strategy
├── brands/           # Brand Brain — profile, tone, rules
├── ai/               # AI generation (caption, ideas, script, seo, landing, carousel)
├── contents/         # CRUD + status workflow
├── db/               # Drizzle schema + module
├── common/           # Decorators, types, id helper
├── app.module.ts
└── main.ts
```

## Database (Turso)

Schema disimpan di `src/db/schema.ts` mengikuti PRD:

- `organizations` — tenant
- `users` — multi-role (owner / admin / editor / reviewer / viewer)
- `brands` — Brand Brain
- `brand_knowledge` — RAG corpus
- `campaigns`
- `contents` — caption / script / dst dengan status workflow
- `ai_generations` — audit log token usage
- `memories` — consistency engine

Push schema ke Turso:

```bash
npm run db:push -- --force
```

## API

Base URL: `http://localhost:4000/api`

### Auth
- `POST /auth/register` — `{ fullName, email, password, organizationName }` → `{ accessToken, user, organization }`
- `POST /auth/login` — `{ email, password }`
- `GET /auth/me` — `Bearer` required

### Brands
- `GET /brands`
- `POST /brands` — create
- `GET /brands/:id`
- `PATCH /brands/:id` — update brand profile, tone, rules, forbidden words, hashtags
- `DELETE /brands/:id`

### AI
- `POST /ai/generate` — `{ tool, topic, platform?, goal?, cta?, ... }` → `{ id, model, durationMs, usage, data }`
  - `tool`: `caption | ideas | script | seo | landing | carousel`
  - Tanpa `OPENAI_API_KEY`, return deterministic mock
- `GET /ai/history?limit=25`
- `GET /ai/usage`

### Contents
- `GET /contents?status=draft|review|...`
- `GET /contents/stats`
- `GET /contents/upcoming?limit=5`
- `POST /contents`
- `PATCH /contents/:id`
- `PATCH /contents/:id/status` — `{ status: "review" | "approved" | "published" | ... }`
- `DELETE /contents/:id`

## ENV

`.env`:

```
PORT=4000
CORS_ORIGIN=http://localhost:3000

DATABASE_URL=libsql://your-db.turso.io
DATABASE_AUTH_TOKEN=...

JWT_SECRET=please-change-to-min-32-char
JWT_EXPIRES_IN=7d

# ── AI Provider (any OpenAI-compatible API) ──
AI_PROVIDER=zai                                  # label, untuk log
AI_API_KEY=...                                   # kunci provider Anda
AI_BASE_URL=https://api.z.ai/api/paas/v4         # endpoint provider
AI_MODEL=glm-4.6                                 # nama model
```

### Provider switcher

Service AI bersifat provider-agnostic — hanya butuh tiga env. Contoh:

| Provider     | `AI_BASE_URL`                                           | `AI_MODEL` (contoh)         |
| ------------ | ------------------------------------------------------- | --------------------------- |
| OpenAI       | *(kosong = default)*                                    | `gpt-4o-mini`, `gpt-4o`     |
| Z.ai (GLM)   | `https://api.z.ai/api/paas/v4`                          | `glm-4.6`, `glm-4.5`, `glm-4.5-air` |
| DeepSeek     | `https://api.deepseek.com/v1`                           | `deepseek-chat`             |
| OpenRouter   | `https://openrouter.ai/api/v1`                          | `z-ai/glm-4.6`, dll         |
| Groq         | `https://api.groq.com/openai/v1`                        | `llama-3.3-70b-versatile`   |
| Together.ai  | `https://api.together.xyz/v1`                           | `meta-llama/Llama-3.3-70B-Instruct-Turbo` |

Tidak set `AI_API_KEY` = backend pakai mock deterministic (untuk dev tanpa biaya).

## Development

```bash
npm install
npm run db:push -- --force   # sync schema to Turso
npm run start:dev            # http://localhost:4000/api
npm run build
npm run start:prod
```

## Catatan keamanan

- JWT secret di-load dari env. Untuk production, gunakan secret 32+ karakter.
- Password di-hash dengan bcrypt (cost 10).
- CORS dibatasi ke `CORS_ORIGIN` (comma-separated untuk multiple).
- Validation pipe global (whitelist + transform) menolak field yang tidak ter-define di DTO.
- Multi-tenant isolation: semua query memfilter `organization_id` dari JWT.
