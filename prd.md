PRD — AI Marketing & Social Media Operating System
PT. Manggala Utama Indonesia
1. Executive Summary
Nama Produk

Manggala AI Marketing OS
(working title)

Deskripsi Produk

Platform SaaS berbasis AI yang membantu bisnis, agency, dan tim marketing untuk:

membuat konten secara konsisten,
menjaga identitas brand,
mengelola workflow marketing,
menghasilkan caption, script, ide konten, SEO, dan campaign,
serta mengintegrasikan AI dengan social media dan tools desain.

Platform menggunakan:

LLM (ChatGPT/OpenAI),
brand memory,
vector database,
workflow AI agent,
dan social media integrations.
2. Problem Statement
Masalah Saat Ini
Internal Tim Marketing
Tone konten tidak konsisten
Caption dibuat berbeda-beda oleh tiap admin
Sulit maintain branding
Produksi konten lambat
Ide konten cepat habis
Tidak ada knowledge centralization
Agency
Banyak client → sulit maintain voice tiap brand
Revisi berulang
Workflow manual
Tidak scalable
Bisnis UMKM
Tidak punya tim copywriter
Tidak mengerti prompt AI
Tidak konsisten posting
Kesulitan membuat strategi konten
3. Goals
Business Goals
Membuat SaaS AI marketing lokal Indonesia
Menjadi AI operating system untuk bisnis
Mengurangi waktu produksi konten hingga 70%
Menjaga konsistensi brand voice
User Goals
Generate konten cepat
Tone konsisten
Workflow sederhana
Approval lebih mudah
Multi-platform content generation
4. Target Users
Primary Users
Agency Digital Marketing
Social media agency
Branding agency
Content creator agency
Secondary Users
Bisnis / UMKM
Brand fashion
Parfum
Kuliner
Koperasi
Corporate
Enterprise Users
Tim marketing internal perusahaan
Multi-branch company
Franchise
5. Core Features
MODULE 1 — Authentication & Organization
Features
Register
Login
OAuth Google
Multi-tenant organization
Team management
Role permission
Roles
Role	Permission
Owner	Full access
Admin	Manage workspace
Editor	Generate/edit content
Reviewer	Approve content
Viewer	Read only
MODULE 2 — Brand Brain System
Purpose

Pusat identitas brand.

Features
Brand Profile
Brand name
Description
Industry
Target audience
Tone of voice
CTA style
Writing style
Forbidden words
Hashtag preset
Brand Assets
Upload logo
Brand colors
Typography
Visual references
Brand Knowledge

Upload:

PDF
DOCX
Website URL
Company profile
SOP
Product catalog
AI Usage

Digunakan otomatis di seluruh generation.

MODULE 3 — AI Content Generator
3.1 Caption Generator
Inputs
Platform
Content topic
Goal
Tone
CTA
Outputs
Caption
CTA
Hashtags
Emoji version
Non-emoji version
Supported Platforms
Instagram
TikTok
Facebook
Threads
LinkedIn
Twitter/X
3.2 Content Idea Generator
Outputs
Viral ideas
Hook ideas
30-day content ideas
Content pillar strategy
3.3 Script Generator
Outputs
Reels script
TikTok script
Ads script
UGC script
Voice over script
3.4 SEO Generator
Outputs
SEO article
Meta title
Meta description
Schema markup
Keyword clustering
3.5 Landing Page Generator
Outputs
Hero section
CTA
Features
USP
Testimonial copy
FAQ
3.6 Carousel Generator
Outputs
Slide-by-slide content
Design instruction
CTA slide
MODULE 4 — AI Workflow Engine
Purpose

Menghubungkan banyak AI agent.

Workflow Example
Strategist AI
→ Copywriter AI
→ SEO AI
→ Reviewer AI
→ Final Output
Features
Workflow builder
Prompt chaining
Multi-agent orchestration
Retry mechanism
Human approval
MODULE 5 — Brand Consistency Engine
Purpose

Menjaga semua output tetap konsisten.

Features
Memory System

Menyimpan:

posting sebelumnya
campaign aktif
CTA yang digunakan
style konten
Similarity Detection

Mendeteksi:

caption mirip
hook berulang
CTA duplicate
AI Rules

Contoh:

jangan gunakan kata “murah”
gunakan tone luxury
hindari hard selling
MODULE 6 — Social Media Planner
Features
Content calendar
Drag & drop planner
Schedule posting
Campaign planning
Integrations
Instagram
Facebook
TikTok
LinkedIn
MODULE 7 — Approval Workflow
Features
Draft
Review
Revision
Approval
Publish
Flow
Editor → Reviewer → Owner → Publish
MODULE 8 — Analytics Dashboard
Metrics
Engagement
Reach
CTR
Content performance
AI usage
Most effective hooks
MODULE 9 — Competitor Intelligence
Inputs
Instagram competitor
Website competitor
Outputs
Tone analysis
CTA analysis
Content strategy
Keyword analysis
MODULE 10 — AI Image & Design Assistant
Features
Generate design brief
AI image generation
Canva export
Figma export
6. AI Architecture
AI Stack
Layer	Technology
LLM	OpenAI GPT
Embedding	text-embedding
Vector DB	Qdrant
Workflow	LangGraph
Memory	PostgreSQL + Vector
AI Prompt Structure
System Prompt
You are official AI marketing assistant.
Brand Prompt
Brand tone is luxury modern.
Task Prompt
Generate Instagram caption.
RAG Flow
User Request
→ Retrieve Brand Data
→ Retrieve Campaign Memory
→ Build Prompt
→ AI Generation
→ Consistency Validation
→ Final Output
7. Technical Architecture
Frontend
Stack
Next.js
TailwindCSS
shadcn/ui
Framer Motion
Backend
Stack
NestJS
PostgreSQL
Redis
BullMQ
AI Services
OpenAI API
Anthropic
Gemini
Storage
S3 Compatible Storage
Deployment
Docker
Ubuntu VPS
Coolify
8. Database Design
Core Tables
organizations
id
name
plan
users
id
organization_id
role
brands
id
organization_id
tone
style
campaigns
id
brand_id
objective
contents
id
campaign_id
type
status
ai_generations
id
prompt
response
token_usage
memories
id
brand_id
embedding
metadata
9. API Design
REST APIs
Auth
POST /auth/login
POST /auth/register
Content
POST /content/generate
GET /content/history
Brand
POST /brand/create
PUT /brand/update
Campaign
POST /campaign/create
10. User Flow
First Setup
Register
→ Create Organization
→ Create Brand
→ Upload Brand Assets
→ Setup Tone
→ Upload Knowledge Base
→ Generate Content
11. UI/UX Requirements
Design Style
Modern SaaS
Dark mode
AI futuristic
Clean dashboard
Main Pages
Dashboard
analytics
quick generate
recent content
AI Studio
content generator
prompt builder
Brand Brain
brand setup
memory management
Planner
content calendar
Approvals
revision workflow
12. Security
Requirements
JWT auth
Rate limiting
API encryption
Multi-tenant isolation
Audit logs
13. Scalability
Requirements
Horizontal scaling
Queue system
AI caching
CDN
Background workers
14. Monetization
Pricing
Plan	Features
Starter	1 brand
Pro	multi-brand
Agency	team workflow
Enterprise	custom AI
15. Roadmap
MVP (Phase 1)
Authentication
Brand Brain
Caption Generator
Content Idea Generator
Basic Memory
Phase 2
Workflow AI
Planner
Approval system
Phase 3
Analytics
Competitor analysis
Multi-agent orchestration
Phase 4
AI autonomous campaign
Auto posting
AI trend prediction
16. KPI Success Metrics
Product Metrics
Daily active users
AI generations/day
Content approval rate
Business Metrics
MRR
Churn rate
CAC
LTV
17. Future Vision

Menjadi:

“AI Operating System untuk Marketing & Branding Bisnis Indonesia”

Bukan hanya AI content generator, tetapi:

AI strategist,
AI workflow manager,
AI brand memory system,
AI marketing ecosystem.
18. Recommended MVP Priority
WAJIB DULU
Brand Brain
Caption Generator
Content Calendar
AI Memory
Approval Workflow
BELAKANGAN
Analytics
Competitor AI
Auto posting AI
Trend prediction AI
19. Recommended Infrastructure
VPS Minimum MVP
Resource	Spec
CPU	4 vCPU
RAM	8 GB
Storage	80 GB NVMe
Production
Resource	Spec
CPU	8–16 vCPU
RAM	16–32 GB
Storage	200+ GB NVMe
20. Recommended Development Stack
Frontend
Next.js 15
TypeScript
Backend
NestJS
Prisma ORM
AI
OpenAI SDK
LangChain
LangGraph
DB
PostgreSQL
Qdrant
Queue
Redis
BullMQ
21. Suggested Product Positioning
Tagline

“AI Marketing Operating System for Modern Business”

Alternative Tagline
“Consistent Content, Powered by AI”
“AI That Understands Your Brand”
“Build Marketing Faster with AI”
“One AI Brain for Your Entire Marketing Team”