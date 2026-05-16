# Manggala AI Marketing OS — Frontend

Frontend untuk **Manggala AI Marketing OS** — AI Operating System untuk
marketing & branding bisnis Indonesia.

Built with **Next.js 15 (App Router)** + **TypeScript** + **TailwindCSS v4** +
**Lucide Icons**, dengan tema dark futuristic sesuai PRD.

## Stack

- Next.js 16 (App Router, Turbopack)
- TypeScript
- TailwindCSS v4
- Radix Slot + class-variance-authority (shadcn-style primitives)
- Lucide React icons

## Struktur

```
src/
├── app/
│   ├── (auth)/             # Login, Register
│   ├── (dashboard)/        # Authenticated app routes
│   │   ├── dashboard/      # Overview
│   │   ├── ai-studio/      # AI content generators
│   │   ├── brand-brain/    # Brand identity & knowledge
│   │   ├── planner/        # Content calendar
│   │   ├── workflow/       # Multi-agent orchestration
│   │   ├── approvals/      # Approval workflow
│   │   ├── analytics/      # Performance metrics
│   │   ├── competitors/    # Competitor intelligence
│   │   ├── design/         # AI image & design
│   │   ├── team/           # Roles & permissions
│   │   └── settings/       # Workspace, billing, AI providers
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx            # Landing page
├── components/
│   ├── ui/                 # Reusable primitives
│   ├── marketing/          # Landing page components
│   └── dashboard/          # Sidebar, topbar, page header
└── lib/
    └── utils.ts
```

## Routes

### Marketing
- `/` — Landing page (hero, features, modules, pricing, roadmap, CTA)

### Auth
- `/login` — Sign in (email + Google OAuth)
- `/register` — Daftar baru

### Dashboard
- `/dashboard` — Overview + quick actions + brand health
- `/ai-studio` — Caption / Ideas / Script / SEO / Landing / Carousel generator
- `/brand-brain` — Profile, Assets, Knowledge Base, AI Rules
- `/planner` — Calendar drag & drop multi-platform
- `/workflow` — Multi-agent workflow visualizer
- `/approvals` — Editor → Reviewer → Owner workflow
- `/analytics` — KPI, engagement chart, top hooks, platform breakdown
- `/competitors` — Tone & CTA analysis dari handle/URL
- `/design` — AI image & design brief
- `/team` — Member, role, permission
- `/settings` — Organization, billing, AI providers, API & webhooks

## Development

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # Production build
npm run start  # Run production
```

## Design System

- **Colors**: dark base (`rgb(8 8 12)`), primary violet (`139 92 246`),
  secondary cyan (`56 189 248`), accent pink (`236 72 153`).
- **Effects**: aurora gradient backgrounds, grid overlay, gradient text,
  glow shadows on focus/hover.
- **Typography**: Geist Sans + Geist Mono.

## Catatan

- Semua data saat ini **mock/static** untuk preview UI.
- Integrasi API ke backend NestJS akan ditambahkan pada fase berikutnya
  (sesuai PRD: `POST /content/generate`, `POST /brand/create`, dst).
- Brand Brain context, AI provider keys, dan auth flow masih placeholder.
