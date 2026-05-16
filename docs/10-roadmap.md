# 10 — Changelog & Roadmap

## Version history

### v0.4 — Phase 4 (Mei 2026) ✅ DONE

**Autonomous AI**
- Autonomous Campaigns: AI generate strategi + batch konten otomatis
- Auto Posting worker: 15s scan + retry + 5 platform support
- Trend Prediction: AI forecaster per niche/horizon

**Frontend**
- 3 page baru: `/campaigns`, `/auto-posting`, `/trends`
- Sidebar restructured: Main / Operate / Insight / Settings

**Backend**
- 3 module baru: `publishing`, `ai-campaigns`, `trends`
- Provider abstraction: `mock` + `instagram` (Graph API ready)
- 3 tabel baru: `social_accounts`, `publish_jobs`, `ai_campaigns`

### v0.3 — Phase 3 (Mei 2026) ✅ DONE

**Intelligence**
- Competitor Real Scraper: native fetch + AI analysis dengan heuristic fallback
- Multi-Agent Visual Builder: drag-reorder steps, add/remove
- Advanced Analytics: cost estimate, velocity, weekly comparison, status funnel

### v0.2 — Phase 2 (Mei 2026) ✅ DONE

**Workflow & Approval**
- Workflow Engine real chaining (Strategist → Copywriter → SEO → Reviewer)
- Approval polish: comments, activity timeline, bulk actions
- Planner integration: drag-drop reschedule, mobile fallback

### v0.1 — Phase 1 MVP (Mei 2026) ✅ DONE

**Foundation**
- Auth (email/password + Google OAuth)
- Brand Brain (profile, tone, rules, knowledge, colors, logo)
- AI Content Generator (6 tools)
- Memory Engine + Brand Health
- BYOK Settings (AES-256-GCM)
- Audit Log + Rate Limiting

---

## Phase 5 — Production hardening (NEXT)

| Item | Priority | Effort | Status |
|------|----------|--------|--------|
| Image hosting (S3/R2) | Critical untuk IG real publish | M | Pending |
| Real Meta App + OAuth UI | Critical untuk Instagram real | L | Pending |
| TikTok / FB / LinkedIn / Twitter providers | High | L per platform | Pending |
| Image generation real (DALL-E / Stability) | High | M | Pending |
| Sentry / error monitoring | High | S | Pending |
| Redis-backed queue (BullMQ) | Medium (saat scale) | M | Pending |
| Email notifications (approve, mention) | Medium | M | Pending |
| Custom webhooks | Medium | S | Pending |
| Slack integration (notify) | Low | M | Pending |
| Password reset flow | Medium | S | Pending |
| Email verification | Medium | S | Pending |
| User profile page | Low | S | Pending |
| Database connection pooling tuning | Medium (scale) | S | Pending |
| Rate limit per-user (bukan per-IP) | Medium | S | Pending |

S = small (1-2 hari), M = medium (3-5 hari), L = large (1-2 minggu)

---

## Future phases

### Phase 6 — Vector search & RAG advanced

- Embedding knowledge base ke vector DB (Qdrant)
- Semantic search di knowledge base
- AI generate dengan retrieval konteks sesuai topic
- Similarity detection lebih akurat untuk memory engine
- "Find similar content" feature di approvals

### Phase 7 — Multi-language

- UI i18n (Bahasa Indonesia / English)
- AI prompt template per language
- Generate content dengan language selector
- RTL support (Arabic untuk Timur Tengah)

### Phase 8 — Multi-modal

- Video script → storyboard generator
- Audio transcription (untuk podcast → caption)
- Image-to-caption (upload image, AI generate caption)
- Voice clone untuk voice-over

### Phase 9 — Marketplace

- Template marketplace (workflow, brand presets)
- Community-shared prompts
- Agency white-label tier

### Phase 10 — Advanced agents

- LangGraph integration
- Custom agent definition (user-defined system prompts)
- Tool use: search, calculator, custom API calls
- Long-running agentic workflows

---

## Known limitations

### Saat ini

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| Image stored as base64 data URL | IG Graph reject | Upgrade ke S3 (Phase 5) |
| In-process worker single instance | Race condition kalau scale horizontal | Pakai BullMQ (Phase 5) |
| No password reset flow | User stuck kalau lupa | Manual SQL reset (lihat 07-ops) |
| No email verification | Spam/abuse risk | OK untuk B2B internal |
| Audit log retention unlimited | Storage growing | Manual cleanup (07-ops) atau add cron (Phase 5) |
| Rate limit per-IP | Bisa di-bypass dengan VPN | Tambah per-user (Phase 5) |
| Mock publishing 5% random fail | Confusing untuk demo | Adjust di `mock.provider.ts` |

### By design (bukan bug)

- **No real-time collab** (no WebSocket). Approval comments tidak push notification.
- **Single AI provider per request**. Tidak ada fallback chain (mis. OpenAI → Gemini saat OpenAI down).
- **No content preview per platform** (mis. preview IG card). User lihat raw text.
- **Worker tick 15s**. Job earliest jalan 15s setelah `scheduledAt`. Tidak real-time.
- **Trend prediction tidak include real social data**. AI forecaster pakai training knowledge — bukan fetch trending IG/TikTok hashtags real-time.

---

## Database growth estimate

Per 1000 active users (rough):

| Tabel | Rows / month | Storage |
|-------|--------------|---------|
| `users` | +100 (signup) | ~5 KB/user |
| `contents` | +20.000 | ~5 MB |
| `ai_generations` | +30.000 | ~50 MB (response cache) |
| `memories` | +50.000 | ~10 MB |
| `audit_logs` | +500.000 | ~30 MB |
| `publish_jobs` | +20.000 | ~3 MB |
| `content_activity` | +100.000 | ~10 MB |

Total: ~110 MB/month per 1000 users. Turso plan starter 1 GB cukup untuk
~9 bulan growth tanpa archival.

Strategy untuk scale:
- Move `ai_generations` ke cold storage (S3) setelah 90 hari
- Compress `audit_logs` ke partition by month
- Archive `publish_jobs` success ke S3 setelah 30 hari
- Vacuum SQLite secara berkala

---

## Pricing model (sesuai PRD section 14)

| Plan | Target | Quota | Harga (proposed) |
|------|--------|-------|------------------|
| **Starter** | UMKM, personal | 1 brand, 300 gen/bulan | Rp 199K/bulan |
| **Pro** | Bisnis multi-brand | 5 brand, 2.000 gen/bulan | Rp 499K/bulan |
| **Agency** | Agency | Unlimited brand, 10.000 gen/bulan | Rp 1.499K/bulan |
| **Enterprise** | Korporat | Custom | Custom |

Belum ada billing implementation. Roadmap:
- Stripe integration (Phase 5)
- Quota enforcement di middleware (saat ini quota cuma display, tidak enforce)
- Trial 14 hari otomatis
- Invoice generation

---

## Contributing

Kalau Anda extend sistem ini:

1. Mulai dari [03 — Architecture](./03-architecture.md) untuk pahami struktur
2. Module baru: ikuti pattern di `backend/src/<module>/` (controller + service + dto + module)
3. Frontend page baru: tambah di `frontend/src/app/(dashboard)/<page>/page.tsx` + register di sidebar
4. Schema change: update `db/schema.ts` → `npm run db:push -- --force`
5. Test E2E: tulis script bash di `backend/test-*.sh` (pattern ada di repo history)

PR review checklist:
- [ ] Backend build passes (`npm run build`)
- [ ] Frontend build passes
- [ ] Endpoint baru dilindungi `JwtAuthGuard` (kecuali public)
- [ ] Multi-tenant isolation: query filter `organizationId`
- [ ] DTO punya validator decorators
- [ ] Error message friendly di Indonesian (atau bilingual)
- [ ] Documentation updated (`docs/`)

---

## Credits

- **PRD**: PT. Manggala Utama Indonesia
- **Implementation**: AI-assisted development
- **Stack**: Next.js, NestJS, Drizzle, Turso, OpenAI ecosystem
- **Inspirations**: Jasper, Copy.ai, Hootsuite, Buffer
