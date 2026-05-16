"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Brain,
  Calendar,
  Workflow,
  TrendingUp,
  FileText,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Zap,
  Image as ImageIcon,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { api, BrandHealth, Content, ContentStats, UsageResponse } from "@/lib/api";

export default function DashboardOverviewPage() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<ContentStats | null>(null);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [recent, setRecent] = useState<Content[]>([]);
  const [upcoming, setUpcoming] = useState<Content[]>([]);
  const [health, setHealth] = useState<BrandHealth | null>(null);

  useEffect(() => {
    void Promise.all([
      api.contents.stats().then(setStats).catch(() => null),
      api.ai.usage().then(setUsage).catch(() => null),
      api.contents.list().then((r) => setRecent(r.slice(0, 5))).catch(() => null),
      api.contents.upcoming(4).then(setUpcoming).catch(() => null),
      api.brandHealth().then(setHealth).catch(() => null),
    ]);
  }, []);

  const firstName = user?.fullName?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description={`Selamat datang, ${firstName}. Ini ringkasan workspace Anda hari ini.`}
        actions={
          <Link href="/ai-studio">
            <Button>
              <Sparkles className="h-4 w-4" />
              Generate Now
            </Button>
          </Link>
        }
      />

      <StatsGrid stats={stats} usage={usage} />

      <div className="grid gap-6 lg:grid-cols-3">
        <QuickActions />
        <BrandHealthCard health={health} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <RecentContent items={recent} />
        <UpcomingPosts items={upcoming} />
      </div>
    </div>
  );
}

function StatsGrid({
  stats,
  usage,
}: {
  stats: ContentStats | null;
  usage: UsageResponse | null;
}) {
  const items = [
    {
      label: "AI Generations",
      value: usage ? String(usage.totalGenerations) : "—",
      hint: `Quota ${usage?.monthlyQuota ?? "—"}/bulan`,
      icon: Sparkles,
      iconClass: "bg-primary/10 text-primary",
    },
    {
      label: "Total Content",
      value: stats ? String(stats.total) : "—",
      hint: `${stats?.thisMonth ?? 0} bulan ini`,
      icon: FileText,
      iconClass: "bg-secondary/10 text-secondary",
    },
    {
      label: "Approved",
      value: stats ? String(stats.approved) : "—",
      hint: "Siap publish",
      icon: CheckCircle2,
      iconClass: "bg-success/10 text-success",
    },
    {
      label: "Published",
      value: stats ? String(stats.published) : "—",
      hint: "Live",
      icon: TrendingUp,
      iconClass: "bg-accent/10 text-accent",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {items.map((s) => {
        const Icon = s.icon;
        return (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-md ${s.iconClass}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold">{s.value}</div>
            <span className="text-[11px] text-muted-foreground">{s.hint}</span>
          </Card>
        );
      })}
    </div>
  );
}

function QuickActions() {
  const actions = [
    { icon: Sparkles, title: "Caption Generator", desc: "Generate caption multi-platform on-brand", href: "/ai-studio" },
    { icon: Zap, title: "Content Ideas", desc: "30-day plan, hooks, content pillar", href: "/ai-studio" },
    { icon: ImageIcon, title: "Carousel", desc: "Slide-by-slide content + design brief", href: "/ai-studio" },
    { icon: Workflow, title: "Run Workflow", desc: "Strategist → Copy → SEO → Review", href: "/workflow" },
  ];

  return (
    <Card className="lg:col-span-2 p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Quick Generate</h2>
          <p className="text-xs text-muted-foreground">
            Mulai produksi konten dalam satu klik
          </p>
        </div>
        <Link href="/ai-studio">
          <Button variant="ghost" size="sm">
            Lihat semua
            <ArrowUpRight className="h-3 w-3" />
          </Button>
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <Link
              key={a.title}
              href={a.href}
              className="group flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-4 transition-all hover:border-primary/50 hover:bg-card"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{a.title}</div>
                <div className="text-xs text-muted-foreground">{a.desc}</div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

function BrandHealthCard({ health }: { health: BrandHealth | null }) {
  const score = health?.score ?? 0;
  const breakdown = health?.breakdown ?? {
    toneConsistency: 0,
    ctaVariety: 0,
    hookDiversity: 0,
  };
  const dash = score; // out of 100

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <Brain className="h-4 w-4 text-primary" />
        <h2 className="text-base font-semibold">Brand Health</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {health
          ? `Berdasarkan ${health.sampleSize} memory item · 30 hari terakhir`
          : "Generate beberapa konten dulu untuk lihat skor"}
      </p>

      <div className="mt-6 flex items-center justify-center">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <svg viewBox="0 0 36 36" className="h-32 w-32 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" className="stroke-muted" strokeWidth="3" />
            <circle
              cx="18"
              cy="18"
              r="15.9"
              fill="none"
              stroke="url(#g)"
              strokeWidth="3"
              strokeDasharray={`${dash} 100`}
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgb(139,92,246)" />
                <stop offset="100%" stopColor="rgb(236,72,153)" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-2xl font-bold text-gradient">{score}</div>
            <div className="text-[10px] text-muted-foreground">/ 100</div>
          </div>
        </div>
      </div>

      <ul className="mt-6 space-y-2 text-xs">
        <HealthItem
          label="Tone consistency"
          value={`${breakdown.toneConsistency}%`}
          tone={breakdown.toneConsistency >= 80 ? "success" : breakdown.toneConsistency >= 60 ? "warning" : "danger"}
        />
        <HealthItem
          label="CTA variety"
          value={`${breakdown.ctaVariety}%`}
          tone={breakdown.ctaVariety >= 70 ? "success" : breakdown.ctaVariety >= 50 ? "warning" : "danger"}
        />
        <HealthItem
          label="Hook diversity"
          value={`${breakdown.hookDiversity}%`}
          tone={breakdown.hookDiversity >= 70 ? "success" : breakdown.hookDiversity >= 50 ? "warning" : "danger"}
        />
      </ul>
    </Card>
  );
}

function HealthItem({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "warning" | "danger";
}) {
  const dotColor = { success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[tone];
  return (
    <li className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
        {label}
      </span>
      <span className="font-medium">{value}</span>
    </li>
  );
}

function RecentContent({ items }: { items: Content[] }) {
  return (
    <Card className="p-6 lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold">Recent Content</h2>
        <Link href="/approvals">
          <Button variant="ghost" size="sm">
            Lihat semua
            <ArrowUpRight className="h-3 w-3" />
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <FileText className="h-6 w-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Belum ada content. Mulai generate dari AI Studio.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card text-muted-foreground">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="capitalize">{it.type}</span>
                  {it.platform && (
                    <>
                      <span>·</span>
                      <span className="capitalize">{it.platform}</span>
                    </>
                  )}
                </div>
                <div className="mt-0.5 truncate text-sm font-medium">
                  {it.title}
                </div>
              </div>
              <Badge
                variant={
                  it.status === "approved" || it.status === "published"
                    ? "success"
                    : it.status === "review"
                      ? "warning"
                      : it.status === "revision"
                        ? "danger"
                        : "outline"
                }
              >
                {it.status}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function UpcomingPosts({ items }: { items: Content[] }) {
  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold">Upcoming</h2>
        </div>
        <Link href="/planner">
          <Button variant="ghost" size="sm">
            <ArrowUpRight className="h-3 w-3" />
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <Calendar className="h-6 w-6 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            Belum ada post terjadwal.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => {
            const date = p.scheduledAt ? new Date(p.scheduledAt) : new Date();
            const day = date.toLocaleDateString("id-ID", { weekday: "short" });
            const dayNum = date.getDate();
            const time = date.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
              >
                <div className="flex h-12 w-12 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <span className="text-[10px] uppercase">{day}</span>
                  <span className="text-sm font-bold">{dayNum}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.title}</div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{p.platform}</span>
                    <Clock className="ml-1 h-3 w-3" />
                    {time}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
