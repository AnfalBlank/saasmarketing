# 08 — Production Setup

Saat MVP sudah pass user testing dan siap go-live.

## Pre-flight checklist

- [ ] Domain produksi (mis. `app.manggala.id`, `api.manggala.id`)
- [ ] HTTPS certificate (Let's Encrypt, Cloudflare, dll)
- [ ] Hosting backend (VPS, Coolify, Railway, Render, Fly.io)
- [ ] Hosting frontend (Vercel, Netlify, atau VPS yang sama)
- [ ] Turso database production tier
- [ ] AI provider key produksi dengan billing aktif
- [ ] Secret manager (AWS Secrets Manager, GCP Secret Manager, Doppler, dll)
- [ ] Error monitoring (Sentry, Highlight, atau LogRocket)
- [ ] Uptime monitoring (UptimeRobot, Better Stack, dll)

---

## Deploy strategy options

### Option A — Single VPS dengan Coolify (recommended untuk MVP)

PRD sudah mention Coolify. Pros: self-hosted, one-click deploy, gratis.

1. Provision VPS (DigitalOcean / Hetzner / AWS Lightsail) min 4 vCPU / 8 GB RAM
2. Install Coolify: `curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash`
3. Buka panel Coolify → connect GitHub repo
4. Add 2 services:
   - **manggala-backend**: Dockerfile, port 4000
   - **manggala-frontend**: Dockerfile, port 3000
5. Set env per service (lihat 06-configuration.md)
6. Reverse proxy & HTTPS otomatis di-handle Coolify (Caddy)

### Option B — Vercel (frontend) + Railway/Render (backend)

Pros: managed, auto-scale.

**Frontend → Vercel**:
1. Push ke GitHub
2. Import di vercel.com/new
3. Set env: `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api`
4. Deploy

**Backend → Railway**:
1. New project → Deploy from GitHub
2. Set env (semua dari 06-configuration.md)
3. Generate domain → catat untuk `NEXT_PUBLIC_API_URL` & `CORS_ORIGIN`

### Option C — Docker Compose (self-hosted)

Buat `docker-compose.yml`:

```yaml
version: "3.8"

services:
  backend:
    build: ./backend
    ports:
      - "4000:4000"
    env_file:
      - ./backend/.env
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: https://api.yourdomain.com/api
    restart: unless-stopped

  caddy:
    image: caddy:2-alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
    depends_on:
      - backend
      - frontend
    restart: unless-stopped

volumes:
  caddy_data:
```

`Caddyfile`:

```
api.yourdomain.com {
  reverse_proxy backend:4000
}

app.yourdomain.com {
  reverse_proxy frontend:3000
}
```

Deploy:

```bash
docker compose up -d
```

### Dockerfile — backend

`backend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 4000
CMD ["node", "dist/main.js"]
```

### Dockerfile — frontend

`frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 3000
CMD ["npx", "next", "start"]
```

---

## Domain & HTTPS

### Subdomain split (recommended)

```
api.yourdomain.com   → backend (port 4000 internal)
app.yourdomain.com   → frontend (port 3000 internal)
```

`backend/.env`:
```env
CORS_ORIGIN=https://app.yourdomain.com
FRONTEND_URL=https://app.yourdomain.com
```

`frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

### Single domain

Mungkin saja tapi butuh path-based routing (`/api/*` ke backend, lainnya ke frontend) di reverse proxy.

---

## Secrets management

**Jangan** commit `.env` produksi ke repo.

### Pakai secret manager

```bash
# AWS Secrets Manager example
aws secretsmanager create-secret \
  --name manggala/prod/jwt \
  --secret-string '{"JWT_SECRET":"...","DATABASE_AUTH_TOKEN":"..."}'
```

Backend baca secret saat boot:

```ts
// Pseudocode for ConfigService
const secrets = await loadFromSecretsManager("manggala/prod/jwt");
process.env.JWT_SECRET = secrets.JWT_SECRET;
```

### Atau env injection di hosting

- Vercel: dashboard → Environment Variables (encrypted at rest)
- Railway: same
- Coolify: same
- Docker compose: `.env.production` (kelola via deploy pipeline, jangan commit)

---

## Image hosting (untuk Auto Posting real)

Instagram Graph API butuh `image_url` yang **public-accessible HTTPS**.
Saat ini sistem menyimpan image sebagai data URL (base64) — tidak diterima IG.

### Setup S3 (atau compatible)

1. Provision bucket di AWS S3, Cloudflare R2, MinIO, atau B2
2. Tambah package: `npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner`
3. Tambah env:

```env
S3_BUCKET=manggala-assets
S3_REGION=ap-southeast-1
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PUBLIC_URL=https://cdn.manggala.id
```

4. Modify `backend/src/brands/brands.controller.ts` `uploadLogo` endpoint:
   - Decode base64 → upload to S3 → simpan URL ke `logoUrl`
   
5. Modify `backend/src/images/images.service.ts`:
   - Saat generate image (DALL-E/Stability integration), upload ke S3 → simpan URL ke `imageUrl`

(Saat ini kedua endpoint masih simpan data URL — perlu refactor untuk produksi.)

---

## Instagram Graph API setup (untuk Auto Posting)

### 1. Buat Meta App

1. Buka [developers.facebook.com](https://developers.facebook.com/apps)
2. **Create App** → **Business** type
3. Nama app: "Manggala Marketing"
4. Add product: **Instagram Graph API** + **Facebook Login**

### 2. Connect IG Business account

User Anda perlu:
1. Convert IG ke Business/Creator account
2. Connect ke Facebook Page
3. Page admin = user mereka

### 3. OAuth flow

Belum ada UI untuk ini. Approach:

**Opsi A — Manual (untuk early adopters)**:
1. Generate long-lived access token via Graph API Explorer
2. Get IG Business User ID dari `/me/accounts`
3. POST ke `/api/social-accounts/connect`:

```json
{
  "platform": "instagram",
  "accountId": "<IG Business User ID>",
  "handle": "@brand",
  "accessToken": "<long-lived token>",
  "scopes": ["instagram_basic", "instagram_content_publish"]
}
```

**Opsi B — Build OAuth UI** (proper):
1. Add `/auth/instagram` endpoint di backend
2. Implement Instagram OAuth flow (similar dengan Google)
3. Tambah button "Connect Instagram" di `/auto-posting`

Phase 5 roadmap.

### 4. App Review

Untuk publish ke production user lain, butuh App Review approval dari Meta:
- Submit demo screencast
- Justify scope `instagram_content_publish`
- Wait 5-7 hari

Tanpa review = hanya developer & test users yang bisa pakai.

### 5. Test publish

Setelah account connected:

```bash
# Schedule a job
curl -X POST https://api.yourdomain.com/api/publish-jobs \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "contentId":"ctn_...",
    "socialAccountId":"sac_...",
    "scheduledAt":'$(date -v+1m +%s)'000
  }'
```

Worker akan pickup → call IG Graph → publish.

⚠️ **Image URL required**: IG tidak support text-only post via API. Pastikan
content punya `imageUrl` (perlu image hosting setup di atas).

---

## Error monitoring

### Sentry

```bash
cd backend && npm install @sentry/node @sentry/profiling-node
cd ../frontend && npm install @sentry/nextjs
```

Backend `main.ts`:

```ts
import * as Sentry from "@sentry/node";
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.NODE_ENV });
```

Frontend: jalankan `npx @sentry/wizard@latest -i nextjs`.

---

## Performance

### Database query

Drizzle pakai prepared statements. Tidak banyak yang bisa di-tune di MVP.
Index sudah ada untuk:
- `users(email)` — unique
- `*(organization_id)` — FK index implicit
- `publish_jobs(status, scheduled_at)` — perlu manual add untuk worker scan optimal

Tambah di `schema.ts`:

```ts
import { index } from "drizzle-orm/sqlite-core";

export const publishJobs = sqliteTable("publish_jobs", {
  // ...fields
}, (t) => ({
  pendingIdx: index("publish_jobs_pending_idx").on(t.status, t.scheduledAt),
}));
```

Lalu push schema ulang.

### CDN

Frontend Next.js otomatis static-generated untuk page yang tidak pakai server data. Hosting di Vercel/Netlify = CDN gratis.

Untuk self-hosted, taruh Cloudflare di depan.

---

## Compliance & legal

Untuk go-live di Indonesia / global:

- [ ] **Privacy Policy** + **Terms of Service** di footer
- [ ] **Data Processing Agreement** template untuk client B2B (template di docs)
- [ ] Cookie consent banner (kalau pakai analytics)
- [ ] User data export endpoint (GDPR Article 15) — bisa dibangun pakai `/auth/me` + dump query
- [ ] User data deletion (GDPR Article 17) — perlu implementation: delete user + cascade

---

## Go-live checklist

Sebelum announce ke user pertama:

- [ ] Smoke test: register → login → generate caption → save draft → approve → publish (mock)
- [ ] Backup dijalankan tadi malam, restore drill done
- [ ] Monitoring: health endpoint reachable dari uptime tool
- [ ] Sentry: error stream working
- [ ] Email: invite/notification (kalau aktif) terkirim ke spam folder check
- [ ] Logo & branding di marketing pages updated
- [ ] PRIVACY-POLICY page live
- [ ] TERMS page live
- [ ] Support email aktif
- [ ] Rollback plan didokumentasikan
