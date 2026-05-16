# 02 — Quick Start

Setup dari nol sampai dashboard live, dalam 10 menit.

## Prasyarat

- Node.js 18+ (recommended 20+)
- npm 9+
- Akun Turso untuk database (gratis di [turso.tech](https://turso.tech))
- API key AI provider (gratis: Google Gemini di [aistudio.google.com](https://aistudio.google.com/apikey))

## 1. Clone & install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

## 2. Setup database

Punya akun Turso → buat database baru → copy URL & auth token.

Edit `backend/.env`:

```env
DATABASE_URL=libsql://your-db.turso.io
DATABASE_AUTH_TOKEN=eyJhbGc...
```

Push schema ke Turso:

```bash
cd backend
npm run db:push -- --force
```

Verify: 19 tabel akan tercipta. Lihat [03 — Architecture](./03-architecture.md#database-schema)
untuk daftar lengkap.

## 3. Setup AI provider

**Recommended untuk development: Google Gemini** (gratis, tanpa kartu kredit).

1. Buka [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Login dengan Google → **Create API Key**
3. Copy key

Edit `backend/.env`:

```env
AI_PROVIDER=gemini
AI_API_KEY=AIzaSy...
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_MODEL=gemini-2.5-flash
```

Provider lain: lihat [06 — Configuration](./06-configuration.md#ai-provider).

## 4. Generate JWT secret

```env
JWT_SECRET=<minimum 32 karakter random string>
JWT_EXPIRES_IN=7d
```

Generate cepat:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

## 5. Frontend env

`frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

## 6. Jalankan kedua server

**Terminal 1 — backend**:

```bash
cd backend
npm run start:dev
```

Tunggu sampai muncul: `🚀 Manggala AI backend listening on http://localhost:4000/api`

**Terminal 2 — frontend**:

```bash
cd frontend
npm run dev
```

Tunggu sampai muncul: `Ready in xxxms` di port 3000.

## 7. Test

1. Buka [http://localhost:3000](http://localhost:3000)
2. Klik **Get Started** → register dengan email/password
3. Anda akan otomatis masuk dashboard dengan brand default ter-create
4. Klik **AI Studio** → pilih Caption → isi topik → **Generate** → harus dapat output AI dalam ~5 detik

Kalau muncul output: ✅ semuanya jalan.

## 8. Smoke test

```bash
# Backend health
curl http://localhost:4000/api/health
# {"ok":true,"ts":...}

# Frontend route
curl -I http://localhost:3000/
# HTTP/1.1 200 OK
```

## Error umum

| Error | Penyebab | Solusi |
|-------|----------|--------|
| `Failed to connect to localhost:4000` | Backend tidak running | Cek terminal 1 |
| `429 Insufficient quota` | Gemini quota habis hari ini | Tunggu reset (24h) atau ganti `AI_MODEL` ke `gemini-2.5-flash-lite` |
| `Email atau password salah` | Tidak ada user dengan email tsb | Register dulu |
| Database tabel tidak ada | Belum push schema | `npm run db:push -- --force` |

Detail lengkap: [09 — Troubleshooting](./09-troubleshooting.md).

## Berikutnya

- 👤 [04 — User Manual](./04-user-manual.md) — cara pakai setiap fitur
- 🔌 [05 — API Reference](./05-api-reference.md) — integrate via REST API
- 🛠️ [06 — Configuration](./06-configuration.md) — env vars lengkap
