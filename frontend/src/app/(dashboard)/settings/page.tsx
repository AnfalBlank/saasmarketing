"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Key,
  Building2,
  Bell,
  Cpu,
  Shield,
  Loader2,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { api, AuditEntry, OrgSettings, UsageResponse } from "@/lib/api";
import { timeAgo } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

const PROVIDER_PRESETS: Record<
  string,
  { baseUrl: string; defaultModel: string; label: string }
> = {
  openai: { baseUrl: "", defaultModel: "gpt-4o-mini", label: "OpenAI" },
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
    defaultModel: "gemini-2.5-flash",
    label: "Google Gemini",
  },
  zai: {
    baseUrl: "https://api.z.ai/api/paas/v4",
    defaultModel: "glm-5.1",
    label: "Z.ai (GLM)",
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    label: "Groq",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "google/gemma-3-27b-it:free",
    label: "OpenRouter",
  },
};

export default function SettingsPage() {
  const org = useAuthStore((s) => s.organization);
  const [settings, setSettings] = useState<OrgSettings | null>(null);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [showKey, setShowKey] = useState(false);

  const [provider, setProvider] = useState("openai");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [s, u, a] = await Promise.all([
        api.settings.get(),
        api.ai.usage().catch(() => null),
        api.audit.list(20).catch(() => []),
      ]);
      setSettings(s);
      setUsage(u);
      setAudit(a);
      setProvider(s.aiProvider ?? "openai");
      setModel(s.aiModel ?? "");
      setBaseUrl(s.aiBaseUrl ?? "");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function applyPreset(p: string) {
    setProvider(p);
    const preset = PROVIDER_PRESETS[p];
    if (preset) {
      setBaseUrl(preset.baseUrl);
      if (!model) setModel(preset.defaultModel);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const payload: Parameters<typeof api.settings.update>[0] = {
        aiProvider: provider || null,
        aiBaseUrl: baseUrl || null,
        aiModel: model || null,
      };
      if (apiKey.trim()) payload.aiApiKey = apiKey.trim();
      const updated = await api.settings.update(payload);
      setSettings(updated);
      setApiKey("");
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 1800);
    } finally {
      setSaving(false);
    }
  }

  async function clearKey() {
    if (!confirm("Hapus API key custom dan kembali pakai env default?")) return;
    setSaving(true);
    try {
      const updated = await api.settings.update({ aiApiKey: null });
      setSettings(updated);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Workspace, billing, AI provider, dan audit log."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <SectionHeader icon={<Building2 className="h-4 w-4" />} title="Organization" />
          <div className="mt-4 grid gap-4">
            <div className="space-y-2">
              <Label>Organization name</Label>
              <Input value={org?.name ?? ""} readOnly />
            </div>
            <div className="space-y-2">
              <Label>Plan</Label>
              <Input value={org?.plan ?? "starter"} readOnly className="capitalize" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <SectionHeader icon={<CreditCard className="h-4 w-4" />} title="Billing" />
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold capitalize">
                    {org?.plan ?? "Starter"} Plan
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Quota: {usage?.monthlyQuota ?? 2000} generation/bulan
                  </div>
                </div>
                <Badge variant="default">Active</Badge>
              </div>
            </div>

            <div>
              <Label>Usage bulan ini</Label>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
                  style={{
                    width: `${Math.min(100, ((usage?.totalGenerations ?? 0) / (usage?.monthlyQuota ?? 1)) * 100)}%`,
                  }}
                />
              </div>
              <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                <span>
                  {usage?.totalGenerations ?? 0} / {usage?.monthlyQuota ?? 2000}
                </span>
                <span>{usage?.totalTokens ?? 0} tokens</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <SectionHeader icon={<Cpu className="h-4 w-4" />} title="AI Provider (BYOK)" />
            {settings?.hasCustomKey && (
              <Badge variant="success">Custom key active</Badge>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Bawa API key Anda sendiri. Kalau di-set, request AI akan pakai key
            ini menggantikan default server. Disimpan terenkripsi.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Provider</Label>
              <Select
                value={provider}
                onChange={(e) => applyPreset(e.target.value)}
              >
                {Object.entries(PROVIDER_PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Model</Label>
              <Input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={PROVIDER_PRESETS[provider]?.defaultModel}
              />
            </div>
            <div className="md:col-span-2 space-y-2">
              <Label>Base URL (opsional, override)</Label>
              <Input
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={PROVIDER_PRESETS[provider]?.baseUrl || "(default)"}
              />
            </div>
            <div className="md:col-span-2 space-y-2">
              <Label>API Key</Label>
              {settings?.hasCustomKey && !apiKey && (
                <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-card/40 px-3 py-2 text-xs">
                  <span className="font-mono text-muted-foreground">
                    {settings.aiKeyMasked}
                  </span>
                  <span className="text-success">Saved</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearKey}
                    className="ml-auto"
                  >
                    Clear
                  </Button>
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    settings?.hasCustomKey
                      ? "Ketik untuk replace key"
                      : "Paste API key Anda"
                  }
                  className="font-mono"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowKey((v) => !v)}
                  type="button"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Disimpan terenkripsi (AES-256-GCM). Hanya digunakan untuk
                request AI Anda. Bisa di-clear kapan saja.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2">
            <Button onClick={save} disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : savedAt ? (
                <Check className="h-4 w-4" />
              ) : null}
              {saving ? "Saving…" : savedAt ? "Saved" : "Save settings"}
            </Button>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <SectionHeader icon={<Shield className="h-4 w-4" />} title="Audit Log" />
          <p className="mt-2 text-xs text-muted-foreground">
            Aktivitas terbaru di workspace Anda (max 20 entry).
          </p>
          {audit.length === 0 ? (
            <p className="mt-6 py-4 text-center text-xs text-muted-foreground">
              Belum ada aktivitas.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-border/60">
              {audit.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="rounded bg-card px-2 py-0.5 font-mono text-[10px]">
                      {a.action}
                    </span>
                    {a.resource && (
                      <span className="ml-2 text-muted-foreground">
                        {a.resource}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-muted-foreground">
                    {a.ipAddress ?? "—"}
                  </span>
                  <span className="w-24 shrink-0 text-right text-muted-foreground">
                    {timeAgo(new Date(a.createdAt))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <SectionHeader icon={<Bell className="h-4 w-4" />} title="Notifications" />
          <div className="mt-4 space-y-2 text-sm">
            <Row label="Email approvals" value={settings?.notifyEmail ? "On" : "Off"} />
            <Row label="Weekly digest" value="On" />
          </div>
        </Card>
      </div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-primary">{icon}</span>
      <h3 className="text-base font-semibold">{title}</h3>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
