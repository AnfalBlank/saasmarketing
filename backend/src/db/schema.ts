import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  real,
} from "drizzle-orm/sqlite-core";

/* ─────────────────── Organizations ─────────────────── */
export const organizations = sqliteTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  plan: text("plan").notNull().default("starter"), // starter | pro | agency | enterprise
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Users ─────────────────── */
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("owner"), // owner | admin | editor | reviewer | viewer
  avatarUrl: text("avatar_url"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Brands (Brand Brain) ─────────────────── */
export const brands = sqliteTable("brands", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  industry: text("industry"),
  targetAudience: text("target_audience"),
  toneOfVoice: text("tone_of_voice"),
  ctaStyle: text("cta_style"),
  writingStyle: text("writing_style"),
  forbiddenWords: text("forbidden_words"), // JSON array
  preferredHashtags: text("preferred_hashtags"), // JSON array
  brandColors: text("brand_colors"), // JSON array of {name,hex}
  rules: text("rules"), // JSON array of strings
  logoUrl: text("logo_url"),
  logoDarkUrl: text("logo_dark_url"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Brand Knowledge ─────────────────── */
export const brandKnowledge = sqliteTable("brand_knowledge", {
  id: text("id").primaryKey(),
  brandId: text("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // pdf | docx | url | text
  name: text("name").notNull(),
  source: text("source"), // URL or file ref
  content: text("content"), // extracted text
  status: text("status").notNull().default("indexed"), // processing | indexed | failed
  sizeBytes: integer("size_bytes").default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Campaigns ─────────────────── */
export const campaigns = sqliteTable("campaigns", {
  id: text("id").primaryKey(),
  brandId: text("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  objective: text("objective"),
  startDate: integer("start_date", { mode: "timestamp_ms" }),
  endDate: integer("end_date", { mode: "timestamp_ms" }),
  status: text("status").notNull().default("active"), // draft | active | done
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Contents (generated/manual) ─────────────────── */
export const contents = sqliteTable("contents", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  brandId: text("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  campaignId: text("campaign_id"),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // caption | ideas | script | seo | landing | carousel
  platform: text("platform"), // instagram | tiktok | facebook | linkedin | threads | twitter | web
  title: text("title").notNull(),
  body: text("body").notNull(), // JSON or text
  hashtags: text("hashtags"), // JSON array
  status: text("status").notNull().default("draft"), // draft | review | revision | approved | published
  scheduledAt: integer("scheduled_at", { mode: "timestamp_ms" }),
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── AI Generations (audit log) ─────────────────── */
export const aiGenerations = sqliteTable("ai_generations", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  brandId: text("brand_id").references(() => brands.id, {
    onDelete: "set null",
  }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  contentId: text("content_id"),
  tool: text("tool").notNull(), // caption | ideas | script | seo | landing | carousel
  model: text("model").notNull(),
  prompt: text("prompt"),
  response: text("response"),
  promptTokens: integer("prompt_tokens").default(0),
  completionTokens: integer("completion_tokens").default(0),
  totalTokens: integer("total_tokens").default(0),
  costUsd: real("cost_usd").default(0),
  status: text("status").notNull().default("success"), // success | failed
  error: text("error"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Memories (consistency engine) ─────────────────── */
export const memories = sqliteTable("memories", {
  id: text("id").primaryKey(),
  brandId: text("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // hook | cta | caption | campaign
  content: text("content").notNull(),
  metadata: text("metadata"), // JSON
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Competitors ─────────────────── */
export const competitors = sqliteTable("competitors", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  handle: text("handle").notNull(),
  url: text("url"),
  followers: integer("followers").default(0),
  growthPct: real("growth_pct").default(0),
  analysis: text("analysis"), // JSON of insights
  lastAnalyzedAt: integer("last_analyzed_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Workflows (saved templates) ─────────────────── */
export const workflows = sqliteTable("workflows", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  steps: text("steps").notNull(), // JSON array of step configs
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Workflow Runs ─────────────────── */
export const workflowRuns = sqliteTable("workflow_runs", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  workflowId: text("workflow_id"),
  workflowName: text("workflow_name").notNull(),
  triggeredBy: text("triggered_by").notNull(),
  status: text("status").notNull().default("running"), // running | success | failed
  durationMs: integer("duration_ms").default(0),
  steps: text("steps"), // JSON of executed step results
  error: text("error"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Image Generations ─────────────────── */
export const imageGenerations = sqliteTable("image_generations", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  brandId: text("brand_id").references(() => brands.id, {
    onDelete: "set null",
  }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  brief: text("brief"),
  aspect: text("aspect").notNull().default("1:1"),
  style: text("style"),
  imageUrl: text("image_url"), // when integrated with real provider
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Audit Log ─────────────────── */
export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  userId: text("user_id"),
  action: text("action").notNull(), // login | logout | brand.update | content.publish | ...
  resource: text("resource"), // e.g. brand:brd_xxx
  metadata: text("metadata"), // JSON
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Org Settings (BYOK) ─────────────────── */
export const orgSettings = sqliteTable("org_settings", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organizations.id, { onDelete: "cascade" }),
  aiProvider: text("ai_provider"), // openai | gemini | zai | groq | openrouter | null
  aiApiKeyEncrypted: text("ai_api_key_encrypted"), // base64-encrypted
  aiBaseUrl: text("ai_base_url"),
  aiModel: text("ai_model"),
  notifyEmail: integer("notify_email", { mode: "boolean" }).default(true),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Content Comments ─────────────────── */
export const contentComments = sqliteTable("content_comments", {
  id: text("id").primaryKey(),
  contentId: text("content_id")
    .notNull()
    .references(() => contents.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Content Activity (status timeline) ─────────────────── */
export const contentActivity = sqliteTable("content_activity", {
  id: text("id").primaryKey(),
  contentId: text("content_id")
    .notNull()
    .references(() => contents.id, { onDelete: "cascade" }),
  userId: text("user_id"),
  type: text("type").notNull(), // created | status_changed | edited | scheduled | published | comment
  fromValue: text("from_value"),
  toValue: text("to_value"),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Social Accounts (OAuth tokens) ─────────────────── */
export const socialAccounts = sqliteTable("social_accounts", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(), // instagram | facebook | tiktok | linkedin | twitter | mock
  accountId: text("account_id").notNull(), // platform-side user id
  handle: text("handle"), // display handle
  accessTokenEnc: text("access_token_enc"),
  refreshTokenEnc: text("refresh_token_enc"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
  scopes: text("scopes"), // JSON array
  status: text("status").notNull().default("connected"), // connected | revoked | error
  lastError: text("last_error"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── Publish Jobs (auto-post worker queue) ─────────────────── */
export const publishJobs = sqliteTable("publish_jobs", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  contentId: text("content_id")
    .notNull()
    .references(() => contents.id, { onDelete: "cascade" }),
  socialAccountId: text("social_account_id"),
  platform: text("platform").notNull(),
  scheduledAt: integer("scheduled_at", { mode: "timestamp_ms" }).notNull(),
  status: text("status").notNull().default("pending"), // pending | running | success | failed | cancelled
  attempts: integer("attempts").notNull().default(0),
  externalId: text("external_id"), // post ID after successful publish
  externalUrl: text("external_url"),
  lastError: text("last_error"),
  metadata: text("metadata"), // JSON
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ─────────────────── AI Campaigns (autonomous) ─────────────────── */
export const aiCampaigns = sqliteTable("ai_campaigns", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  brandId: text("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  triggeredBy: text("triggered_by").notNull(),
  goal: text("goal").notNull(),
  audience: text("audience"),
  durationDays: integer("duration_days").notNull().default(14),
  startDate: integer("start_date", { mode: "timestamp_ms" }),
  status: text("status").notNull().default("running"), // running | success | failed
  pillars: text("pillars"), // JSON array
  schedule: text("schedule"), // JSON array of {day, type, title, status}
  generatedContentIds: text("generated_content_ids"), // JSON array
  error: text("error"),
  durationMs: integer("duration_ms").default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Brand = typeof brands.$inferSelect;
export type NewBrand = typeof brands.$inferInsert;
export type Content = typeof contents.$inferSelect;
export type NewContent = typeof contents.$inferInsert;
export type AiGeneration = typeof aiGenerations.$inferSelect;
export type NewAiGeneration = typeof aiGenerations.$inferInsert;
export type Campaign = typeof campaigns.$inferSelect;
export type BrandKnowledge = typeof brandKnowledge.$inferSelect;
export type Competitor = typeof competitors.$inferSelect;
export type Workflow = typeof workflows.$inferSelect;
export type WorkflowRun = typeof workflowRuns.$inferSelect;
export type ImageGeneration = typeof imageGenerations.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type OrgSettings = typeof orgSettings.$inferSelect;
export type ContentComment = typeof contentComments.$inferSelect;
export type ContentActivity = typeof contentActivity.$inferSelect;
export type SocialAccount = typeof socialAccounts.$inferSelect;
export type PublishJob = typeof publishJobs.$inferSelect;
export type AiCampaign = typeof aiCampaigns.$inferSelect;
