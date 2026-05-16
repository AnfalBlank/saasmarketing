"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  FileText,
  Loader2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Timer,
  Zap,
  BarChart3,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { api, AnalyticsOverview } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

type Advanced = Awaited<ReturnType<typeof api.analytics.advanced>>;

const STATUS_ORDER = ["draft", "review", "revision", "approved", "published"];

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [trend, setTrend] = useState<{ day: string; count: number }[]>([]);
  const [advanced, setAdvanced] = useState<Advanced | null>(null);
  const [tab, setTab] = useState<"overview" | "advanced">("overview");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([
      api.analytics.overview().catch(() => null),
      api.analytics.trend().catch(() => []),
      api.analytics.advanced().catch(() => null),
    ])
      .then(([o, t, a]) => {
        setOverview(o);
        setTrend(t ?? []);
        setAdvanced(a);
      })
      .finally(() => setLoading(false));
  }, []);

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
        title="Analytics"
        description="Performa AI usage, content production, dan distribusi platform."
      />

      <div className="flex w-fit gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
        <button
          onClick={() => setTab("overview")}
          className={cn(
            "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
            tab === "overview"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Overview
        </button>
        <button
          onClick={() => setTab("advanced")}
          className={cn(
            "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
            tab === "advanced"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Advanced
        </button>
      </div>

      {tab === "overview" &&
        (overview ? (
          <>
            <KpiGrid overview={overview} />
            <div className="grid gap-6 lg:grid-cols-3">
              <ChartCard data={trend} delta={overview.generationsDeltaPct} />
              <ToolBreakdown items={overview.byTool} />
            </div>
            <PlatformBreakdown items={overview.byPlatform} />
          </>
        ) : (
          <Card className="p-12 text-center">
            <p className="text-sm text-muted-foreground">
              Overview analytics tidak tersedia. Coba refresh halaman.
            </p>
          </Card>
        ))}

      {tab === "advanced" && (
        <>
          {!advanced ? (
            <Card className="p-12 text-center">
              <p className="text-sm text-muted-foreground">
                Advanced analytics tidak tersedia. Coba refresh halaman.
              </p>
            </Card>
          ) : (
            <>
              <AdvancedKpis advanced={advanced} />
              <div className="grid gap-6 lg:grid-cols-2">
                <ToolEfficiency items={advanced.toolEfficiency} />
                <StatusFunnel items={advanced.statusFunnel} />
              </div>
              <div className="grid gap-6 lg:grid-cols-3">
                <ModelBreakdown items={advanced.modelBreakdown} />
                <TopHooks items={advanced.topHooks} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function KpiGrid({ overview }: { overview: AnalyticsOverview }) {
  const kpis = [
    {
      label: "AI Generations (30d)",
      value: overview.generationsLast30,
      delta: overview.generationsDeltaPct,
      icon: Sparkles,
      iconClass: "bg-primary/10 text-primary",
    },
    {
      label: "Total Tokens",
      value: overview.totalTokens,
      delta: 0,
      icon: Sparkles,
      iconClass: "bg-secondary/10 text-secondary",
    },
    {
      label: "Total Content",
      value: overview.totalContent,
      delta: 0,
      icon: FileText,
      iconClass: "bg-accent/10 text-accent",
    },
    {
      label: "Content (30d)",
      value: overview.contentLast30,
      delta: 0,
      icon: FileText,
      iconClass: "bg-success/10 text-success",
    },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {kpis.map((k) => {
        const Icon = k.icon;
        const Trend = k.delta >= 0 ? TrendingUp : TrendingDown;
        return (
          <Card key={k.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{k.label}</span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-md ${k.iconClass}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold">
              {k.value.toLocaleString("id-ID")}
            </div>
            {k.delta !== 0 && (
              <div
                className={`mt-1 flex items-center gap-1 text-xs ${
                  k.delta >= 0 ? "text-success" : "text-danger"
                }`}
              >
                <Trend className="h-3 w-3" />
                {k.delta > 0 ? "+" : ""}
                {k.delta}% vs prev period
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function AdvancedKpis({ advanced }: { advanced: Advanced }) {
  const wow = advanced.weekly;
  const wowDelta =
    wow.lastWeek.generations > 0
      ? Math.round(
          ((wow.thisWeek.generations - wow.lastWeek.generations) /
            wow.lastWeek.generations) *
            100,
        )
      : 0;

  const items = [
    {
      label: "Cost estimate (30d)",
      value: `$${advanced.costEstimateUsd.toFixed(4)}`,
      hint: "Berdasarkan token & rate model",
      icon: DollarSign,
      iconClass: "bg-success/10 text-success",
    },
    {
      label: "Approval velocity",
      value:
        advanced.velocity.sampleSize > 0
          ? `${formatMinutes(advanced.velocity.avgMinutes)}`
          : "—",
      hint:
        advanced.velocity.sampleSize > 0
          ? `Avg dari ${advanced.velocity.sampleSize} content`
          : "Belum ada content yang ter-approve",
      icon: Timer,
      iconClass: "bg-primary/10 text-primary",
    },
    {
      label: "This week",
      value: wow.thisWeek.generations,
      hint: `Last week: ${wow.lastWeek.generations}`,
      delta: wowDelta,
      icon: Zap,
      iconClass: "bg-accent/10 text-accent",
    },
    {
      label: "Tokens this week",
      value: wow.thisWeek.tokens.toLocaleString("id-ID"),
      hint: `Last week: ${wow.lastWeek.tokens.toLocaleString("id-ID")}`,
      icon: BarChart3,
      iconClass: "bg-secondary/10 text-secondary",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {items.map((it) => {
        const Icon = it.icon;
        const delta = (it as { delta?: number }).delta;
        return (
          <Card key={it.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{it.label}</span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-md ${it.iconClass}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold">{it.value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">
              {it.hint}
            </div>
            {delta !== undefined && delta !== 0 && (
              <div
                className={`mt-1 flex items-center gap-1 text-xs ${
                  delta >= 0 ? "text-success" : "text-danger"
                }`}
              >
                {delta >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {delta > 0 ? "+" : ""}
                {delta}%
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function ToolEfficiency({
  items,
}: {
  items: Advanced["toolEfficiency"];
}) {
  const sorted = [...items].sort((a, b) => b.runs - a.runs);
  const maxAvg = Math.max(1, ...sorted.map((i) => i.avgTokens));
  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold">Tool Efficiency</h3>
      <p className="text-xs text-muted-foreground">
        Avg token cost & frequency per tool
      </p>
      {sorted.length === 0 ? (
        <p className="mt-8 py-4 text-center text-xs text-muted-foreground">
          Belum ada data.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {sorted.map((it) => {
            const widthPct = Math.round((it.avgTokens / maxAvg) * 100);
            return (
              <li key={it.tool}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="capitalize text-foreground">
                    {it.tool}
                    <span className="ml-2 text-muted-foreground">
                      · {it.runs} runs
                    </span>
                  </span>
                  <span className="font-medium">
                    {it.avgTokens.toLocaleString("id-ID")} avg
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function StatusFunnel({
  items,
}: {
  items: Advanced["statusFunnel"];
}) {
  const map = new Map(items.map((i) => [i.status, i.count]));
  const total = items.reduce((acc, i) => acc + i.count, 0);

  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold">Status Funnel</h3>
      <p className="text-xs text-muted-foreground">
        Distribusi konten per stage approval
      </p>
      {total === 0 ? (
        <p className="mt-8 py-4 text-center text-xs text-muted-foreground">
          Belum ada konten.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {STATUS_ORDER.map((s) => {
            const count = map.get(s) ?? 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const colorClass = {
              draft: "bg-muted",
              review: "bg-warning",
              revision: "bg-danger",
              approved: "bg-success",
              published: "bg-primary",
            }[s];
            return (
              <li key={s}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="capitalize text-foreground">{s}</span>
                  <span className="font-medium">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", colorClass)}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function ModelBreakdown({
  items,
}: {
  items: Advanced["modelBreakdown"];
}) {
  const sorted = [...items].sort((a, b) => b.count - a.count);
  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold">By Model</h3>
      <p className="text-xs text-muted-foreground">Provider & model usage</p>
      {sorted.length === 0 ? (
        <p className="mt-8 py-4 text-center text-xs text-muted-foreground">
          Belum ada data.
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {sorted.map((it) => (
            <li
              key={it.model}
              className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">
                  {it.model}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {it.tokens.toLocaleString("id-ID")} tokens
                </div>
              </div>
              <Badge variant={it.model === "mock" ? "outline" : "default"}>
                {it.count}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function TopHooks({ items }: { items: Advanced["topHooks"] }) {
  return (
    <Card className="p-6 lg:col-span-2">
      <h3 className="text-base font-semibold">Recent Hooks</h3>
      <p className="text-xs text-muted-foreground">
        5 hook terbaru dari memory engine
      </p>
      {items.length === 0 ? (
        <p className="mt-8 py-4 text-center text-xs text-muted-foreground">
          Generate caption/script untuk lihat hook tersimpan di sini.
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {items.map((h, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm">{h.text}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {timeAgo(new Date(h.createdAt))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ─────────── Existing Overview components (unchanged) ─────────── */

function ChartCard({
  data,
  delta,
}: {
  data: { day: string; count: number }[];
  delta: number;
}) {
  if (data.length === 0) {
    return (
      <Card className="p-6 lg:col-span-2">
        <h3 className="text-base font-semibold">Generation Trend</h3>
        <p className="text-xs text-muted-foreground">30 hari terakhir</p>
        <div className="mt-12 flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
          <p className="text-sm">
            Belum ada data. Generate beberapa konten untuk melihat trend.
          </p>
        </div>
      </Card>
    );
  }

  const points = data.map((d) => d.count);
  const max = Math.max(...points, 1);
  const w = 600;
  const h = 200;
  const stepX = points.length > 1 ? w / (points.length - 1) : w;
  const path = points
    .map((p, i) => {
      const x = i * stepX;
      const y = h - (p / max) * (h - 20) - 10;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;

  return (
    <Card className="p-6 lg:col-span-2">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold">Generation Trend</h3>
          <p className="text-xs text-muted-foreground">30 hari terakhir</p>
        </div>
        <Badge variant={delta >= 0 ? "success" : "danger"}>
          {delta > 0 ? "+" : ""}
          {delta}%
        </Badge>
      </div>

      <div className="mt-6">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-48 w-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="aGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgb(139,92,246)" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgb(139,92,246)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="lineGrad" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="rgb(139,92,246)" />
              <stop offset="100%" stopColor="rgb(236,72,153)" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#aGrad)" />
          <path d={path} fill="none" stroke="url(#lineGrad)" strokeWidth="2" />
        </svg>
        <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
          {data.length > 0 && (
            <>
              <span>{data[0].day}</span>
              <span>{data[data.length - 1].day}</span>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function ToolBreakdown({ items }: { items: { tool: string; count: number }[] }) {
  const total = items.reduce((acc, i) => acc + i.count, 0) || 1;
  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold">By Tool</h3>
      <p className="text-xs text-muted-foreground">Distribusi AI generation</p>

      {items.length === 0 ? (
        <p className="mt-8 py-4 text-center text-xs text-muted-foreground">
          Belum ada data.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((it) => {
            const pct = Math.round((it.count / total) * 100);
            return (
              <li key={it.tool}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="capitalize text-muted-foreground">
                    {it.tool}
                  </span>
                  <span className="font-medium">
                    {it.count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function PlatformBreakdown({
  items,
}: {
  items: { platform: string; count: number }[];
}) {
  const total = items.reduce((acc, i) => acc + i.count, 0) || 1;
  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold">Platform Breakdown</h3>
      <p className="text-xs text-muted-foreground">
        Distribusi konten per platform
      </p>

      {items.length === 0 ? (
        <p className="mt-8 py-4 text-center text-xs text-muted-foreground">
          Belum ada konten.
        </p>
      ) : (
        <>
          <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full">
            {items.map((d, i) => {
              const pct = (d.count / total) * 100;
              const colors = [
                "bg-primary",
                "bg-accent",
                "bg-secondary",
                "bg-success",
                "bg-warning",
              ];
              return (
                <div
                  key={d.platform}
                  className={colors[i % colors.length]}
                  style={{ width: `${pct}%` }}
                />
              );
            })}
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-2">
            {items.map((d) => (
              <li
                key={d.platform}
                className="flex items-center justify-between rounded-md border border-border/60 bg-background/40 px-3 py-2"
              >
                <span className="text-sm capitalize">{d.platform}</span>
                <span className="text-xs text-muted-foreground">
                  {d.count} ({Math.round((d.count / total) * 100)}%)
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function formatMinutes(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h < 24) return `${h}h ${m}m`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}
