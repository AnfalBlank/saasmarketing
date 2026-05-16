"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  X,
  CheckCircle2,
  Inbox,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { api, Content } from "@/lib/api";

type PlatformKey =
  | "instagram"
  | "tiktok"
  | "facebook"
  | "linkedin"
  | "threads"
  | "twitter";

const PLATFORM_META: Record<
  PlatformKey | string,
  { label: string; class: string; short: string }
> = {
  instagram: {
    label: "Instagram",
    class: "bg-accent/15 text-accent",
    short: "IG",
  },
  tiktok: {
    label: "TikTok",
    class: "bg-foreground/10 text-foreground",
    short: "TT",
  },
  facebook: {
    label: "Facebook",
    class: "bg-secondary/15 text-secondary",
    short: "FB",
  },
  linkedin: {
    label: "LinkedIn",
    class: "bg-primary/15 text-primary",
    short: "LI",
  },
  threads: {
    label: "Threads",
    class: "bg-warning/15 text-warning",
    short: "TH",
  },
  twitter: {
    label: "Twitter",
    class: "bg-secondary/15 text-secondary",
    short: "X",
  },
};

export default function PlannerPage() {
  const [now, setNow] = useState(new Date());
  const [items, setItems] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  const monthStart = useMemo(
    () => new Date(now.getFullYear(), now.getMonth(), 1),
    [now],
  );
  const monthEnd = useMemo(
    () => new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
    [now],
  );

  async function load() {
    setLoading(true);
    try {
      const list = await api.contents.list();
      setItems(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const grid = buildMonthGrid(now);

  const scheduledItems = items.filter((it) => {
    if (!it.scheduledAt) return false;
    const d = new Date(it.scheduledAt);
    return d >= monthStart && d <= monthEnd;
  });

  // Approved but not scheduled — candidates for the calendar
  const unscheduledApproved = items.filter(
    (it) =>
      (it.status === "approved" || it.status === "draft") && !it.scheduledAt,
  );

  async function rescheduleTo(id: string, day: number) {
    const found = items.find((x) => x.id === id);
    if (!found) return;
    // Default to 10:00 if previously unscheduled, otherwise keep time
    const newDate = new Date(monthStart);
    newDate.setDate(day);
    if (found.scheduledAt) {
      const prev = new Date(found.scheduledAt);
      newDate.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
    } else {
      newDate.setHours(10, 0, 0, 0);
    }
    setBusy(true);
    try {
      const updated = await api.contents.reschedule(id, newDate.getTime());
      setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } finally {
      setBusy(false);
    }
  }

  async function unschedule(id: string) {
    setBusy(true);
    try {
      const updated = await api.contents.reschedule(id, null);
      setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } finally {
      setBusy(false);
    }
  }

  async function scheduleAt(id: string, ts: number) {
    setBusy(true);
    try {
      const updated = await api.contents.reschedule(id, ts);
      setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content Planner"
        description="Drag konten approved ke kalender, atau ubah jadwal yang sudah ada."
        actions={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        }
      />

      {showForm && (
        <NewPostForm
          onClose={() => setShowForm(false)}
          onCreated={async () => {
            setShowForm(false);
            await load();
          }}
          busy={busy}
          setBusy={setBusy}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-4">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous month"
                onClick={() =>
                  setNow((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-lg font-semibold">
                {now.toLocaleDateString("id-ID", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next month"
                onClick={() =>
                  setNow((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {scheduledItems.length} post terjadwal
              {busy && <Loader2 className="h-3 w-3 animate-spin" />}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 border-t border-border/60 text-xs text-muted-foreground">
                {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                  <div
                    key={d}
                    className="border-b border-r border-border/40 px-3 py-2 last:border-r-0 font-medium"
                  >
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7">
                {grid.map((cell, idx) => {
                  const dayPosts = cell.day
                    ? scheduledItems.filter((p) => {
                        const d = new Date(p.scheduledAt!);
                        return d.getDate() === cell.day;
                      })
                    : [];
                  const today = new Date();
                  const isToday =
                    cell.day === today.getDate() &&
                    now.getMonth() === today.getMonth() &&
                    now.getFullYear() === today.getFullYear();

                  return (
                    <DayCell
                      key={idx}
                      day={cell.day}
                      posts={dayPosts}
                      isToday={isToday}
                      onDrop={(id) => cell.day && rescheduleTo(id, cell.day)}
                      onUnschedule={unschedule}
                    />
                  );
                })}
              </div>
            </>
          )}
        </Card>

        <UnscheduledTray
          items={unscheduledApproved}
          onSchedule={scheduleAt}
        />
      </div>
    </div>
  );
}

function DayCell({
  day,
  posts,
  isToday,
  onDrop,
  onUnschedule,
}: {
  day: number | null;
  posts: Content[];
  isToday: boolean;
  onDrop: (id: string) => void;
  onUnschedule: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        if (day) {
          e.preventDefault();
          setHovered(true);
        }
      }}
      onDragLeave={() => setHovered(false)}
      onDrop={(e) => {
        e.preventDefault();
        setHovered(false);
        const id = e.dataTransfer.getData("text/contentId");
        if (id && day) onDrop(id);
      }}
      className={cn(
        "min-h-[120px] border-b border-r border-border/40 p-2 last-of-type:border-r-0",
        !day && "bg-card/20",
        hovered && "bg-primary/10 ring-1 ring-inset ring-primary/40",
      )}
    >
      {day && (
        <div className="mb-1 flex items-center justify-between">
          <span
            className={cn(
              "text-xs",
              isToday
                ? "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white"
                : "text-muted-foreground",
            )}
          >
            {day}
          </span>
          {posts.length > 0 && (
            <span className="text-[10px] text-muted-foreground">
              {posts.length}
            </span>
          )}
        </div>
      )}
      <div className="space-y-1">
        {posts.map((p) => {
          const meta =
            PLATFORM_META[p.platform ?? ""] ?? PLATFORM_META.instagram;
          const time = new Date(p.scheduledAt!).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          });
          return (
            <div
              key={p.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/contentId", p.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              className={cn(
                "group cursor-grab rounded-md p-1.5 text-[11px] transition-colors hover:brightness-125 active:cursor-grabbing",
                meta.class,
              )}
              title={p.title}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{meta.short}</span>
                <span className="opacity-70">{time}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <div className="truncate font-medium text-foreground">
                  {p.title}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnschedule(p.id);
                  }}
                  className="opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
                  aria-label="Unschedule"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UnscheduledTray({
  items,
  onSchedule,
}: {
  items: Content[];
  onSchedule: (id: string, ts: number) => void;
}) {
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const todayLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  return (
    <Card className="h-fit p-4 lg:sticky lg:top-20">
      <div className="flex items-center gap-2">
        <Inbox className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Backlog</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        <span className="hidden lg:inline">
          Drag ke kalender untuk schedule, atau klik untuk pilih tanggal.
        </span>
        <span className="lg:hidden">Klik item untuk pilih tanggal.</span>
      </p>

      {items.length === 0 ? (
        <p className="mt-6 py-4 text-center text-xs text-muted-foreground">
          Tidak ada backlog. Generate atau approve konten dulu.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.slice(0, 12).map((it) => {
            const meta =
              PLATFORM_META[it.platform ?? ""] ?? PLATFORM_META.instagram;
            const isPicker = pickerFor === it.id;
            return (
              <li key={it.id}>
                <div
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/contentId", it.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onClick={() =>
                    setPickerFor((p) => (p === it.id ? null : it.id))
                  }
                  className={cn(
                    "cursor-grab rounded-md border border-border/60 bg-background/40 p-2 text-xs transition-colors hover:border-primary/40 active:cursor-grabbing",
                    isPicker && "border-primary/50 bg-primary/5",
                  )}
                  title={it.title}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                        meta.class,
                      )}
                    >
                      {meta.short}
                    </span>
                    {it.status === "approved" && (
                      <CheckCircle2 className="h-3 w-3 text-success" />
                    )}
                  </div>
                  <div className="mt-1 line-clamp-2 font-medium">
                    {it.title}
                  </div>
                </div>
                {isPicker && (
                  <div className="mt-1 flex gap-1">
                    <Input
                      type="datetime-local"
                      defaultValue={todayLocal}
                      className="h-7 text-[10px]"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        if (e.target.value) {
                          onSchedule(it.id, new Date(e.target.value).getTime());
                          setPickerFor(null);
                        }
                      }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function NewPostForm({
  onClose,
  onCreated,
  busy,
  setBusy,
}: {
  onClose: () => void;
  onCreated: () => Promise<void>;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const todayLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState("caption");
  const [platform, setPlatform] = useState("instagram");
  const [scheduledAt, setScheduledAt] = useState(todayLocal);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.contents.create({
        type,
        platform,
        title,
        body,
        status: "draft",
        scheduledAt: new Date(scheduledAt).getTime(),
      });
      await onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">Schedule new post</h3>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label>Title</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Launching koleksi Ramadhan"
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="caption">Caption</option>
            <option value="reels">Reels</option>
            <option value="carousel">Carousel</option>
            <option value="story">Story</option>
            <option value="post">Post</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Platform</Label>
          <Select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            {Object.keys(PLATFORM_META).map((k) => (
              <option key={k} value={k}>
                {PLATFORM_META[k].label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Body (caption / brief)</Label>
          <textarea
            className="flex min-h-[100px] w-full rounded-lg border border-border bg-input/60 px-3 py-2 text-sm focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Caption atau brief untuk post ini"
            required
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Schedule date & time</Label>
          <Input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            required
          />
        </div>
        {error && (
          <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger md:col-span-2">
            {error}
          </div>
        )}
        <div className="flex justify-end gap-2 md:col-span-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Schedule
          </Button>
        </div>
      </form>
    </Card>
  );
}

function buildMonthGrid(d: Date) {
  const year = d.getFullYear();
  const month = d.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDow = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();

  const cells: { day: number | null }[] = [];
  for (let i = 0; i < startDow; i++) cells.push({ day: null });
  for (let i = 1; i <= totalDays; i++) cells.push({ day: i });
  while (cells.length % 7 !== 0) cells.push({ day: null });
  return cells;
}
