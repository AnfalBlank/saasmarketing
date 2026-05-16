"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Plus,
  Trash2,
  Play,
  RefreshCw,
  ExternalLink,
  Clock,
  Send,
  X,
  AlertCircle,
  CheckCircle2,
  Zap,
  Info,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

type Account = Awaited<ReturnType<typeof api.socialAccounts.list>>[number];
type Job = Awaited<ReturnType<typeof api.publishJobs.list>>[number];

const PLATFORMS = ["mock", "instagram", "facebook", "tiktok", "linkedin"] as const;

const STATUS_META: Record<
  Job["status"],
  { label: string; variant: "outline" | "warning" | "success" | "danger" | "default" }
> = {
  pending: { label: "Pending", variant: "warning" },
  running: { label: "Running", variant: "default" },
  success: { label: "Posted", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "outline" },
};

export default function AutoPostingPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [contentTitles, setContentTitles] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Job["status"] | "all">("all");

  const [newHandle, setNewHandle] = useState("");
  const [newPlatform, setNewPlatform] = useState<string>("mock");

  async function load() {
    setLoading(true);
    try {
      const [a, j, allContent] = await Promise.all([
        api.socialAccounts.list(),
        api.publishJobs.list(),
        api.contents.list().catch(() => []),
      ]);
      setAccounts(a);
      setJobs(j);
      // Build a quick lookup of contentId → title for the table
      const map: Record<string, string> = {};
      for (const c of allContent) map[c.id] = c.title;
      setContentTitles(map);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // Auto-refresh jobs every 10s so worker progress shows up live
    const interval = setInterval(() => {
      void api.publishJobs.list().then(setJobs).catch(() => null);
    }, 10_000);
    return () => clearInterval(interval);
  }, []);

  async function connect() {
    if (!newHandle.trim()) return;
    setError(null);
    setBusy("connect");
    try {
      await api.socialAccounts.connectMock(newHandle.trim(), newPlatform);
      setNewHandle("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connect failed");
    } finally {
      setBusy(null);
    }
  }

  async function disconnect(id: string) {
    if (!confirm("Disconnect akun ini? Job pending akan tetap jalan dengan token yang ada saat dibuat.")) return;
    setBusy("dc-" + id);
    try {
      await api.socialAccounts.disconnect(id);
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function bulkSchedule(socialAccountId: string) {
    if (!confirm("Schedule semua content 'approved' ke akun ini, satu per jam mulai sekarang?")) return;
    setBusy("bulk");
    try {
      const res = await api.publishJobs.bulk({
        socialAccountId,
        cadenceMinutes: 60,
        startAtMs: Date.now() + 60_000,
      });
      alert(`${res.scheduled} job ter-schedule.`);
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function jobAction(
    id: string,
    fn: () => Promise<{ id: string; status: string }>,
  ) {
    setBusy("job-" + id);
    try {
      await fn();
      await load();
    } finally {
      setBusy(null);
    }
  }

  const filtered =
    filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auto Posting"
        description="Connect social account → schedule → worker auto-publish."
      />

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="text-base font-semibold">Connected Accounts</h3>
            <p className="text-xs text-muted-foreground">
              Akun yang dipakai worker untuk posting. Mode <em>mock</em> untuk
              testing tanpa OAuth real.
            </p>

            {loading ? (
              <div className="mt-6 flex items-center justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : accounts.length === 0 ? (
              <p className="mt-6 py-4 text-center text-xs text-muted-foreground">
                Belum ada akun. Connect dulu di bawah.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {accounts.map((a) => {
                  const tokenIsMock = a.accessTokenMasked?.startsWith("mock");
                  return (
                  <li
                    key={a.id}
                    className="rounded-lg border border-border/60 bg-background/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              a.status === "connected" ? "success" : "danger"
                            }
                            className="capitalize"
                          >
                            {a.platform}
                          </Badge>
                          {tokenIsMock && (
                            <Badge variant="outline" className="text-[10px]">
                              mock
                            </Badge>
                          )}
                          <span className="truncate text-sm font-medium">
                            {a.handle}
                          </span>
                        </div>
                        {a.accessTokenMasked && (
                          <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                            {a.accessTokenMasked}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => bulkSchedule(a.id)}
                          disabled={busy === "bulk"}
                          title="Schedule all approved content to this account"
                        >
                          <Zap className="h-3 w-3" />
                          Bulk
                        </Button>
                        <button
                          onClick={() => disconnect(a.id)}
                          disabled={busy === "dc-" + a.id}
                          className="rounded p-1 text-muted-foreground hover:bg-danger/10 hover:text-danger"
                          aria-label="Disconnect"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
                })}
              </ul>
            )}

            <div className="mt-6 border-t border-border/40 pt-4">
              <Label>Connect mock account (testing)</Label>
              <p className="text-[10px] text-muted-foreground">
                Mock account simulasi posting tanpa OAuth real. Untuk Instagram/TikTok asli, lihat panel di bawah.
              </p>
              <div className="mt-2 grid grid-cols-[1fr_120px] gap-2">
                <Input
                  placeholder="@brand.handle"
                  value={newHandle}
                  onChange={(e) => setNewHandle(e.target.value)}
                />
                <Select
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value)}
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p} className="capitalize">
                      {p === "mock" ? "mock (test)" : `${p} (mock)`}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                className="mt-3 w-full"
                variant="secondary"
                onClick={connect}
                disabled={busy === "connect" || !newHandle.trim()}
              >
                {busy === "connect" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Connect mock account
              </Button>
              {error && (
                <div className="mt-2 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                  {error}
                </div>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-start gap-2 text-xs">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
              <div className="text-muted-foreground">
                Worker scan job pending tiap 15 detik. Job akan di-publish saat
                <code className="mx-1 rounded bg-card px-1 py-0.5 font-mono text-[10px]">
                  scheduledAt &le; now
                </code>
                . Auto-retry sampai 3x kalau provider error.
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-start gap-2 text-xs">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <div className="text-muted-foreground">
                <strong className="text-foreground">Production OAuth:</strong>{" "}
                Connect dengan Instagram/TikTok/Facebook real butuh setup app di
                masing-masing platform developer console. Lihat{" "}
                <code className="rounded bg-card px-1 font-mono text-[10px]">
                  POST /api/social-accounts/connect
                </code>{" "}
                untuk integrate setelah dapat access token.
              </div>
            </div>
          </Card>
        </div>

        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 p-4">
            <div>
              <h3 className="text-base font-semibold">Publish Jobs</h3>
              <p className="text-xs text-muted-foreground">
                {jobs.length} total · auto-refresh tiap 10s
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={filter}
                onChange={(e) => setFilter(e.target.value as Job["status"] | "all")}
                className="h-8 w-32 text-xs"
              >
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="running">Running</option>
                <option value="success">Posted</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
              <Button variant="ghost" size="icon" onClick={load} aria-label="Refresh">
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <Send className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada publish job. Klik Bulk di akun connected untuk
                schedule semua content approved.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {filtered.map((j) => {
                const meta = STATUS_META[j.status];
                const due = new Date(j.scheduledAt);
                const title = contentTitles[j.contentId] ?? "Unknown content";
                return (
                  <li key={j.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          {title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="capitalize text-muted-foreground">
                            {j.platform}
                          </span>
                          <span className="text-muted-foreground">·</span>
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {due.toLocaleString("id-ID", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {j.attempts > 1 && (
                            <span className="text-muted-foreground">
                              · attempts: {j.attempts}
                            </span>
                          )}
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {j.id.slice(0, 12)}…
                          </span>
                        </div>
                        {j.externalUrl && (
                          <a
                            href={j.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            View post
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {j.lastError && (
                          <p className="mt-1 line-clamp-2 text-[11px] text-danger">
                            {j.lastError}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {j.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                jobAction(j.id, () =>
                                  api.publishJobs.runNow(j.id),
                                )
                              }
                              disabled={busy === "job-" + j.id}
                              title="Run now"
                            >
                              <Play className="h-3 w-3" />
                              Run
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                jobAction(j.id, () =>
                                  api.publishJobs.cancel(j.id),
                                )
                              }
                              disabled={busy === "job-" + j.id}
                              title="Cancel"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                        {j.status === "failed" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              jobAction(j.id, () =>
                                api.publishJobs.retry(j.id),
                              )
                            }
                            disabled={busy === "job-" + j.id}
                          >
                            <RefreshCw className="h-3 w-3" />
                            Retry
                          </Button>
                        )}
                        {j.status === "success" && (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
