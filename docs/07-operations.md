# 07 — Operations Guide

Untuk **ops/devops** yang menjalankan & memantau sistem.

## Run modes

### Development

```bash
# Terminal 1
cd backend && npm run start:dev

# Terminal 2
cd frontend && npm run dev
```

- Backend: hot reload via `nest start --watch`
- Frontend: Next.js dev server dengan Turbopack

### Production build

```bash
# Backend
cd backend && npm run build
npm run start:prod   # node dist/main

# Frontend
cd frontend && npm run build
npm run start
```

### Process manager (recommended)

Pakai PM2, systemd, atau Docker. Contoh PM2:

```bash
pm2 start dist/main.js --name manggala-backend
pm2 start "npx next start" --name manggala-frontend
pm2 save
pm2 startup
```

---

## Database operations

### Schema migration

Saat ubah `backend/src/db/schema.ts`:

```bash
cd backend
npm run db:push -- --force
```

Drizzle akan diff schema vs DB dan apply ALTER otomatis.

**Catatan**: di production, gunakan `npm run db:generate` untuk buat migration
SQL file → review manual → apply via tooling Anda. `db:push --force` cocok
untuk dev tapi bisa drop kolom kalau sengaja salah.

### Backup

Turso menyediakan automatic backup di plan paid. Untuk manual snapshot:

```bash
turso db shell my-db .dump > backup-$(date +%F).sql
```

Restore:

```bash
turso db shell my-db < backup-2026-05-16.sql
```

### Inspect

```bash
# List all tables
turso db shell my-db ".tables"

# Schema for specific table
turso db shell my-db ".schema users"

# Query
turso db shell my-db "SELECT count(*) FROM contents WHERE status='published'"
```

---

## Worker (publishing)

### Behavior

- Start otomatis di `OnApplicationBootstrap` (kecuali `NODE_ENV=test`)
- Scan tiap **15 detik**
- Process up to **10 jobs** per tick
- Auto-retry **max 3 attempts** untuk error retryable

### Stop manually

Kalau backend di-stop graceful (SIGTERM), `OnModuleDestroy` akan clear interval.

### Force run a job

API: `POST /publish-jobs/:id/run` — bypass schedule, jalan immediate.

### Skip worker (test mode)

```env
NODE_ENV=test
```

Worker tidak start. Semua endpoint tetap working untuk test.

---

## Monitoring

### Logs

Pakai pretty logger NestJS default:

```
[Nest] 12345  - 05/16/2026, 9:00:00 AM     LOG [PublishingService] Processing 3 due publish jobs
```

Untuk produksi, redirect stdout/stderr ke file atau log aggregator (Datadog,
CloudWatch, Loki, dll). Contoh systemd:

```ini
StandardOutput=append:/var/log/manggala/backend.log
StandardError=append:/var/log/manggala/backend-error.log
```

### Health probe

```bash
curl http://localhost:4000/api/health
```

Cocok untuk Kubernetes liveness probe. Saat backend stuck (DB down, memory leak),
endpoint tetap return 200 — gunakan probe spesifik:

```bash
# Verify auth + DB
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"healthcheck@manggala.id","password":"..."}'
```

Kalau >5s atau status 5xx → unhealthy.

### Metrics yang perlu dimonitor

| Metric | Threshold |
|--------|-----------|
| AI generation success rate | <95% → alert |
| Avg generation duration | >30s → alert (provider lambat) |
| Worker queue depth | >100 pending → scale up |
| Failed publish jobs / hour | >10 → cek provider auth |
| Auth failures / minute | >50 → kemungkinan brute force |
| 5xx response rate | >1% → investigate |

Saat ini belum ada Prometheus/StatsD — gunakan log-based alerting atau
tambahkan exporter (lihat roadmap).

### Audit log untuk security

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:4000/api/audit?limit=100 | jq
```

Filter `action=auth.login.failed` untuk detect brute force.

---

## Scaling

### Vertical (single server)

PRD section 19 minimum:
- 4 vCPU, 8 GB RAM, 80 GB NVMe — handle ~100 concurrent users

Production:
- 8-16 vCPU, 16-32 GB RAM, 200+ GB NVMe — handle ~1000 concurrent users

### Horizontal

**Backend**: stateless (kecuali worker). Bisa multi-instance behind load balancer.

⚠️ **Worker race condition**: kalau Anda jalankan multiple backend instances,
mereka semua akan scan publish_jobs setiap 15s dan **bisa double-process** job
yang sama. Solusi:
1. Pisahkan worker process (run `dist/worker.js` terpisah, scale = 1)
2. Atau pakai distributed lock (Redis SET NX)
3. Atau migrate ke BullMQ + Redis (proper job queue)

Saat ini setup belum punya distributed lock — production direkomendasikan run
backend instance ≥1 + worker instance = 1 yang dedicated.

**Frontend**: pure static + API calls. Deploy di Vercel/Netlify/CDN — auto-scale.

**Database**: Turso provide read replicas otomatis di edge. Connection pooling
managed. Limit konkurensi per Drizzle client = OK untuk MVP.

---

## Backup & disaster recovery

### Critical data

| Data | Recovery RTO | Backup strategy |
|------|--------------|-----------------|
| `users`, `organizations`, `brands` | <1h | Turso automatic snapshot + manual export weekly |
| `contents`, `ai_generations` | <4h | Same |
| `social_accounts` (encrypted) | <1h (need re-OAuth saat restore) | Same |
| `audit_logs` | best-effort | Compliance-required = export ke S3 monthly |

### Restore drill

```bash
# 1. Create new Turso DB
turso db create my-db-restore

# 2. Apply schema
DATABASE_URL=libsql://my-db-restore.turso.io npm run db:push -- --force

# 3. Restore data
turso db shell my-db-restore < backup.sql

# 4. Update env, restart backend
```

Test full restore drill **minimal sekali per quarter**.

---

## Security operations

### Rotate JWT_SECRET

⚠️ **Akan invalidate semua session aktif** + **break BYOK keys**.

Steps:
1. Backup `org_settings.ai_api_key_enc` SEBELUM rotate
2. Rotate `JWT_SECRET`
3. Restart backend → semua user kembali ke login
4. Re-input BYOK key per org (tidak bisa di-decrypt dengan secret baru)

### Rotate AI_API_KEY

1. Generate new key di provider dashboard
2. Update `AI_API_KEY` di env
3. Restart backend
4. Revoke old key di provider dashboard

### Rotate DATABASE_AUTH_TOKEN

1. Generate new token: `turso db tokens create my-db`
2. Update `DATABASE_AUTH_TOKEN` di env
3. Restart backend
4. Revoke old: `turso db tokens revoke my-db <old-token>`

---

## Common ops tasks

### Increase rate limit

`backend/src/app.module.ts`:

```ts
ThrottlerModule.forRoot([
  { name: "short", ttl: 1000, limit: 30 },   // dari 10 → 30
  { name: "long", ttl: 60_000, limit: 600 }, // dari 200 → 600
])
```

### Adjust worker tick

`backend/src/publishing/publishing.service.ts`:

```ts
this.workerInterval = setInterval(() => {...}, 15_000);  // dari 15s ke 5s untuk lebih responsive
```

⚠️ Tick lebih cepat = lebih banyak DB query. Balance dengan beban.

### Free space saat disk penuh

Yang aman dihapus:
- `backend/dist/` — akan ter-build ulang
- `frontend/.next/` — akan ter-build ulang
- `node_modules/` — re-install dengan `npm install`
- Audit log lama (manual SQL):

```sql
DELETE FROM audit_logs WHERE created_at < unixepoch('2026-01-01') * 1000;
```

### Reset user password (admin override)

Belum ada API. Manual:

```sql
-- Generate hash di terminal:
-- node -e "console.log(require('bcryptjs').hashSync('newpassword', 10))"

UPDATE users
SET password_hash = '$2b$10$...'
WHERE email = 'user@example.com';
```

---

## Troubleshoot common ops issues

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Backend tidak start | `JWT_SECRET` tidak set | Set di `.env` |
| `LibsqlError URL_INVALID` | `DATABASE_URL` typo / token kadaluarsa | Cek env, regen token |
| 500 di semua AI endpoint | `AI_API_KEY` invalid | Test direct: `curl -H "Authorization: Bearer $KEY" $BASE_URL/models` |
| Worker tidak process job | Backend instance tidak run / crashed | Cek `pm2 status` / systemd |
| Memory growing (leak) | Long-running process accumulate logs | Restart periodic; investigate dengan `node --inspect` |
| Slow generation (>30s) | AI provider lambat | Switch ke Groq atau Gemini Flash |
| 429 di semua endpoint | Rate limit | Cek throttler config, atau IP user / shared IP |

Lihat juga [09 — Troubleshooting](./09-troubleshooting.md).
