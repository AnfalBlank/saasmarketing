"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  Brain,
  Calendar,
  Workflow,
  CheckSquare,
  BarChart3,
  Search,
  Image as ImageIcon,
  Settings,
  Users,
  ChevronRight,
  Sparkle,
  Send,
  Bot,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { create } from "zustand";
import { api } from "@/lib/api";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
  badge?: string;
};

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, group: "Main" },
  { href: "/ai-studio", label: "AI Studio", icon: Sparkles, group: "Main", badge: "AI" },
  { href: "/brand-brain", label: "Brand Brain", icon: Brain, group: "Main" },
  { href: "/planner", label: "Planner", icon: Calendar, group: "Main" },
  { href: "/workflow", label: "Workflows", icon: Workflow, group: "Operate" },
  { href: "/approvals", label: "Approvals", icon: CheckSquare, group: "Operate" },
  { href: "/campaigns", label: "Campaigns", icon: Bot, group: "Operate", badge: "AI" },
  { href: "/auto-posting", label: "Auto Posting", icon: Send, group: "Operate" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, group: "Insight" },
  { href: "/competitors", label: "Competitors", icon: Search, group: "Insight" },
  { href: "/trends", label: "Trends", icon: TrendingUp, group: "Insight", badge: "AI" },
  { href: "/design", label: "Image & Design", icon: ImageIcon, group: "Insight" },
  { href: "/team", label: "Team", icon: Users, group: "Settings" },
  { href: "/settings", label: "Settings", icon: Settings, group: "Settings" },
];

interface UsageState {
  used: number;
  quota: number;
  fetch: () => Promise<void>;
}

export const useUsageStore = create<UsageState>((set) => ({
  used: 0,
  quota: 2000,
  fetch: async () => {
    try {
      const res = await api.ai.usage();
      set({ used: res.totalGenerations, quota: res.monthlyQuota });
    } catch {
      // ignore
    }
  },
}));

export function DashboardSidebar() {
  const pathname = usePathname();
  const groups = Array.from(new Set(navItems.map((i) => i.group)));
  const organization = useAuthStore((s) => s.organization);
  const { used, quota, fetch } = useUsageStore();

  useEffect(() => {
    void fetch();
  }, [fetch]);

  const usagePct = quota > 0 ? Math.min(100, (used / quota) * 100) : 0;

  return (
    <aside className="hidden w-64 shrink-0 border-r border-border/60 bg-card/40 lg:flex lg:flex-col">
      <div className="flex h-16 items-center gap-2 border-b border-border/60 px-5">
        <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent">
          <Sparkle className="h-4 w-4 text-white" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold">Manggala AI</div>
          <div className="text-[10px] text-muted-foreground">Marketing OS</div>
        </div>
      </div>

      {/* Workspace */}
      <div className="border-b border-border/60 p-3">
        <button className="flex w-full items-center gap-2 rounded-lg border border-border/60 bg-background/60 p-2.5 text-left transition-colors hover:bg-card">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-secondary to-primary text-xs font-semibold text-white">
            {organization?.name?.[0]?.toUpperCase() ?? "M"}
          </div>
          <div className="flex-1 leading-tight min-w-0">
            <div className="truncate text-xs font-semibold">
              {organization?.name ?? "Workspace"}
            </div>
            <div className="text-[10px] capitalize text-muted-foreground">
              {organization?.plan ?? "starter"} plan
            </div>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group}
            </div>
            <ul className="space-y-1">
              {navItems
                .filter((i) => i.group === group)
                .map((i) => {
                  const Icon = i.icon;
                  const isActive =
                    pathname === i.href ||
                    (i.href !== "/dashboard" && pathname.startsWith(i.href));
                  return (
                    <li key={i.href}>
                      <Link
                        href={i.href}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all",
                          isActive
                            ? "bg-primary/10 text-foreground"
                            : "text-muted-foreground hover:bg-card hover:text-foreground"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive
                              ? "text-primary"
                              : "text-muted-foreground group-hover:text-foreground"
                          )}
                        />
                        <span className="flex-1">{i.label}</span>
                        {i.badge && (
                          <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-primary">
                            {i.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border/60 p-3">
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="text-xs font-semibold">AI Credits</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
              style={{ width: `${usagePct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>
              {used} / {quota}
            </span>
            <Link href="/settings" className="text-primary hover:underline">
              Upgrade
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
