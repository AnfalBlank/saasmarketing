"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Loader2,
  Trash2,
  Calendar as CalendarIcon,
  CheckCircle2,
  AlertCircle,
  Bot,
  Play,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

type Campaign = Awaited<ReturnType<typeof api.aiCampaigns.list>>[number];

export default function CampaignsPage() {
  const [list, setList] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<Campaign | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [goal, setGoal] = useState("");
  const [audience, setAudience] = useState("");
  const [durationDays, setDurationDays] = useState("14");
  const [maxContent, setMaxContent] = useState("3");

  async function load() {
    setLoading(true);
    try {
      const items = await api.aiCampaigns.list();
      setList(items);
      // Refresh selected by id (use functional setter so we don't capture stale state)
      setSelected((prev) => {
        if (!prev) return prev;
        return items.find((c) => c.id === prev.id) ?? null;
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!goal.trim()) return;
    setBusy("run");
    setError(null);
    try {
      const res = await api.aiCampaigns.run({
        goal: goal.trim(),
        audience: audience.trim() || undefined,
        durationDays: Number(durationDays),
        maxContent: Number(maxContent),
      });
      setGoal("");
      setAudience("");
      // Re-fetch list and pick the new campaign
      const all = await api.aiCampaigns.list();
      setList(all);
      setSelected(all.find((c) => c.id === res.id) ?? all[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal run campaign");
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus campaign?")) return;
    setBusy("rm-" + id);
    try {
      await api.aiCampaigns.remove(id);
      if (selected?.id === id) setSelected(null);
      await load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Autonomous Campaigns"
        description="AI rancang strategi + generate batch konten otomatis untuk durasi tertentu."
      />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold">New Campaign</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            AI akan generate {maxContent} draft otomatis & schedule untuk{" "}
            {durationDays} hari.
          </p>

          <form onSubmit={runCampaign} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Goal kampanye</Label>
              <Textarea
                rows={3}
                placeholder="Contoh: meningkatkan awareness koleksi parfum Ramadhan dengan tone luxury."
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Audience (opsional)</Label>
              <Input
                placeholder="Wanita 25-40, urban professional"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Durasi</Label>
                <Select
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                >
                  <option value="7">7 hari</option>
                  <option value="14">14 hari</option>
                  <option value="21">21 hari</option>
                  <option value="30">30 hari</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Konten draft</Label>
                <Select
                  value={maxContent}
                  onChange={(e) => setMaxContent(e.target.value)}
                >
                  <option value="3">3 (cepat)</option>
                  <option value="5">5</option>
                  <option value="10">10</option>
                </Select>
              </div>
            </div>

            {error && (
              <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              disabled={busy === "run" || !goal.trim()}
            >
              {busy === "run" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {busy === "run" ? "Running…" : "Run Campaign"}
            </Button>

            <p className="text-[10px] text-muted-foreground">
              ⏱️ Membutuhkan ~{Number(maxContent) * 8 + 8} detik karena memanggil
              AI per item.
            </p>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-3">
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              History
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : list.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Belum ada campaign. Mulai dari panel kiri.
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {list.map((c) => (
                  <li key={c.id}>
                    <div
                      className={`flex w-full items-start justify-between gap-2 rounded-md text-sm transition-colors ${
                        selected?.id === c.id
                          ? "bg-primary/10 text-foreground"
                          : "text-muted-foreground hover:bg-card hover:text-foreground"
                      }`}
                    >
                      <button
                        onClick={() => setSelected(c)}
                        className="min-w-0 flex-1 px-3 py-2 text-left"
                      >
                        <div className="truncate font-medium">{c.goal}</div>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          <CalendarIcon className="h-3 w-3" />
                          {c.durationDays}d · {timeAgo(new Date(c.createdAt))}
                        </div>
                      </button>
                      <div className="flex items-center gap-1 pr-2 pt-2">
                        <Badge
                          variant={
                            c.status === "success"
                              ? "success"
                              : c.status === "failed"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {c.status}
                        </Badge>
                        <button
                          onClick={() => void remove(c.id)}
                          disabled={busy === "rm-" + c.id}
                          aria-label="Delete"
                          className="rounded p-1 text-muted-foreground hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {selected && <CampaignDetail c={selected} />}
        </div>
      </div>
    </div>
  );
}

function CampaignDetail({ c }: { c: Campaign }) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge
              variant={
                c.status === "success"
                  ? "success"
                  : c.status === "failed"
                    ? "danger"
                    : "warning"
              }
            >
              {c.status}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {c.durationDays} hari · {c.generatedContentIds.length} draft
              dibuat
            </span>
          </div>
          <h3 className="mt-2 text-base font-semibold">{c.goal}</h3>
          {c.audience && (
            <p className="text-xs text-muted-foreground">
              Audience: {c.audience}
            </p>
          )}
        </div>
      </div>

      {c.error && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{c.error}</span>
        </div>
      )}

      {c.pillars.length > 0 && (
        <div className="mt-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Content Pillars
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {c.pillars.map((p) => (
              <span
                key={p}
                className="rounded-md bg-primary/10 px-2 py-0.5 text-xs text-primary"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      )}

      {c.schedule.length > 0 && (
        <div className="mt-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Schedule ({c.schedule.length} ideas)
          </div>
          <ul className="mt-3 space-y-2">
            {c.schedule.map((it, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                  {it.day}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[10px] uppercase text-muted-foreground">
                    <span>{it.type}</span>
                    {it.status === "draft" && (
                      <Badge variant="outline">Draft created</Badge>
                    )}
                  </div>
                  <div className="mt-0.5 text-sm font-medium">{it.title}</div>
                  {it.hook && (
                    <div className="mt-1 line-clamp-2 text-xs italic text-muted-foreground">
                      Hook: {it.hook}
                    </div>
                  )}
                </div>
                {it.contentId && (
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-success" />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {c.durationMs ? (
        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Play className="h-3 w-3" />
          Selesai dalam {(c.durationMs / 1000).toFixed(1)}s
        </div>
      ) : null}
    </Card>
  );
}
