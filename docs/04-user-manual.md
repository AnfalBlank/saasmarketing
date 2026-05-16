# 04 — User Manual

Panduan lengkap untuk **end user** (owner, admin, editor, reviewer, viewer).
Setiap section: tujuan fitur → langkah pakai → tip.

## Daftar fitur

1. [Onboarding (register)](#onboarding-register)
2. [Brand Brain — setup identitas](#brand-brain)
3. [AI Studio — generate konten](#ai-studio)
4. [Approval Workflow](#approval-workflow)
5. [Planner — content calendar](#planner)
6. [Workflows — multi-agent pipeline](#workflows)
7. [Campaigns — autonomous AI](#campaigns)
8. [Auto Posting](#auto-posting)
9. [Trends — prediksi AI](#trends)
10. [Competitors — analisis](#competitors)
11. [Analytics](#analytics)
12. [Team — member & roles](#team)
13. [Settings — BYOK & audit](#settings)

---

## Onboarding (register)

**Tujuan:** Buat workspace baru.

1. Buka `http://localhost:3000` (atau URL produksi)
2. Klik **Get Started**
3. Isi: nama depan + belakang, nama organisasi, email, password
4. Klik **Create account**

**Yang terjadi otomatis di backend**:
- Organization dibuat (plan: starter)
- User Anda jadi `owner` (role full access)
- 1 brand default ter-create dengan nama organisasi
- JWT token disimpan di browser

Anda langsung di-redirect ke `/dashboard`.

**Login dengan Google**: kalau admin sudah konfigurasi `GOOGLE_CLIENT_ID`,
tombol **Continue with Google** aktif. Klik → consent → otomatis login.
Lihat [06 — Configuration](./06-configuration.md#google-oauth).

---

## Brand Brain

**Tujuan:** Pusat identitas brand. Setiap AI generation pakai context ini.

Buka **Brand Brain** di sidebar. 4 tab:

### Profile

Field paling penting untuk hasil AI yang on-brand:

| Field | Pengaruh |
|-------|----------|
| **Brand description** | Konteks dasar untuk AI |
| **Industry** | Default niche untuk Trend Prediction |
| **Target audience** | AI sesuaikan tone & contoh |
| **Tone of voice** | Luxury / Friendly / Bold / Playful / Formal |
| **CTA style** | Soft suggestive / Direct / FOMO |
| **Writing style** | Free text instruksi tambahan |
| **Forbidden words** | AI **tidak akan pakai** kata-kata ini (chip input) |
| **Preferred hashtags** | Pool hashtag yang prioritized |

Klik **Save changes** atas. Brand health score akan recalculate berdasarkan rules.

### Assets

- **Logo (light)** + **Logo (dark)** — upload PNG/SVG max 1 MB
- **Brand Colors** — color picker per warna, klik **Save colors**

### Knowledge Base

- Index URL: paste URL website → klik **Index URL**
- Paste teks: nama dokumen + isi → klik **Tambah teks**

Setiap dokumen tersimpan dan akan dipakai sebagai context AI di masa depan
(retrieval-augmented generation).

### AI Rules

Aturan eksplisit untuk AI:
- "Hindari hard sell — gunakan storytelling sensorik"
- "Selalu sertakan elemen aroma/momen di caption"

Klik **Add** untuk tambah rule. Klik trash untuk hapus.

**Tip:** Setup Brand Brain sekali di awal, hasil semua generation berikutnya
akan jauh lebih on-brand.

---

## AI Studio

**Tujuan:** Generate konten on-brand pakai AI dalam beberapa detik.

Buka **AI Studio**. Pilih dari 6 generator:

| Tool | Output | Use case |
|------|--------|----------|
| **Caption Generator** | 2 variant caption (emoji / no-emoji) + hashtag | Daily IG/TikTok/FB post |
| **Content Ideas** | 5/10/20/30 ide konten | Plan 1 minggu/bulan |
| **Script Generator** | Reels/TikTok/ads script dengan timestamp | Video content |
| **SEO Generator** | Meta title, description, outline, keyword cluster | Article/landing |
| **Landing Page** | Hero, USP, features, FAQ | Sales page copy |
| **Carousel** | Slide-by-slide content + design instruction | IG/LinkedIn carousel |

### Cara pakai

1. Pilih tool dari sidebar kiri
2. Isi form (topik wajib, lainnya opsional)
3. Klik **Generate with AI**
4. Output muncul di kanan dalam ~5-15 detik
5. Klik **Copy** di kanan card untuk copy text
6. Klik **Save Draft** untuk simpan ke Approval queue

### Tip

- **Brand Brain otomatis di-inject** — tidak perlu paste tone manual
- **Memory engine** menjaga AI tidak repetitif — kalau hook tertentu sudah dipakai,
  AI akan generate yang berbeda
- Klik **Regenerate** untuk variasi baru tanpa ubah form
- Token usage tampil di footer card

---

## Approval Workflow

**Tujuan:** Review & approve konten sebelum publish.

Buka **Approvals**. Setiap konten punya status:

```
draft → review → revision → approved → published
                    ↑          ↓
                    └─ kalau di-reject
```

### Cara pakai

1. **Filter** by status di chip atas (Semua, Draft, In Review, dst)
2. **Klik row** untuk buka panel detail kanan
3. Panel detail menampilkan:
   - Body preview (formatted)
   - Action buttons sesuai status
   - Tab **Comments** — diskusi tim
   - Tab **Activity** — timeline event lengkap

### Action

| Status | Action available |
|--------|------------------|
| Draft / Revision | "Send to Review" |
| Review | "Reject (revision)" + "Approve" |
| Approved | "Publish" |
| Published | (final state) |

### Bulk action

1. Centang checkbox di kiri row
2. Bar bulk muncul di atas
3. Klik: Send to review / Approve / Publish / Delete

### Comments

Di panel detail tab Comments:
- Tulis komentar revisi → **Send**
- Komentar tampil dengan author + waktu
- Setiap comment juga ter-record di Activity timeline

### Activity timeline

Semua event tercatat:
- created
- status_changed (with from→to badges)
- edited (dengan list field yang berubah)
- scheduled
- comment

---

## Planner

**Tujuan:** Schedule konten ke calendar multi-platform.

Buka **Planner**. Layout 2-col: calendar bulanan + Backlog (sticky kanan).

### Schedule baru

**Cara A — manual**:
1. Klik **New Post** atas kanan
2. Isi: title, type (caption/reels/carousel/story/post), platform, body, datetime
3. **Schedule**

**Cara B — drag-and-drop dari Backlog**:
1. Backlog menampilkan content `approved` atau `draft` yang belum ter-schedule
2. **Drag** card dari backlog → drop ke tanggal di calendar
3. Default jam 10:00, otomatis tersimpan

**Cara C — datetime picker (mobile-friendly)**:
1. Klik card di Backlog → datetime picker muncul
2. Pilih tanggal+jam → otomatis schedule

### Move antar hari

1. Drag post yang sudah di-schedule → drop ke hari lain
2. Jam dipertahankan (kalau ada)

### Unschedule

Hover post di calendar → klik **X** kecil. Post kembali ke Backlog.

### Multi-platform

Setiap platform punya warna:
- **Instagram** — pink (`IG`)
- **TikTok** — abu (`TT`)
- **Facebook** — biru (`FB`)
- **LinkedIn** — ungu (`LI`)

---

## Workflows

**Tujuan:** Rancang multi-agent pipeline. Setiap step adalah AI agent yang
output-nya jadi input step berikutnya.

Buka **Workflows**.

### 5 step type tersedia

| Step | Apa yang dia lakukan |
|------|----------------------|
| **Strategist** | Generate 5 ide konten + content pillars |
| **Copywriter** | Generate caption, terima konteks dari Strategist |
| **SEO** | Keyword cluster + meta data |
| **Reviewer** | QA: cek tone, repetisi, hard sell, beri feedback |
| **Publish** | Final marker, kirim ke approval queue |

### Buat workflow

1. Klik **New** → builder muncul
2. Isi nama + description
3. Klik step type di bagian "Add step" → masuk ke list
4. **Reorder**: klik chevron up/down per step
5. **Hapus**: klik trash per step
6. Klik **Save**

### Run workflow

1. Pilih workflow di list kiri
2. Isi topik di field "Topik untuk run"
3. Klik **Run**
4. Tunggu (real AI calls — biasanya 30-60 detik)
5. Hasil muncul di **Recent Runs** dengan rich detail per step:
   - Icon + label step
   - Duration
   - Summary 2-line
   - Error (kalau ada)

### Tip

- Urutan ideal: **Strategist → Copy → SEO → Reviewer → Publish**
- Strategi sebagai step pertama supaya jadi konteks untuk step berikut
- Reviewer di akhir sebelum Publish

---

## Campaigns

**Tujuan:** AI rancang strategi + auto-generate batch konten draft otomatis.

Buka **Campaigns**.

### Run autonomous campaign

1. Isi **Goal kampanye** (textarea, contoh: "Awareness koleksi Ramadhan dengan tone luxury")
2. Audience (opsional)
3. **Durasi**: 7/14/21/30 hari
4. **Konten draft**: 3/5/10 (jumlah caption yang AI auto-generate)
5. Klik **Run Campaign**
6. Tunggu ~30-60 detik tergantung jumlah draft

### Yang terjadi otomatis

1. Strategist AI generate N ide (= duration days)
2. Loop X ide pertama (= maxContent) → Copywriter AI generate caption
3. Setiap caption disimpan sebagai content draft dengan `scheduledAt = startDate + N days`
4. Pillars auto-derive dari frequency type ide

### Hasil

- **Pillars** — content pillar tags (chips)
- **Schedule** — list lengkap semua ide dengan day badge + draft indicator (✓ kalau auto-created)
- **Drafts** muncul di **Approvals** dan **Planner** dengan status `draft`

### Tip

- Mulai dengan **3 draft** untuk test, scale up setelah lihat kualitas
- Campaign **success** atau **failed** ditandai di history list
- Hapus campaign hanya menghapus metadata — content draft tetap ada

---

## Auto Posting

**Tujuan:** Worker otomatis publish konten ke platform sosial sesuai jadwal.

Buka **Auto Posting**.

### Connect mock account (testing)

1. Di panel kiri, isi handle (`@brand.test`)
2. Pilih platform — semua platform akan tersimpan dengan tag "mock"
3. Klik **Connect mock account**

Mock account akan simulate publish (95% success, 5% retry simulasi).

### Connect real account (production)

Butuh setup OAuth app per platform di developer console mereka. Lihat
[08 — Production Setup](./08-production-setup.md#instagram-graph-api).

### Schedule single

Lewat Planner (drag content ke calendar) — saat content scheduled, Anda bisa
manual create publish job lewat API.

### Bulk schedule

1. Pastikan ada minimal 1 content `approved` di Approvals
2. Di Auto Posting, pilih akun → klik **Bulk** button
3. Confirm: schedule semua content `approved` ke akun ini, satu per jam
4. Job langsung muncul di Publish Jobs panel

### Job lifecycle

| Status | Apa yang terjadi |
|--------|------------------|
| **Pending** | Menunggu `scheduledAt`. Action: Run now / Cancel |
| **Running** | Worker sedang process. Auto-update setiap 10s |
| **Success** | Posted! Klik "View post" untuk buka external URL |
| **Failed** | Provider error. Klik **Retry** untuk re-queue |
| **Cancelled** | Dihentikan manual. Tidak akan dijalankan |

### Worker behavior

- Scan tiap **15 detik** untuk pending jobs dengan `scheduledAt <= now`
- Process up to 10 jobs paralel per tick
- Auto-retry max **3x** untuk error retryable (network, 5xx)
- Hard error (auth invalid, missing image) → langsung failed

### Tip

- Saat job sukses, content otomatis ter-flip ke status `published`
- Live indicator: page auto-refresh tiap 10s tanpa reload
- Untuk test cepat: schedule 1 detik dari sekarang lalu klik **Run** untuk skip queue

---

## Trends

**Tujuan:** AI memprediksi topic/format/keyword/hashtag yang akan naik.

Buka **Trends**.

### Cara pakai

1. **Niche** (opsional, default = brand industry)
2. **Horizon**: 1 minggu / 1 bulan / 3 bulan
3. Klik **Predict**
4. Tunggu ~10 detik

### Hasil

**Predictions card** (8-12 entries) per category:
- 💡 **Topic** — ide tema konten
- ⚡ **Format** — format video/post
- ✨ **Keyword** — kata kunci untuk SEO/hashtag
- # **Hashtag** — hashtag spesifik

Setiap card menampilkan:
- Rising score 0-100 (gradient bar bottom)
- 1-line "why" reason
- Up to 3 example angles

**Recommended Actions** (3-6 items) — action item siap eksekusi.

### Tip

- **1 minggu** = trend yang sudah hot sekarang (low risk, sudah saturated)
- **1 bulan** = sweet spot untuk plan content calendar
- **3 bulan** = spekulatif, untuk strategic moves
- Klik kembali ke `/ai-studio` lalu pakai prediksi sebagai topic untuk caption generator

---

## Competitors

**Tujuan:** Track competitor + analisis tone/CTA/keyword pakai AI.

Buka **Competitors**.

### Tambah competitor

1. Isi **Instagram handle** (mis. `competitor.brand`)
2. Optional: Website URL
3. Klik **Tambah**

### Analyze

1. Pilih competitor di list kiri
2. Klik **Analyze** atas kanan
3. Tunggu ~10-20 detik (real fetch + AI)

### Hasil

**Provenance row**:
- Badge **AI analysis** (kalau berhasil) atau **Heuristic fallback** (kalau AI down)
- Badge **Scraped: [title]** atau **Scrape gagal: [error]**

**Charts**:
- **Tone Analysis** — 6-axis bar chart
- **CTA Style** — 4-axis bar chart
- **Top keywords** — chip list
- **Content mix** — 6-axis bar chart

**Strategi yang disarankan** (paragraph)

**Content angles yang belum dimanfaatkan** — 3 angle differentiation
yang bisa Anda eksekusi.

### Tip

- Untuk profile Instagram: hanya bio yang kena scrape (Graph API limitation
  untuk public access). AI tetap bisa analyze dari bio + handle.
- Untuk website: full HTML extract → keyword frequency analysis
- Klik **Analyze** ulang kapan saja untuk refresh

---

## Analytics

**Tujuan:** Lihat performance AI usage + content production.

Buka **Analytics**. 2 tab:

### Tab Overview

- **AI Generations (30d)** — total + delta vs prev period
- **Total Tokens** — kumulatif
- **Total Content** — semua status
- **Content (30d)** — bulan ini
- **Generation Trend** — line chart 30 hari
- **By Tool** — distribusi: caption/ideas/script/seo/landing/carousel
- **Platform Breakdown** — distribusi per platform

### Tab Advanced (lebih dalam)

- **Cost estimate (30d)** — `$0.0xxx` based on token × per-model rate
- **Approval velocity** — avg minutes dari created → approved/published
- **This week** — generations + delta vs last week
- **Tokens this week** — comparison
- **Tool Efficiency** — bar avg tokens & runs per tool
- **Status Funnel** — funnel chart approval (draft→review→...→published)
- **By Model** — per provider/model usage
- **Recent Hooks** — 5 hook terbaru dari memory engine

### Tip

- **Cost estimate** bukan billing actual — estimasi berdasarkan rate hardcoded.
  Cek dashboard provider Anda untuk angka real.
- **Approval velocity** baru valid kalau ada minimal 1 content yang approved/published

---

## Team

**Tujuan:** Invite member + assign role.

Buka **Team**. Hanya **Owner** & **Admin** yang bisa manage.

### Invite member

1. Form atas: nama lengkap + email + password awal + role
2. Klik **Invite**

Member dibuat dengan password awal. Bagikan ke yang bersangkutan; mereka
bisa ganti password setelah login (via Settings — coming soon, sementara
admin reset manual).

### Roles

| Role | Permission |
|------|------------|
| **Owner** | Full access workspace + billing |
| **Admin** | Manage workspace + team |
| **Editor** | Generate content, save draft |
| **Reviewer** | Approve/reject content |
| **Viewer** | Read-only |

### Update role

Klik dropdown di kolom Role per member. Selected = save langsung.

### Remove

Klik trash icon. Owner tidak bisa di-remove (safety check).

---

## Settings

**Tujuan:** Workspace config + BYOK + audit log.

Buka **Settings**.

### Organization

Read-only display dari nama org & plan.

### Billing

- Current plan
- Quota usage bar
- Token usage angka

### AI Provider (BYOK — Bring Your Own Key)

Default: pakai key dari env backend. Override per-org dengan key Anda sendiri:

1. Pilih **Provider** (OpenAI / Gemini / Z.ai / Groq / OpenRouter) — base URL & default model auto-fill
2. Adjust **Model** kalau perlu
3. Paste **API Key** (toggle eye untuk preview)
4. Klik **Save settings**

Key disimpan **AES-256-GCM encrypted** di DB. Tampilan masking format:
`sk-pr•••••••3aB9`.

Klik **Clear** untuk hapus key & kembali pakai env default.

### Audit Log

20 entry terbaru dengan:
- Action tag (mis. `auth.login`, `brand.update`)
- Resource ID
- IP address
- Timestamp

Untuk full audit, ada API `/audit?limit=N`.

### Notifications

Read-only saat ini (email approvals, weekly digest). Coming soon: Slack
integration + custom webhook.

---

## Akhir kata

Semua fitur di atas sudah end-to-end working dengan:
- Real AI generation (Gemini/OpenAI/Z.ai/dst)
- Multi-tenant data isolation
- Auth + authorization
- Audit trail

Untuk integration via API: lihat [05 — API Reference](./05-api-reference.md).
Untuk troubleshoot: lihat [09 — Troubleshooting](./09-troubleshooting.md).
