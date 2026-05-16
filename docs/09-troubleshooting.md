# 09 — Troubleshooting

Error umum + solusi yang sudah diverifikasi.

## Authentication

### "Email atau password salah"

- User belum register → daftar dulu
- Salah password → reset (saat ini manual via SQL, lihat 07-operations)
- Email salah huruf → cek case-sensitive (sistem store lowercase)

### "Email sudah terdaftar" saat register

Email unique constraint. User sudah ada di `users` table. Pakai login instead.

### Token expired (logout otomatis)

Default JWT 7 hari. Setelah expired, user kembali ke `/login`. Untuk extend:

```env
JWT_EXPIRES_IN=30d
```

### "Continue with Google" button disabled

`GOOGLE_CLIENT_ID` belum di-set di backend `.env`. Lihat
[06 — Configuration](./06-configuration.md#google-oauth).

### Google callback redirect ke `/login?error=...`

Cek error param di URL:
- `redirect_uri_mismatch` — URI di Google Console ≠ `GOOGLE_CALLBACK_URL`
- `unauthorized_client` — App belum di-publish atau email tidak di test users
- `invalid_grant` — code expired (jangan test 2x dengan URL yang sama)

---

## AI Generation

### "Internal server error" saat klik Generate

Cek log backend. Common causes:

#### `429 insufficient_quota` (OpenAI)

OpenAI prepaid balance habis. Top up di [platform.openai.com/billing](https://platform.openai.com/settings/organization/billing/overview).

UI akan tampilkan: "Kuota AI provider Anda habis atau billing belum diaktifkan."

#### `429` Z.ai code 1113/1114

Saldo Z.ai habis. Top up di z.ai dashboard.

UI akan tampilkan: "Saldo Z.ai Anda habis. Buka z.ai dashboard → Billing."

#### `429 limit: 0` (Gemini specific)

Model tertentu **tidak available** di free tier untuk akun/region Anda.

Solusi: ganti `AI_MODEL` di `backend/.env`:
- `gemini-2.5-flash` ✓ (recommended)
- `gemini-2.5-flash-lite` ✓
- `gemini-2.0-flash` — sering 0 quota

UI akan tampilkan: "Model AI ini tidak tersedia di free tier untuk akun/region Anda."

#### `429 You exceeded your current quota` (Gemini daily limit)

Free tier 1M tokens/hari habis. Tunggu reset 24 jam atau pakai BYOK key sendiri.

#### `401`

API key invalid atau revoked. Generate baru di provider dashboard.

UI: "API key tidak valid atau sudah revoked. Periksa AI_API_KEY di backend/.env."

#### `404 model_not_found`

Nama model salah. Cek list model yang Anda akses.

#### `400` parsing error

AI return malformed JSON. Backend punya tolerant parser — kalau masih gagal,
report dengan log content. Bisa indicate AI provider issue (rare).

### Output AI tidak on-brand

Pastikan **Brand Brain Profile** sudah di-isi:
- Tone of voice
- Forbidden words
- AI Rules

Setelah generate beberapa kali, **memory engine** akan auto-feed context untuk
mencegah repetisi.

### Output sama berulang-ulang

Memory engine seharusnya prevent ini. Cek:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/brands/$BRAND_ID/memory
```

Kalau kosong, mungkin save draft tidak trigger memory capture. Generate ulang
dengan tool `caption` (memory paling lengkap untuk caption).

### Mock mode aktif padahal sudah set API key

Cek log backend saat startup:

```
AI provider: gemini · model: gemini-2.5-flash · baseURL: https://...
```

Kalau muncul:

```
WARN AI_API_KEY not set — AI generation will use mock responses.
```

Berarti `AI_API_KEY` (atau `OPENAI_API_KEY`) tidak terbaca. Cek:
- File `.env` di lokasi benar (`backend/.env`)
- Tidak ada typo nama var
- Restart backend setelah ubah `.env`
- BYOK setting di `/settings` tidak override (kalau hasCustomKey=true di response, pakai BYOK)

---

## Database

### `LibsqlError URL_INVALID`

`DATABASE_URL` salah format. Harus `libsql://...` atau `file:...`.

### `Failed to connect to database`

- `DATABASE_AUTH_TOKEN` expired → regenerate via `turso db tokens create`
- Network firewall block outbound HTTPS
- Turso DB di region yang lambat → cek dengan `turso db inspect`

### `no such column` saat query

Schema di code dan DB tidak sync. Run:

```bash
cd backend && npm run db:push -- --force
```

### Tabel kosong padahal pernah create row

Kemungkinan akun lain. Multi-tenant: query difilter by `organization_id`.
Login dengan akun yang punya data.

### Force re-create database

⚠️ **Akan hapus semua data**.

```bash
turso db destroy my-db --yes
turso db create my-db
turso db tokens create my-db   # update DATABASE_AUTH_TOKEN
cd backend && npm run db:push -- --force
```

---

## Worker / Auto Posting

### Job stuck di "running" forever

Worker crash sebelum mark complete. Manual fix:

```sql
UPDATE publish_jobs
SET status='pending', updated_at=unixepoch()*1000
WHERE status='running' AND updated_at < unixepoch('-1 minute')*1000;
```

Worker akan re-pickup. Atau pakai:

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/publish-jobs/$JOB_ID/run
```

### Worker tidak process job pending

- Cek backend running (`curl /api/health`)
- Cek `NODE_ENV !== 'test'` (test mode skip worker)
- Cek log: harus muncul `Publish worker started (interval=15s)` saat startup
- Cek `scheduledAt`: harus `<= now`. Beberapa user salah set scheduled di masa depan.

### Instagram publish gagal: "image_url required"

Instagram Graph API tidak support text-only post. Content harus punya `imageUrl`.

Solusi sementara: pakai mock provider untuk testing. Untuk produksi, setup
image hosting (S3) + integrate image generation. Lihat [08 — Production Setup](./08-production-setup.md).

### "IG /media failed: 400"

Common causes:
- `accessToken` expired → re-do OAuth, get long-lived token
- `accountId` salah (ID FB Page, bukan IG Business User ID)
- Image URL not publicly accessible

Lihat error message specific untuk detail.

---

## Frontend

### Halaman blank putih, console error "Cannot read properties of undefined"

API gagal load. Cek Network tab di DevTools:
- `Failed to fetch http://localhost:4000/api/...` → backend tidak running
- `401 Unauthorized` → token expired, refresh halaman → redirect ke login
- `CORS error` → cek `CORS_ORIGIN` di backend `.env` match frontend origin

### "Loading..." stuck terus

Auth refresh hang. Buka DevTools → Application → Local Storage → hapus
`manggala.token` dan `manggala.auth` → reload.

### Brand Brain tab Knowledge tidak load

Pastikan ada minimal 1 brand. Saat register otomatis ter-create, tapi kalau
Anda hapus default brand manual via API, KB tab akan empty.

### Calendar di Planner tidak show post

- Cek `scheduledAt` content dengan tahun/bulan match navigasi calendar
- Cek timezone — system pakai local browser. Server-side simpan UTC ms.

### Settings page error "Internal server error"

Cek log backend. Kemungkinan:
- Tabel `org_settings` belum ada → `npm run db:push -- --force`
- BYOK key di-encrypt dengan `JWT_SECRET` lama → clear via SQL:

```sql
UPDATE org_settings SET ai_api_key_enc=NULL WHERE organization_id='...';
```

---

## Build & deployment

### `npm run build` error TypeScript

Bisa karena dependency drift. Try:

```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

Kalau still error, kirim full log — bisa bug typing di code.

### Backend build success tapi `npm start` fail

`dist/` mungkin korup. Force clean:

```bash
rm -rf dist
npm run build
```

### Frontend `next build` error: useSearchParams suspense

Pages yang pakai `useSearchParams` harus di-wrap Suspense boundary. Sudah
di-handle di `/login` page. Untuk page baru:

```tsx
export default function Page() {
  return (
    <Suspense fallback={<div>Loading…</div>}>
      <PageInner />
    </Suspense>
  );
}
```

### Port already in use

```bash
# Find process
lsof -ti:4000   # backend
lsof -ti:3000   # frontend

# Kill
lsof -ti:4000 | xargs kill -9
```

Atau ganti port via `PORT=4001 npm run start:dev`.

### Disk full

Symptoms:
- Next dev: "Compaction failed: No space left on device"
- npm install fail
- Build fail tanpa pesan jelas

Cek:

```bash
df -h /
```

Kalau >95% used, bersihkan:

```bash
# Cache npm
npm cache clean --force

# Build artifacts
rm -rf backend/dist frontend/.next

# Old node_modules dari project lain
find ~ -name "node_modules" -type d -prune -exec du -sh {} \;

# macOS Library Caches
rm -rf ~/Library/Caches/*
```

---

## Performance

### AI generation > 30 detik

- Provider lambat. Switch ke Groq (sangat cepat) atau Gemini Flash.
- Network latency tinggi. Cek `ping api.openai.com` atau provider lain.

### Brand Brain page slow load

Banyak knowledge documents. Saat ini fetch all documents per brand. Pakai
pagination kalau >100 docs (perlu enhancement).

### Approval list slow saat banyak content

Default limit 100. Tambah filter status atau pagination kalau tidak cukup.

---

## Reset full system

⚠️ **Akan hapus SEMUA data semua user**.

```bash
# 1. Drop & recreate Turso DB
turso db destroy my-db --yes
turso db create my-db
turso db tokens create my-db   # update DATABASE_AUTH_TOKEN di .env

# 2. Restart backend
cd backend && npm run db:push -- --force && npm run start:dev

# 3. Clear frontend storage
# DevTools → Application → Clear all site data
```

---

## Belum ketemu?

1. Cek log backend (terminal di mana `npm run start:dev` jalan)
2. Cek browser DevTools console + Network tab
3. Cek audit log: `GET /api/audit?limit=50` untuk lihat history
4. Cek issue list di repo (kalau public)

Untuk reproduce bug:
- Akun fresh (register baru)
- Brand baru (jangan pakai data lama yang mungkin korup)
- Browser incognito (tidak ada cache/extensions)
