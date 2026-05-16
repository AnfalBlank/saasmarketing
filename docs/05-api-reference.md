# 05 — API Reference

Base URL: `http://localhost:4000/api` (dev) atau URL produksi Anda.

Semua endpoint kecuali `/auth/*` dan `/health` butuh header:
```
Authorization: Bearer <jwt-access-token>
Content-Type: application/json
```

Multi-tenant: backend filter semua query dengan `organizationId` dari JWT.
Tidak ada cara akses data org lain.

## Conventions

- Status `2xx`: success
- Status `4xx`: client error (validation, auth, ownership)
- Status `5xx`: server error (DB down, AI provider error)
- Error response: `{ statusCode, error, message, path }`
- Timestamps: Unix epoch milliseconds (UTC)
- Rate limit: 10 req/sec, 200 req/min global

---

## Health

### `GET /health`

Probe endpoint, no auth.

```json
200 OK
{ "ok": true, "ts": 1778952639870, "service": "manggala-ai-backend" }
```

---

## Auth

### `POST /auth/register`

Create org + first user.

```json
{
  "fullName": "Adi Pratama",
  "email": "adi@brand.id",
  "password": "min-8-chars",
  "organizationName": "PT. Brand Indonesia"
}
```

```json
201 Created
{
  "accessToken": "eyJhbGc...",
  "user": { "id": "usr_...", "email": "...", "fullName": "...", "role": "owner", "organizationId": "org_..." },
  "organization": { "id": "org_...", "name": "...", "plan": "starter" }
}
```

### `POST /auth/login`

```json
{ "email": "adi@brand.id", "password": "..." }
```

Same response shape sebagai `/register`.

### `GET /auth/me`

```json
200 OK
{
  "user": { "id", "email", "fullName", "role", "avatarUrl", "organizationId" },
  "organization": { "id", "name", "plan" } | null
}
```

### `POST /auth/logout`

Audit-log only. Frontend menghapus token sendiri.

### `GET /auth/google`

Redirect ke Google consent. Tidak perlu auth.

### `GET /auth/google/callback`

Callback Google. Set token ke fragment & redirect ke `FRONTEND_URL/auth/callback#token=...`.

### `GET /auth/google/status`

```json
200 OK
{ "enabled": true|false }
```

---

## Brands

### `GET /brands`

```json
200 OK
[
  {
    "id": "brd_...",
    "name": "...",
    "description": "...",
    "industry": "...",
    "targetAudience": "...",
    "toneOfVoice": "Luxury Modern",
    "ctaStyle": "Soft suggestive",
    "writingStyle": "...",
    "forbiddenWords": ["murah"],
    "preferredHashtags": ["#Premium"],
    "brandColors": [{"name":"Primary","hex":"#8B5CF6"}],
    "rules": ["No hard sell"],
    "logoUrl": "data:image/png;base64,...",
    "logoDarkUrl": null,
    "organizationId": "org_...",
    "createdAt": 1778..., "updatedAt": 1778...
  }
]
```

### `GET /brands/:id`
### `POST /brands`

Body: `{ name (required), description?, industry?, ...semua field di atas? }`

### `PATCH /brands/:id`

Partial update. Field yang tidak dikirim tidak diubah.

### `POST /brands/:id/logo`

```json
{ "dataUrl": "data:image/png;base64,...", "variant": "light" | "dark" }
```

### `DELETE /brands/:id`

---

## Brand Health & Memory

### `GET /brand-health`

Health untuk default brand.

```json
{
  "score": 83,
  "breakdown": {
    "toneConsistency": 92,
    "ctaVariety": 78,
    "hookDiversity": 80
  },
  "sampleSize": 24,
  "brandId": "brd_...",
  "brandName": "..."
}
```

### `GET /brands/:id/health`

Per-brand version.

### `GET /brands/:id/memory?limit=N`

```json
[
  {
    "id": "mem_...",
    "kind": "hook" | "cta" | "caption" | "campaign",
    "content": "...",
    "metadata": "{...}",
    "createdAt": 1778...
  }
]
```

---

## Knowledge Base

### `GET /knowledge?brandId=...`
### `POST /knowledge`

```json
{
  "type": "pdf" | "docx" | "url" | "text",
  "name": "Brand Story",
  "content": "raw text",
  "source": "https://...",
  "sizeBytes": 1234,
  "brandId": "brd_..."
}
```

### `POST /knowledge/url`

```json
{ "url": "https://yourbrand.com/about", "brandId": "brd_..." }
```

### `DELETE /knowledge/:id`

---

## AI Generation

### `POST /ai/generate`

```json
{
  "tool": "caption" | "ideas" | "script" | "seo" | "landing" | "carousel",
  "topic": "Launching parfum unisex Ramadhan",
  "platform": "instagram" | "tiktok" | "facebook" | "linkedin" | "threads" | "twitter" | "web",
  "goal": "awareness" | "engagement" | "conversion" | "launching",
  "tone": "(opsional, override brand tone)",
  "cta": "Cek bio sekarang",
  "brief": "(untuk SEO/landing)",
  "audience": "(untuk landing)",
  "duration": "30" | "60" | "90" | "Short" | "Medium" | "Long",
  "count": "5" | "10" | "20" | "30",
  "format": "Mixed" | "Reels" | "Carousel" | ...,
  "brandId": "(opsional, default: org default brand)"
}
```

```json
200 OK
{
  "id": "gen_...",
  "tool": "caption",
  "brandId": "brd_...",
  "model": "gemini-2.5-flash",
  "durationMs": 4523,
  "usage": {
    "promptTokens": 162,
    "completionTokens": 423,
    "totalTokens": 1249
  },
  "data": {
    // Schema tergantung tool, contoh untuk caption:
    "variants": [
      { "tag": "Variant A · Emoji", "text": "...", "hashtags": ["#..."] },
      { "tag": "Variant B · No Emoji", "text": "...", "hashtags": [] }
    ]
  }
}
```

Output schema per tool:

| Tool | Top-level keys |
|------|----------------|
| `caption` | `variants[]: {tag, text, hashtags}` |
| `ideas` | `ideas[]: {day, type, title, hook}` |
| `script` | `script[]: {segment, voiceover, visual}` |
| `seo` | `metaTitle, metaDescription, outline[], keywords[]` |
| `landing` | `hero, usp[], features[], faq[]` |
| `carousel` | `slides[]: {index, role, text, design}` |

### `GET /ai/history?limit=N`

### `GET /ai/usage`

```json
{
  "totalGenerations": 42,
  "totalTokens": 12345,
  "monthlyQuota": 2000
}
```

---

## Contents

### `GET /contents?status=draft&limit=100`

### `GET /contents/stats`

```json
{ "total": 12, "published": 3, "approved": 5, "thisMonth": 8 }
```

### `GET /contents/upcoming?limit=5`

### `GET /contents/:id`
### `POST /contents`

```json
{
  "type": "caption" | "reels" | "carousel" | ...,
  "platform": "instagram" | ...,
  "title": "...",
  "body": "...",
  "hashtags": [],
  "brandId": "(opsional)",
  "campaignId": "(opsional)",
  "status": "draft" | "review" | "revision" | "approved" | "published",
  "scheduledAt": 1778... | null
}
```

### `PATCH /contents/:id`

Partial update + auto-record activity entry.

### `PATCH /contents/:id/status`

```json
{ "status": "approved", "note": "Looks good" }
```

### `PATCH /contents/:id/schedule`

```json
{ "scheduledAt": 1778... | null }
```

### `POST /contents/bulk`

```json
{
  "ids": ["ctn_a", "ctn_b"],
  "action": "transition" | "delete",
  "status": "approved"  // required jika action=transition
}
```

### `GET /contents/:id/comments`
### `POST /contents/:id/comments`

```json
{ "body": "Tone perlu diperbaiki" }
```

### `DELETE /contents/:id/comments/:commentId`

### `GET /contents/:id/activity`

```json
[
  {
    "id": "act_...",
    "type": "status_changed",
    "fromValue": "draft",
    "toValue": "review",
    "note": "...",
    "userId": "...",
    "userName": "Adi Pratama",
    "createdAt": 1778...
  }
]
```

### `DELETE /contents/:id`

---

## Campaigns (manual)

### `GET /campaigns`
### `POST /campaigns`

```json
{
  "name": "Ramadhan 2025",
  "objective": "Awareness",
  "brandId": "(opsional)",
  "startDate": 1778..., "endDate": 1778...,
  "status": "draft" | "active" | "done"
}
```

### `PATCH /campaigns/:id`
### `DELETE /campaigns/:id`

---

## Workflows (multi-agent)

### `GET /workflows`
### `GET /workflows/:id`
### `POST /workflows`

```json
{
  "name": "Content Pipeline",
  "description": "Strategist → Copy → SEO → Reviewer",
  "steps": [
    { "type": "strategist" },
    { "type": "copywriter" },
    { "type": "seo" },
    { "type": "reviewer" },
    { "type": "publish" }
  ]
}
```

`type`: `strategist | copywriter | seo | reviewer | publish`.

### `PATCH /workflows/:id`

Partial — bisa update name, description, steps (full replace), isActive.

### `POST /workflows/:id/run`

```json
{
  "topic": "Launching parfum unisex Ramadhan",
  "platform": "instagram",
  "goal": "awareness"
}
```

```json
200 OK
{
  "id": "run_...",
  "workflowId": "wf_...",
  "workflowName": "...",
  "status": "success" | "failed",
  "durationMs": 32145,
  "steps": [
    {
      "type": "strategist",
      "status": "success",
      "durationMs": 9960,
      "generationId": "gen_...",
      "output": {...},
      "summary": "Day 1: Tantangan Blind Test...\nDay 2: ..."
    },
    ...
  ],
  "error": null
}
```

### `GET /workflows/runs?limit=10`

History runs untuk org.

### `DELETE /workflows/:id`

---

## Autonomous AI Campaigns

### `GET /ai-campaigns`
### `GET /ai-campaigns/:id`

```json
{
  "id": "aic_...",
  "goal": "Awareness koleksi Ramadhan",
  "audience": "Wanita 25-40",
  "durationDays": 14,
  "startDate": 1778...,
  "status": "running" | "success" | "failed",
  "pillars": ["Reels", "Carousel", "Story"],
  "schedule": [
    {
      "day": 1, "type": "Reels",
      "title": "...", "hook": "...",
      "contentId": "ctn_...", "status": "draft"
    },
    ...
  ],
  "generatedContentIds": ["ctn_a", "ctn_b"],
  "error": null,
  "durationMs": 24521,
  "createdAt": 1778...
}
```

### `POST /ai-campaigns`

Trigger autonomous generation.

```json
{
  "goal": "Awareness koleksi Ramadhan dengan tone luxury",
  "audience": "Wanita 25-40",
  "durationDays": 14,
  "maxContent": 5
}
```

Backend akan:
1. Strategist AI → generate `durationDays` ide
2. For first `maxContent` ide → Copywriter AI → save sebagai content draft

Response shape sama dengan GET di atas (status awal `running`, terminate jadi `success`/`failed`).

### `DELETE /ai-campaigns/:id`

Hanya hapus campaign metadata. Content drafts yang sudah dibuat tetap ada.

---

## Trend Prediction

### `POST /trends/predict`

```json
{
  "niche": "parfum lokal",  // opsional, default: brand industry
  "horizon": "1w" | "1m" | "3m",
  "brandId": "(opsional)"
}
```

```json
200 OK
{
  "niche": "parfum lokal",
  "horizon": "1m",
  "generatedAt": 1778...,
  "source": "ai" | "heuristic",
  "predictions": [
    {
      "label": "Behind-the-scene founder",
      "category": "topic" | "format" | "keyword" | "hashtag",
      "rising": 78,
      "why": "Authenticity content tetap mendominasi engagement reels.",
      "exampleAngles": ["Day in the life founder", "Cerita awal mula brand"]
    },
    ...
  ],
  "recommendedActions": [
    "Post 1 reel behind-the-scene per minggu",
    ...
  ]
}
```

---

## Competitors

### `GET /competitors`
### `GET /competitors/:id`
### `POST /competitors`

```json
{
  "handle": "competitor.brand",
  "url": "https://...",
  "followers": 124000,
  "growthPct": 18
}
```

### `PATCH /competitors/:id`

### `POST /competitors/:id/analyze`

Trigger real scrape + AI analysis. Return updated competitor with `analysis` field:

```json
{
  ...,
  "analysis": {
    "tone": [{"label":"Friendly","value":62}, ...],
    "cta": [...],
    "keywords": ["parfum lokal", "aroma signature", ...],
    "contentMix": [...],
    "suggestion": "Brand ini fokus...",
    "angles": ["3 angle differentiation"],
    "source": "ai" | "heuristic",
    "scraped": {
      "ok": true,
      "url": "https://...",
      "title": "...",
      "error": null
    }
  },
  "lastAnalyzedAt": 1778...
}
```

### `DELETE /competitors/:id`

---

## Images (Design Brief)

### `GET /images?limit=30`
### `POST /images/generate`

```json
{
  "prompt": "Mood luxury minimalist for parfum",
  "brief": "...",
  "aspect": "1:1" | "4:5" | "9:16" | "16:9",
  "style": "Brand default" | "Minimalist" | "Editorial" | "Cinematic",
  "brandId": "(opsional)"
}
```

Saat ini menyimpan brief metadata. Real image generation (DALL-E/Stability)
belum ter-integrate — `imageUrl` selalu `null`.

### `DELETE /images/:id`

---

## Team

### `GET /team`

### `POST /team/invite`

Hanya owner & admin.

```json
{
  "email": "editor@brand.id",
  "fullName": "Editor One",
  "role": "editor" | "reviewer" | "viewer" | "admin",
  "password": "min-8-chars"
}
```

### `PATCH /team/:id`

```json
{ "fullName": "...", "role": "..." }
```

### `DELETE /team/:id`

Tidak bisa hapus diri sendiri atau owner.

---

## Analytics

### `GET /analytics/overview`

```json
{
  "totalGenerations": 42,
  "totalTokens": 12345,
  "generationsLast30": 30,
  "generationsDeltaPct": 18,
  "totalContent": 12,
  "contentLast30": 8,
  "byTool": [{"tool":"caption","count":15}, ...],
  "byPlatform": [{"platform":"instagram","count":8}, ...]
}
```

### `GET /analytics/trend`

```json
[
  { "day": "2026-05-01", "count": 3 },
  ...
]
```

### `GET /analytics/advanced`

```json
{
  "toolEfficiency": [
    { "tool":"caption", "avgTokens":1240, "totalTokens":12400, "runs":10 },
    ...
  ],
  "statusFunnel": [
    { "status":"draft", "count":3 }, ...
  ],
  "modelBreakdown": [
    { "model":"gemini-2.5-flash", "count":42, "tokens":12345 },
    ...
  ],
  "topHooks": [
    { "text":"...", "createdAt":1778... },
    ...
  ],
  "weekly": {
    "thisWeek": { "generations":12, "tokens":4321, "content":3 },
    "lastWeek": {...}
  },
  "velocity": { "sampleSize":3, "avgMinutes":85 },
  "costEstimateUsd": 0.0234,
  "windowDays": 30,
  "since": "2026-04-15T..."
}
```

---

## Settings (BYOK)

### `GET /settings`

```json
{
  "aiProvider": "openai",
  "aiBaseUrl": null,
  "aiModel": "gpt-4o-mini",
  "aiKeyMasked": "sk-p••••••••3aB9",
  "hasCustomKey": true,
  "notifyEmail": true
}
```

### `PATCH /settings`

```json
{
  "aiProvider": "gemini",
  "aiBaseUrl": "https://generativelanguage.googleapis.com/v1beta/openai/",
  "aiModel": "gemini-2.5-flash",
  "aiApiKey": "AIzaSy...",        // optional, encrypted at rest
  "notifyEmail": true
}
```

Set `aiApiKey: null` untuk hapus & kembali pakai env default.

---

## Audit Log

### `GET /audit?limit=100`

```json
[
  {
    "id": "aud_...",
    "userId": "...",
    "action": "auth.login" | "auth.register" | "auth.logout" | "auth.login.failed" | "auth.login.google" | "auth.register.google",
    "resource": "user:..." | null,
    "metadata": {...} | null,
    "ipAddress": "...",
    "userAgent": "...",
    "createdAt": 1778...
  }
]
```

---

## Social Accounts (Auto Posting)

### `GET /social-accounts`

```json
[
  {
    "id":"sac_...",
    "platform":"mock"|"instagram"|...,
    "accountId":"<platform-side id>",
    "handle":"@brand",
    "status":"connected"|"revoked"|"error",
    "lastError":null,
    "expiresAt":1778...,
    "accessTokenMasked":"mock••••••••",
    "scopes":["..."],
    "createdAt":1778...
  }
]
```

### `POST /social-accounts/connect-mock`

Untuk testing tanpa OAuth real.

```json
{ "handle": "@brand.test", "platform": "mock" | "instagram" | ... }
```

### `POST /social-accounts/connect`

Production — setelah OAuth flow di luar sistem dapat token.

```json
{
  "platform": "instagram",
  "accountId": "<IG Business User ID>",
  "handle": "@brand",
  "accessToken": "<long-lived token>",
  "refreshToken": "(opsional)",
  "expiresAt": 1778...,
  "scopes": ["instagram_basic","instagram_content_publish"]
}
```

Token disimpan AES-256-GCM encrypted.

### `DELETE /social-accounts/:id`

---

## Publish Jobs

### `GET /publish-jobs?status=pending&limit=100`

```json
[
  {
    "id":"pub_...",
    "contentId":"ctn_...",
    "socialAccountId":"sac_...",
    "platform":"instagram",
    "scheduledAt":1778...,
    "status":"pending"|"running"|"success"|"failed"|"cancelled",
    "attempts":0,
    "externalId":null,
    "externalUrl":null,
    "lastError":null,
    "createdAt":1778..., "updatedAt":1778...
  }
]
```

### `POST /publish-jobs`

```json
{
  "contentId":"ctn_...",
  "socialAccountId":"sac_...",
  "scheduledAt":1778...
}
```

### `POST /publish-jobs/bulk`

Schedule semua content `approved` ke akun, dengan cadence.

```json
{
  "socialAccountId":"sac_...",
  "cadenceMinutes": 60,    // optional, default 60
  "startAtMs": 1778...     // optional, default now+1m
}
```

```json
{ "scheduled": 5, "ids": ["pub_a", "pub_b", ...] }
```

### `POST /publish-jobs/:id/cancel`

Hanya untuk status pending.

### `POST /publish-jobs/:id/retry`

Hanya untuk status failed. Reset attempts → 0, status → pending.

### `POST /publish-jobs/:id/run`

Manual trigger immediate run, bypass scheduledAt.

---

## Error responses

```json
{
  "statusCode": 401,
  "error": "Unauthorized",
  "message": "Email atau password salah",
  "path": "/api/auth/login"
}
```

```json
{
  "statusCode": 429,
  "error": "insufficient_quota",
  "message": "Kuota AI provider Anda habis atau billing belum diaktifkan...",
  "path": "/api/ai/generate"
}
```

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["password must be longer than or equal to 8 characters"]
}
```

---

## Rate limits

Global:
- 10 requests / second
- 200 requests / minute

Per-IP. Saat exceeded:

```
HTTP 429 ThrottlerException
{ "statusCode": 429, "message": "ThrottlerException: Too Many Requests" }
```
