# 06 — Configuration

Semua konfigurasi via environment variables. **Jangan commit `.env` ke git**
— file sudah di `.gitignore`.

## Backend env (`backend/.env`)

### Server

| Var | Required | Default | Penjelasan |
|-----|----------|---------|------------|
| `PORT` | no | 4000 | Port HTTP backend |
| `NODE_ENV` | no | `development` | `development` / `production` / `test` |
| `CORS_ORIGIN` | no | `http://localhost:3000` | Frontend origin (comma-separated untuk multi) |
| `FRONTEND_URL` | no | `http://localhost:3000` | Untuk Google OAuth callback redirect |

### Database (Turso)

| Var | Required | Penjelasan |
|-----|----------|------------|
| `DATABASE_URL` | **yes** | `libsql://your-db.turso.io` |
| `DATABASE_AUTH_TOKEN` | **yes** | Long-lived token dari Turso |

Setup Turso:
1. Sign up di [turso.tech](https://turso.tech)
2. Install CLI: `curl -sSfL https://get.tur.so/install.sh | bash`
3. `turso auth signup` → `turso db create my-db`
4. `turso db show my-db --url` → copy ke `DATABASE_URL`
5. `turso db tokens create my-db` → copy ke `DATABASE_AUTH_TOKEN`

### Auth

| Var | Required | Penjelasan |
|-----|----------|------------|
| `JWT_SECRET` | **yes** | Min 32 karakter random. **PENTING**: ini juga dipakai untuk derive AES key untuk BYOK encryption — kalau Anda ganti, semua BYOK key tersimpan tidak bisa di-decrypt lagi. |
| `JWT_EXPIRES_IN` | no | `7d` (default) — `1h`, `1d`, `30d`, dll |

Generate strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

### AI Provider

Server-wide default. Per-org bisa override via Settings (BYOK).

| Var | Required | Default | Penjelasan |
|-----|----------|---------|------------|
| `AI_PROVIDER` | no | auto-detect | Label: `openai` / `gemini` / `zai` / `groq` / `openrouter` |
| `AI_API_KEY` | no | — | Tanpa ini = mock mode |
| `AI_BASE_URL` | no | (provider default) | OpenAI-compatible base URL |
| `AI_MODEL` | no | `gpt-4o-mini` | Nama model |
| `OPENAI_API_KEY` | no | — | Legacy fallback (dipakai kalau `AI_API_KEY` tidak ada) |
| `OPENAI_BASE_URL` | no | — | Legacy fallback |
| `OPENAI_MODEL` | no | — | Legacy fallback |

### Provider presets

#### Google Gemini (gratis, recommended dev)

```env
AI_PROVIDER=gemini
AI_API_KEY=AIzaSy...
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_MODEL=gemini-2.5-flash
```

Get API key: [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

Free tier: ~15 req/menit, 1M tokens/hari. Tanpa kartu kredit.

Model alternatif kalau quota habis:
- `gemini-2.5-flash-lite` (lebih cepat, kuota terpisah)
- `gemini-flash-latest` (alias rolling)

#### OpenAI

```env
AI_PROVIDER=openai
AI_API_KEY=sk-proj-...
AI_MODEL=gpt-4o-mini
# AI_BASE_URL kosong = pakai default OpenAI
```

OpenAI prepaid: top up minimum $5 di [platform.openai.com/billing](https://platform.openai.com/settings/organization/billing/overview).

Model: `gpt-4o-mini` (cheap), `gpt-4o`, `gpt-4`.

#### Z.ai (GLM)

```env
AI_PROVIDER=zai
AI_API_KEY=...
AI_BASE_URL=https://api.z.ai/api/paas/v4
AI_MODEL=glm-5.1
```

Get key: [z.ai/manage-apikey/apikey-list](https://z.ai/manage-apikey/apikey-list)

Z.ai juga prepaid. Model: `glm-5.1`, `glm-4.6`, `glm-4.5`.

#### Groq (sangat cepat)

```env
AI_PROVIDER=groq
AI_API_KEY=gsk_...
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=llama-3.3-70b-versatile
```

Get key: [console.groq.com/keys](https://console.groq.com/keys). Free tier ~30 req/menit.

#### OpenRouter (gateway 300+ models)

```env
AI_PROVIDER=openrouter
AI_API_KEY=sk-or-...
AI_BASE_URL=https://openrouter.ai/api/v1
AI_MODEL=google/gemma-3-27b-it:free
```

Free models tersedia dengan suffix `:free`.

### Mock mode

Kosongkan `AI_API_KEY` & `OPENAI_API_KEY` → backend pakai deterministic mock.
Berguna untuk:
- Demo tanpa biaya AI
- Test UI flow tanpa hit real provider
- CI/CD test

Output mock konsisten per topic.

---

### Google OAuth

Optional. Tanpa ini, login Google disabled.

| Var | Required* | Penjelasan |
|-----|-----------|------------|
| `GOOGLE_CLIENT_ID` | yes | OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | yes | OAuth Secret |
| `GOOGLE_CALLBACK_URL` | no | Default `http://localhost:4000/api/auth/google/callback` |

*Required kalau mau aktifkan Google login.

#### Setup

1. Buka [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. **Create Credentials → OAuth Client ID**
3. Application type: **Web application**
4. **Authorized redirect URIs**: tambah `http://localhost:4000/api/auth/google/callback`
   (untuk produksi: `https://api.yourdomain.com/api/auth/google/callback`)
5. **Create** → copy Client ID + Secret
6. Paste ke `.env`:

```env
GOOGLE_CLIENT_ID=1234.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...
```

7. Restart backend → tombol "Continue with Google" di `/login` aktif

---

## Frontend env (`frontend/.env.local`)

| Var | Required | Default | Penjelasan |
|-----|----------|---------|------------|
| `NEXT_PUBLIC_API_URL` | no | `http://localhost:4000/api` | Backend base URL (incl. `/api`) |

Untuk produksi:
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

**Penting**: variable Next.js dengan prefix `NEXT_PUBLIC_*` terbongkar ke
client bundle. Jangan masukkan secret di sini.

---

## BYOK (Bring Your Own Key)

Setiap organization bisa override AI provider key mereka sendiri lewat
`/settings` page atau API `PATCH /settings`.

Saat di-set:
- Key di-encrypt AES-256-GCM (key dari `JWT_SECRET` via scrypt)
- Disimpan di `org_settings.ai_api_key_enc`
- Saat AI generate, backend prefer key BYOK > env

UI display: `sk-pr•••••••3aB9` (4 awal + 4 akhir, ••• tengah)

Clear key → kembali pakai env default.

---

## Production hardening checklist

Sebelum deploy production, pastikan:

- [ ] `JWT_SECRET` di-generate baru (jangan pakai default `change-me-...`)
- [ ] `DATABASE_AUTH_TOKEN` rotated kalau pernah ter-expose
- [ ] `AI_API_KEY` di vault/secret manager (AWS Secrets, GCP Secret Manager, dll), tidak di file `.env`
- [ ] `CORS_ORIGIN` set ke domain produksi exact (no wildcard)
- [ ] `NODE_ENV=production`
- [ ] HTTPS-only (terminate di reverse proxy, contoh: Nginx, Caddy, Cloudflare)
- [ ] Rate limit threshold di-tuning sesuai traffic real
- [ ] Audit log monitoring + alerting set up

Lihat juga [08 — Production Setup](./08-production-setup.md).

---

## Cheat sheet `.env` lengkap

```env
# Server
PORT=4000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000

# Database (Turso)
DATABASE_URL=libsql://your-db.turso.io
DATABASE_AUTH_TOKEN=eyJhbGc...

# Auth
JWT_SECRET=<min 32 char random>
JWT_EXPIRES_IN=7d

# Google OAuth (optional)
# GOOGLE_CLIENT_ID=
# GOOGLE_CLIENT_SECRET=
# GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback

# AI provider
AI_PROVIDER=gemini
AI_API_KEY=AIzaSy...
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_MODEL=gemini-2.5-flash
```
