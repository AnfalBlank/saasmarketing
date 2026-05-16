"use client";

import { useEffect, useState } from "react";
import {
  Globe,
  Instagram,
  Search,
  TrendingUp,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { api, Competitor } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

export default function CompetitorsPage() {
  const [list, setList] = useState<Competitor[]>([]);
  const [selected, setSelected] = useState<Competitor | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [handle, setHandle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const items = await api.competitors.list();
      setList(items);
      if (!selected || !items.find((c) => c.id === selected.id)) {
        setSelected(items[0] ?? null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function add() {
    if (!handle.trim()) return;
    setError(null);
    setBusy("create");
    try {
      const c = await api.competitors.add({
        handle: handle.trim(),
        url: url.trim() || undefined,
        followers: 0,
        growthPct: 0,
      });
      setHandle("");
      setUrl("");
      await load();
      setSelected(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menambahkan");
    } finally {
      setBusy(null);
    }
  }

  async function analyze(id: string) {
    setBusy("analyze-" + id);
    try {
      const updated = await api.competitors.analyze(id);
      setList((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (selected?.id === id) setSelected(updated);
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus competitor ini?")) return;
    setBusy("rm-" + id);
    try {
      await api.competitors.remove(id);
      await load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Competitor Intelligence"
        description="Analisis tone, CTA, strategi konten, dan keyword competitor."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <h3 className="text-base font-semibold">Tambah Competitor</h3>
          <p className="text-xs text-muted-foreground">
            Masukkan handle Instagram dan/atau URL website.
          </p>
          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Instagram handle</Label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-border bg-card/60 px-3 text-xs text-muted-foreground">
                  <Instagram className="h-3.5 w-3.5" />
                </span>
                <Input
                  className="rounded-l-none"
                  placeholder="competitor.brand"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Website URL</Label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-border bg-card/60 px-3 text-xs text-muted-foreground">
                  <Globe className="h-3.5 w-3.5" />
                </span>
                <Input
                  className="rounded-l-none"
                  placeholder="https://competitor.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
            </div>
            {error && (
              <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}
            <Button
              className="w-full"
              onClick={add}
              disabled={busy === "create" || !handle.trim()}
            >
              {busy === "create" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Tambah
            </Button>
          </div>

          <div className="mt-8 space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tracked
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : list.length === 0 ? (
              <p className="py-4 text-xs text-muted-foreground">
                Belum ada competitor.
              </p>
            ) : (
              <ul className="space-y-1">
                {list.map((c) => (
                  <li key={c.id}>
                    <div
                      className={`flex w-full items-center justify-between gap-2 rounded-md text-sm transition-colors ${
                        selected?.id === c.id
                          ? "bg-primary/10 text-foreground"
                          : "text-muted-foreground hover:bg-card hover:text-foreground"
                      }`}
                    >
                      <button
                        onClick={() => setSelected(c)}
                        className="flex-1 truncate px-2 py-2 text-left"
                      >
                        @{c.handle}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void remove(c.id);
                        }}
                        disabled={busy === "rm-" + c.id}
                        aria-label={`Remove ${c.handle}`}
                        className="mr-1 shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          {!selected ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
              <Search className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Pilih atau tambahkan competitor untuk melihat analisis.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold">@{selected.handle}</h3>
                  <p className="text-xs text-muted-foreground">
                    {selected.lastAnalyzedAt
                      ? `Last analyzed ${timeAgo(new Date(selected.lastAnalyzedAt))}`
                      : "Belum dianalisis"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selected.growthPct > 0 && (
                    <Badge variant="secondary">
                      <TrendingUp className="h-3 w-3" />+{selected.growthPct}%/mo
                    </Badge>
                  )}
                  <Button
                    onClick={() => analyze(selected.id)}
                    disabled={busy === "analyze-" + selected.id}
                  >
                    {busy === "analyze-" + selected.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    Analyze
                  </Button>
                </div>
              </div>

              {selected.analysis ? (
                <>
                  {/* Provenance row */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                    {selected.analysis.source && (
                      <Badge
                        variant={
                          selected.analysis.source === "ai"
                            ? "default"
                            : "outline"
                        }
                      >
                        {selected.analysis.source === "ai"
                          ? "AI analysis"
                          : "Heuristic fallback"}
                      </Badge>
                    )}
                    {selected.analysis.scraped &&
                      (selected.analysis.scraped.ok ? (
                        <Badge variant="success">
                          <Globe className="h-3 w-3" />
                          Scraped:{" "}
                          {selected.analysis.scraped.title?.slice(0, 40) ?? "OK"}
                        </Badge>
                      ) : (
                        <Badge variant="warning">
                          <Globe className="h-3 w-3" />
                          Scrape gagal:{" "}
                          {selected.analysis.scraped.error ?? "unknown"}
                        </Badge>
                      ))}
                  </div>

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {selected.analysis.tone && (
                      <Insight
                        title="Tone Analysis"
                        items={selected.analysis.tone.map(
                          (t) => [t.label, t.value] as [string, number],
                        )}
                      />
                    )}
                    {selected.analysis.cta && (
                      <Insight
                        title="CTA Style"
                        items={selected.analysis.cta.map(
                          (t) => [t.label, t.value] as [string, number],
                        )}
                      />
                    )}
                  </div>

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {selected.analysis.keywords &&
                      selected.analysis.keywords.length > 0 && (
                        <div className="rounded-lg border border-border/60 bg-background/40 p-4">
                          <div className="text-sm font-semibold">
                            Top keywords
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {selected.analysis.keywords.map((k) => (
                              <span
                                key={k}
                                className="rounded-md bg-primary/10 px-2 py-0.5 text-xs text-primary"
                              >
                                {k}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    {selected.analysis.contentMix && (
                      <div className="rounded-lg border border-border/60 bg-background/40 p-4">
                        <div className="text-sm font-semibold">Content mix</div>
                        <ul className="mt-3 space-y-2 text-xs">
                          {selected.analysis.contentMix.map((m) => (
                            <Bar key={m.label} label={m.label} pct={m.value} />
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {selected.analysis.suggestion && (
                    <div className="mt-6 rounded-lg border border-primary/30 bg-primary/5 p-4">
                      <div className="text-sm font-semibold">
                        Strategi yang disarankan
                      </div>
                      <p className="mt-2 whitespace-pre-line text-xs text-muted-foreground">
                        {selected.analysis.suggestion}
                      </p>
                    </div>
                  )}

                  {selected.analysis.angles &&
                    selected.analysis.angles.length > 0 && (
                      <div className="mt-4 rounded-lg border border-border/60 bg-background/40 p-4">
                        <div className="text-sm font-semibold">
                          Content angles yang belum dimanfaatkan
                        </div>
                        <ul className="mt-3 space-y-2">
                          {selected.analysis.angles.map((a, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-xs text-muted-foreground"
                            >
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent/10 text-[10px] font-semibold text-accent">
                                {i + 1}
                              </span>
                              <span>{a}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                </>
              ) : (
                <div className="mt-12 flex flex-col items-center gap-2 py-12 text-center">
                  <p className="text-sm text-muted-foreground">
                    Belum ada analisis. Klik <strong>Analyze</strong> untuk
                    memulai (scrape URL + AI insight).
                  </p>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

function Insight({
  title,
  items,
}: {
  title: string;
  items: [string, number][];
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 p-4">
      <div className="text-sm font-semibold">{title}</div>
      <ul className="mt-3 space-y-2 text-xs">
        {items.map(([label, pct]) => (
          <Bar key={label} label={label} pct={pct} />
        ))}
      </ul>
    </div>
  );
}

function Bar({ label, pct }: { label: string; pct: number }) {
  return (
    <li>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
          style={{ width: `${pct}%` }}
        />
      </div>
    </li>
  );
}
