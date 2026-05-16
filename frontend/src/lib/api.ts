/**
 * Lightweight typed API client for Manggala AI backend.
 * Reads JWT from localStorage and attaches it as Bearer.
 */

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

const TOKEN_KEY = "manggala.token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  auth?: boolean;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const url = new URL(API_URL + path);
  if (opts.query) {
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (opts.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url.toString(), {
    method: opts.method ?? "GET",
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const errorPayload =
      data && typeof data === "object" && "message" in data
        ? (data as { message: unknown }).message
        : null;
    const message = Array.isArray(errorPayload)
      ? errorPayload.join(", ")
      : errorPayload
        ? String(errorPayload)
        : `Request failed with ${res.status}`;
    throw new ApiError(message, res.status, data);
  }
  return data as T;
}

/* ─────────────────── Types ─────────────────── */
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  organizationId: string;
  avatarUrl?: string | null;
}
export interface Organization {
  id: string;
  name: string;
  plan: string;
}
export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  organization: Organization;
}
export interface MeResponse {
  user: AuthUser;
  organization: Organization | null;
}

export interface Brand {
  id: string;
  name: string;
  description?: string | null;
  industry?: string | null;
  targetAudience?: string | null;
  toneOfVoice?: string | null;
  ctaStyle?: string | null;
  writingStyle?: string | null;
  forbiddenWords: string[];
  preferredHashtags: string[];
  brandColors: { name: string; hex: string }[];
  rules: string[];
  logoUrl?: string | null;
  logoDarkUrl?: string | null;
  organizationId: string;
  createdAt: number | string;
  updatedAt: number | string;
}

export type Tool =
  | "caption"
  | "ideas"
  | "script"
  | "seo"
  | "landing"
  | "carousel";

export interface GenerateInput {
  tool: Tool;
  topic: string;
  brandId?: string;
  platform?: string;
  goal?: string;
  tone?: string;
  cta?: string;
  brief?: string;
  audience?: string;
  duration?: string;
  count?: string;
  format?: string;
}

export interface GenerationResponse {
  id: string;
  tool: Tool;
  brandId: string;
  model: string;
  durationMs: number;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  data: unknown;
}

export interface UsageResponse {
  totalGenerations: number;
  totalTokens: number;
  monthlyQuota: number;
}

export interface Content {
  id: string;
  type: string;
  platform?: string | null;
  title: string;
  body: string;
  hashtags: string[];
  status: "draft" | "review" | "revision" | "approved" | "published";
  brandId: string;
  authorId: string;
  scheduledAt?: number | null;
  publishedAt?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface ContentStats {
  total: number;
  published: number;
  approved: number;
  thisMonth: number;
}

export interface Campaign {
  id: string;
  brandId: string;
  name: string;
  objective?: string | null;
  startDate?: number | null;
  endDate?: number | null;
  status: "draft" | "active" | "done";
  createdAt: number;
}

export interface KnowledgeDoc {
  id: string;
  brandId: string;
  type: "pdf" | "docx" | "url" | "text";
  name: string;
  source?: string | null;
  status: string;
  sizeBytes: number;
  createdAt: number;
}

export interface Competitor {
  id: string;
  handle: string;
  url?: string | null;
  followers: number;
  growthPct: number;
  analysis: {
    tone?: { label: string; value: number }[];
    cta?: { label: string; value: number }[];
    keywords?: string[];
    contentMix?: { label: string; value: number }[];
    suggestion?: string;
    angles?: string[];
    source?: "ai" | "heuristic";
    scraped?: {
      ok: boolean;
      url: string;
      title?: string | null;
      error?: string | null;
    };
  } | null;
  lastAnalyzedAt?: number | null;
  createdAt: number;
}

export interface WorkflowStep {
  type: "strategist" | "copywriter" | "seo" | "reviewer" | "publish";
  config?: Record<string, unknown>;
}

export interface Workflow {
  id: string;
  name: string;
  description?: string | null;
  steps: WorkflowStep[];
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WorkflowStepResult {
  type: string;
  status: "success" | "failed";
  durationMs: number;
  generationId?: string;
  output?: unknown;
  summary?: string;
  error?: string;
}

export interface WorkflowRun {
  id: string;
  workflowId?: string;
  workflowName: string;
  triggeredBy?: string;
  status: "running" | "success" | "failed";
  durationMs: number;
  steps: WorkflowStepResult[];
  error?: string | null;
  createdAt: number;
}

export interface ImageGen {
  id: string;
  prompt: string;
  brief?: string | null;
  aspect: string;
  style?: string | null;
  imageUrl?: string | null;
  brandId?: string | null;
  createdAt: number;
}

export interface TeamMember {
  id: string;
  email: string;
  fullName: string;
  role: string;
  avatarUrl?: string | null;
  createdAt: number;
}

export interface AnalyticsOverview {
  totalGenerations: number;
  totalTokens: number;
  generationsLast30: number;
  generationsDeltaPct: number;
  totalContent: number;
  contentLast30: number;
  byTool: { tool: string; count: number }[];
  byPlatform: { platform: string; count: number }[];
}

export interface BrandHealth {
  score: number;
  breakdown: {
    toneConsistency: number;
    ctaVariety: number;
    hookDiversity: number;
  };
  sampleSize: number;
  brandId?: string;
  brandName?: string;
}

export interface OrgSettings {
  aiProvider: string | null;
  aiBaseUrl: string | null;
  aiModel: string | null;
  aiKeyMasked: string | null;
  hasCustomKey: boolean;
  notifyEmail: boolean;
}

export interface AuditEntry {
  id: string;
  userId: string | null;
  action: string;
  resource: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: number;
}

/* ─────────────────── API surfaces ─────────────────── */
export const api = {
  health: () => request<{ ok: boolean }>("/health", { auth: false }),

  // Auth
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    organizationName: string;
  }) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: input,
      auth: false,
    }),
  login: (input: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: input,
      auth: false,
    }),
  me: () => request<MeResponse>("/auth/me"),

  // Brands
  brands: {
    list: () => request<Brand[]>("/brands"),
    findOne: (id: string) => request<Brand>(`/brands/${id}`),
    create: (input: Partial<Brand>) =>
      request<Brand>("/brands", { method: "POST", body: input }),
    update: (id: string, input: Partial<Brand>) =>
      request<Brand>(`/brands/${id}`, { method: "PATCH", body: input }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/brands/${id}`, { method: "DELETE" }),
  },

  // AI
  ai: {
    generate: (input: GenerateInput) =>
      request<GenerationResponse>("/ai/generate", {
        method: "POST",
        body: input,
      }),
    history: (limit?: number) =>
      request<
        Array<{
          id: string;
          tool: Tool;
          model: string;
          status: string;
          totalTokens: number;
          createdAt: number | string;
        }>
      >("/ai/history", { query: { limit } }),
    usage: () => request<UsageResponse>("/ai/usage"),
  },

  // Contents
  contents: {
    list: (status?: string) =>
      request<Content[]>("/contents", { query: { status } }),
    stats: () => request<ContentStats>("/contents/stats"),
    upcoming: (limit = 5) =>
      request<Content[]>("/contents/upcoming", { query: { limit } }),
    findOne: (id: string) => request<Content>(`/contents/${id}`),
    create: (input: Partial<Content>) =>
      request<Content>("/contents", { method: "POST", body: input }),
    update: (id: string, input: Partial<Content>) =>
      request<Content>(`/contents/${id}`, { method: "PATCH", body: input }),
    transition: (id: string, status: Content["status"], note?: string) =>
      request<Content>(`/contents/${id}/status`, {
        method: "PATCH",
        body: { status, note },
      }),
    reschedule: (id: string, scheduledAt: number | null) =>
      request<Content>(`/contents/${id}/schedule`, {
        method: "PATCH",
        body: { scheduledAt },
      }),
    bulk: (
      ids: string[],
      action: "transition" | "delete",
      status?: Content["status"],
    ) =>
      request<{ ok: boolean; count: number }>(`/contents/bulk`, {
        method: "POST",
        body: { ids, action, status },
      }),
    listComments: (id: string) =>
      request<
        Array<{
          id: string;
          body: string;
          authorId: string;
          authorName: string | null;
          authorEmail: string | null;
          createdAt: number;
        }>
      >(`/contents/${id}/comments`),
    addComment: (id: string, body: string) =>
      request<{
        id: string;
        body: string;
        authorId: string;
        authorName: string | null;
        authorEmail: string | null;
        createdAt: number;
      }>(`/contents/${id}/comments`, {
        method: "POST",
        body: { body },
      }),
    deleteComment: (id: string, commentId: string) =>
      request<{ ok: boolean }>(`/contents/${id}/comments/${commentId}`, {
        method: "DELETE",
      }),
    activity: (id: string) =>
      request<
        Array<{
          id: string;
          type: string;
          fromValue: string | null;
          toValue: string | null;
          note: string | null;
          userId: string | null;
          userName: string | null;
          createdAt: number;
        }>
      >(`/contents/${id}/activity`),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/contents/${id}`, { method: "DELETE" }),
  },

  // Campaigns
  campaigns: {
    list: () => request<Campaign[]>("/campaigns"),
    create: (input: Partial<Campaign> & { name: string }) =>
      request<Campaign>("/campaigns", { method: "POST", body: input }),
    update: (id: string, input: Partial<Campaign>) =>
      request<Campaign>(`/campaigns/${id}`, { method: "PATCH", body: input }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/campaigns/${id}`, { method: "DELETE" }),
  },

  // Knowledge base
  knowledge: {
    list: (brandId?: string) =>
      request<KnowledgeDoc[]>("/knowledge", { query: { brandId } }),
    create: (input: {
      type: KnowledgeDoc["type"];
      name: string;
      source?: string;
      content?: string;
      sizeBytes?: number;
      brandId?: string;
    }) => request<KnowledgeDoc>("/knowledge", { method: "POST", body: input }),
    addUrl: (input: { url: string; brandId?: string }) =>
      request<KnowledgeDoc>("/knowledge/url", { method: "POST", body: input }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/knowledge/${id}`, { method: "DELETE" }),
  },

  // Competitors
  competitors: {
    list: () => request<Competitor[]>("/competitors"),
    add: (input: {
      handle: string;
      url?: string;
      followers?: number;
      growthPct?: number;
    }) =>
      request<Competitor>("/competitors", { method: "POST", body: input }),
    update: (id: string, input: Partial<Competitor>) =>
      request<Competitor>(`/competitors/${id}`, {
        method: "PATCH",
        body: input,
      }),
    analyze: (id: string) =>
      request<Competitor>(`/competitors/${id}/analyze`, { method: "POST" }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/competitors/${id}`, { method: "DELETE" }),
  },

  // Workflows
  workflows: {
    list: () => request<Workflow[]>("/workflows"),
    runs: (limit = 10) =>
      request<WorkflowRun[]>("/workflows/runs", { query: { limit } }),
    create: (input: {
      name: string;
      description?: string;
      steps: WorkflowStep[];
    }) => request<Workflow>("/workflows", { method: "POST", body: input }),
    update: (id: string, input: Partial<Workflow>) =>
      request<Workflow>(`/workflows/${id}`, { method: "PATCH", body: input }),
    run: (id: string, input: { topic?: string; platform?: string; goal?: string }) =>
      request<WorkflowRun>(`/workflows/${id}/run`, {
        method: "POST",
        body: input,
      }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/workflows/${id}`, { method: "DELETE" }),
  },

  // Images
  images: {
    list: (limit = 30) =>
      request<ImageGen[]>("/images", { query: { limit } }),
    generate: (input: {
      prompt: string;
      brief?: string;
      aspect?: string;
      style?: string;
      brandId?: string;
    }) =>
      request<ImageGen>("/images/generate", { method: "POST", body: input }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/images/${id}`, { method: "DELETE" }),
  },

  // Team
  team: {
    list: () => request<TeamMember[]>("/team"),
    invite: (input: {
      email: string;
      fullName: string;
      role: string;
      password: string;
    }) =>
      request<TeamMember>("/team/invite", { method: "POST", body: input }),
    update: (id: string, input: { fullName?: string; role?: string }) =>
      request<TeamMember>(`/team/${id}`, { method: "PATCH", body: input }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/team/${id}`, { method: "DELETE" }),
  },

  // Analytics
  analytics: {
    overview: () => request<AnalyticsOverview>("/analytics/overview"),
    trend: () =>
      request<Array<{ day: string; count: number }>>("/analytics/trend"),
    advanced: () =>
      request<{
        toolEfficiency: Array<{
          tool: string;
          avgTokens: number;
          totalTokens: number;
          runs: number;
        }>;
        statusFunnel: Array<{ status: string; count: number }>;
        modelBreakdown: Array<{
          model: string;
          count: number;
          tokens: number;
        }>;
        topHooks: Array<{ text: string; createdAt: number }>;
        weekly: {
          thisWeek: { generations: number; tokens: number; content: number };
          lastWeek: { generations: number; tokens: number; content: number };
        };
        velocity: { sampleSize: number; avgMinutes: number };
        costEstimateUsd: number;
        windowDays: number;
        since: string;
      }>("/analytics/advanced"),
  },

  // Brand health & memory
  brandHealth: () => request<BrandHealth>("/brand-health"),
  brandMemory: (brandId: string) =>
    request<
      Array<{
        id: string;
        kind: string;
        content: string;
        createdAt: number;
      }>
    >(`/brands/${brandId}/memory`),

  // Settings (BYOK)
  settings: {
    get: () => request<OrgSettings>("/settings"),
    update: (input: {
      aiProvider?: string | null;
      aiBaseUrl?: string | null;
      aiModel?: string | null;
      aiApiKey?: string | null;
      notifyEmail?: boolean;
    }) =>
      request<OrgSettings>("/settings", { method: "PATCH", body: input }),
  },

  // Audit log
  audit: {
    list: (limit = 100) =>
      request<AuditEntry[]>("/audit", { query: { limit } }),
  },

  // Google OAuth
  google: {
    status: () => request<{ enabled: boolean }>("/auth/google/status", { auth: false }),
  },

  // Brand logo upload
  brandLogo: (id: string, dataUrl: string, variant: "light" | "dark" = "light") =>
    request<Brand>(`/brands/${id}/logo`, {
      method: "POST",
      body: { dataUrl, variant },
    }),

  // Auth
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),

  // Phase 4 — Social accounts (OAuth + mock)
  socialAccounts: {
    list: () =>
      request<
        Array<{
          id: string;
          platform: string;
          accountId: string;
          handle: string | null;
          status: string;
          lastError: string | null;
          expiresAt: number | null;
          accessTokenMasked: string | null;
          scopes: string[];
          createdAt: number;
        }>
      >("/social-accounts"),
    connectMock: (handle: string, platform = "mock") =>
      request<{
        id: string;
        platform: string;
        handle: string | null;
        status: string;
      }>("/social-accounts/connect-mock", {
        method: "POST",
        body: { handle, platform },
      }),
    connectReal: (input: {
      platform: "instagram" | "facebook" | "tiktok" | "linkedin" | "twitter";
      accountId: string;
      handle: string;
      accessToken: string;
      refreshToken?: string;
      expiresAt?: number;
      scopes?: string[];
    }) =>
      request<{ id: string }>("/social-accounts/connect", {
        method: "POST",
        body: input,
      }),
    disconnect: (id: string) =>
      request<{ ok: boolean }>(`/social-accounts/${id}`, {
        method: "DELETE",
      }),
  },

  // Phase 4 — Publish jobs (auto-post worker queue)
  publishJobs: {
    list: (status?: string, limit = 100) =>
      request<
        Array<{
          id: string;
          contentId: string;
          socialAccountId: string | null;
          platform: string;
          scheduledAt: number;
          status: "pending" | "running" | "success" | "failed" | "cancelled";
          attempts: number;
          externalId: string | null;
          externalUrl: string | null;
          lastError: string | null;
          createdAt: number;
          updatedAt: number;
        }>
      >("/publish-jobs", { query: { status, limit } }),
    schedule: (input: {
      contentId: string;
      socialAccountId: string;
      scheduledAt: number;
    }) =>
      request<{ id: string }>("/publish-jobs", {
        method: "POST",
        body: input,
      }),
    bulk: (input: {
      socialAccountId: string;
      cadenceMinutes?: number;
      startAtMs?: number;
    }) =>
      request<{ scheduled: number; ids: string[] }>("/publish-jobs/bulk", {
        method: "POST",
        body: input,
      }),
    cancel: (id: string) =>
      request<{ id: string; status: string }>(
        `/publish-jobs/${id}/cancel`,
        { method: "POST" },
      ),
    retry: (id: string) =>
      request<{ id: string; status: string }>(
        `/publish-jobs/${id}/retry`,
        { method: "POST" },
      ),
    runNow: (id: string) =>
      request<{ id: string; status: string }>(
        `/publish-jobs/${id}/run`,
        { method: "POST" },
      ),
  },

  // Phase 4 — Autonomous AI campaigns
  aiCampaigns: {
    list: () =>
      request<
        Array<{
          id: string;
          goal: string;
          audience: string | null;
          durationDays: number;
          startDate: number | null;
          status: "running" | "success" | "failed";
          pillars: string[];
          schedule: Array<{
            day: number;
            type: string;
            title: string;
            hook?: string;
            contentId?: string;
            status?: "draft" | "approved";
          }>;
          generatedContentIds: string[];
          error: string | null;
          durationMs: number | null;
          createdAt: number;
        }>
      >("/ai-campaigns"),
    run: (input: {
      goal: string;
      audience?: string;
      durationDays?: number;
      maxContent?: number;
      startDate?: number;
    }) => request<{ id: string }>("/ai-campaigns", { method: "POST", body: input }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/ai-campaigns/${id}`, { method: "DELETE" }),
  },

  // Phase 4 — Trend prediction
  trends: {
    predict: (input: {
      niche?: string;
      brandId?: string;
      horizon?: "1w" | "1m" | "3m";
    }) =>
      request<{
        niche: string;
        horizon: "1w" | "1m" | "3m";
        generatedAt: number;
        source: "ai" | "heuristic";
        predictions: Array<{
          label: string;
          category: "topic" | "format" | "keyword" | "hashtag";
          rising: number;
          why: string;
          exampleAngles: string[];
        }>;
        recommendedActions: string[];
      }>("/trends/predict", { method: "POST", body: input }),
  },
};
