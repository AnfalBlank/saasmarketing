"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  X,
  Filter,
  Loader2,
  Trash2,
  MessageSquare,
  Clock,
  Send,
  CheckSquare,
  Square,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { api, Content } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

type Status = Content["status"];
const STATUSES: Status[] = [
  "draft",
  "review",
  "revision",
  "approved",
  "published",
];

const STATUS_META: Record<
  Status,
  {
    label: string;
    variant: "outline" | "warning" | "danger" | "success" | "default";
  }
> = {
  draft: { label: "Draft", variant: "outline" },
  review: { label: "In Review", variant: "warning" },
  revision: { label: "Revision", variant: "danger" },
  approved: { label: "Approved", variant: "success" },
  published: { label: "Published", variant: "default" },
};

export default function ApprovalsPage() {
  const [items, setItems] = useState<Content[]>([]);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);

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

  async function transition(id: string, status: Status) {
    setBusyId(id);
    try {
      const updated = await api.contents.transition(id, status);
      setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus konten ini?")) return;
    setBusyId(id);
    try {
      await api.contents.remove(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      setSelected((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    } finally {
      setBusyId(null);
    }
  }

  async function bulkAction(
    action: "transition" | "delete",
    status?: Status,
  ) {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    if (action === "delete" && !confirm(`Hapus ${ids.length} konten?`)) return;
    setBusyId("bulk");
    try {
      await api.contents.bulk(ids, action, status);
      setSelected(new Set());
      await load();
    } finally {
      setBusyId(null);
    }
  }

  function toggleSelect(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((x) => x.id)));
    }
  }

  const filtered =
    filter === "all" ? items : items.filter((i) => i.status === filter);

  const opened = items.find((x) => x.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Workflow"
        description="Editor → Reviewer → Owner → Publish. Kelola revisi dan persetujuan konten."
      />

      {selected.size > 0 && (
        <Card className="flex flex-wrap items-center gap-3 p-3">
          <Badge variant="default">{selected.size} selected</Badge>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => bulkAction("transition", "review")}
            disabled={busyId === "bulk"}
          >
            <Send className="h-3.5 w-3.5" />
            Send to review
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => bulkAction("transition", "approved")}
            disabled={busyId === "bulk"}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => bulkAction("transition", "published")}
            disabled={busyId === "bulk"}
          >
            Publish
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => bulkAction("delete")}
            disabled={busyId === "bulk"}
            className="ml-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              filter === s
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/60 text-muted-foreground hover:text-foreground",
            )}
          >
            {s === "all" ? "Semua" : STATUS_META[s].label}
            <span className="ml-1.5 opacity-60">
              {s === "all"
                ? items.length
                : items.filter((i) => i.status === s).length}
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <Card className="overflow-hidden p-0">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat…
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-card/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="w-10 p-3 text-left">
                      <button
                        onClick={toggleSelectAll}
                        className="flex h-4 w-4 items-center justify-center"
                      >
                        {selected.size === filtered.length &&
                        filtered.length > 0 ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                    </th>
                    <th className="p-3 text-left font-medium">Title</th>
                    <th className="p-3 text-left font-medium">Type</th>
                    <th className="p-3 text-left font-medium">Status</th>
                    <th className="p-3 text-left font-medium">Updated</th>
                    <th className="p-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filtered.map((it) => (
                    <tr
                      key={it.id}
                      className={cn(
                        "transition-colors hover:bg-card/50",
                        openId === it.id && "bg-card/60",
                      )}
                    >
                      <td className="p-3">
                        <button
                          onClick={() => toggleSelect(it.id)}
                          className="flex h-4 w-4 items-center justify-center"
                        >
                          {selected.has(it.id) ? (
                            <CheckSquare className="h-4 w-4 text-primary" />
                          ) : (
                            <Square className="h-4 w-4 text-muted-foreground" />
                          )}
                        </button>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => setOpenId(it.id)}
                          className="text-left"
                        >
                          <div className="font-medium truncate max-w-md hover:text-primary">
                            {it.title}
                          </div>
                          <div className="text-xs text-muted-foreground capitalize">
                            {it.platform ?? "—"}
                          </div>
                        </button>
                      </td>
                      <td className="p-3 text-xs capitalize">{it.type}</td>
                      <td className="p-3">
                        <Badge variant={STATUS_META[it.status].variant}>
                          {STATUS_META[it.status].label}
                        </Badge>
                      </td>
                      <td className="p-3 text-xs text-muted-foreground">
                        {timeAgo(new Date(it.updatedAt))}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          {it.status === "review" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => transition(it.id, "revision")}
                                disabled={busyId === it.id}
                                aria-label="Reject"
                                title="Send back for revision"
                              >
                                <X className="h-3.5 w-3.5 text-danger" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => transition(it.id, "approved")}
                                disabled={busyId === it.id}
                                aria-label="Approve"
                                title="Approve"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                              </Button>
                            </>
                          )}
                          {(it.status === "draft" ||
                            it.status === "revision") && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => transition(it.id, "review")}
                              disabled={busyId === it.id}
                            >
                              Send to Review
                            </Button>
                          )}
                          {it.status === "approved" && (
                            <Button
                              size="sm"
                              onClick={() => transition(it.id, "published")}
                              disabled={busyId === it.id}
                            >
                              Publish
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setOpenId(it.id)}
                            aria-label="Open details"
                            title="Open details"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(it.id)}
                            disabled={busyId === it.id}
                            aria-label="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-2 p-12 text-center">
                  <Filter className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Belum ada item dengan filter ini.
                  </p>
                </div>
              )}
            </div>
          )}
        </Card>

        <DetailPanel
          content={opened}
          onClose={() => setOpenId(null)}
          onTransition={(s) => opened && transition(opened.id, s)}
        />
      </div>
    </div>
  );
}

function DetailPanel({
  content,
  onClose,
  onTransition,
}: {
  content: Content | null;
  onClose: () => void;
  onTransition: (s: Status) => void;
}) {
  const [comments, setComments] = useState<
    Awaited<ReturnType<typeof api.contents.listComments>>
  >([]);
  const [activity, setActivity] = useState<
    Awaited<ReturnType<typeof api.contents.activity>>
  >([]);
  const [tab, setTab] = useState<"comments" | "activity">("comments");
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!content) return;
    void Promise.all([
      api.contents.listComments(content.id).then(setComments),
      api.contents.activity(content.id).then(setActivity),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content?.id]);

  if (!content) {
    return (
      <Card className="hidden h-fit p-6 lg:block">
        <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
          <MessageSquare className="h-6 w-6" />
          <p className="text-xs">
            Pilih konten dari tabel untuk lihat detail, comments, & activity.
          </p>
        </div>
      </Card>
    );
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !content) return;
    setSubmitting(true);
    try {
      const c = await api.contents.addComment(content.id, draft.trim());
      setComments((cs) => [c, ...cs]);
      const a = await api.contents.activity(content.id);
      setActivity(a);
      setDraft("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="flex h-fit flex-col p-6">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge variant={STATUS_META[content.status].variant}>
              {STATUS_META[content.status].label}
            </Badge>
            <span className="text-xs text-muted-foreground capitalize">
              {content.type}
            </span>
          </div>
          <h3 className="mt-2 text-base font-semibold leading-tight">
            {content.title}
          </h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-4 max-h-48 overflow-auto rounded-lg border border-border/60 bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">
        {tryFormat(content.body)}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {content.status !== "review" && (
          <Button size="sm" variant="secondary" onClick={() => onTransition("review")}>
            Send to Review
          </Button>
        )}
        {content.status === "review" && (
          <>
            <Button size="sm" variant="secondary" onClick={() => onTransition("revision")}>
              <X className="h-3 w-3" /> Request revision
            </Button>
            <Button size="sm" onClick={() => onTransition("approved")}>
              <CheckCircle2 className="h-3 w-3" /> Approve
            </Button>
          </>
        )}
        {content.status === "approved" && (
          <Button size="sm" onClick={() => onTransition("published")}>
            Publish
          </Button>
        )}
      </div>

      <div className="mt-6 flex gap-1 rounded-lg border border-border/60 p-1">
        <button
          onClick={() => setTab("comments")}
          className={cn(
            "flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
            tab === "comments"
              ? "bg-background text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Comments ({comments.length})
        </button>
        <button
          onClick={() => setTab("activity")}
          className={cn(
            "flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
            tab === "activity"
              ? "bg-background text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Activity ({activity.length})
        </button>
      </div>

      {tab === "comments" && (
        <div className="mt-3">
          <form onSubmit={submitComment} className="flex gap-2">
            <Input
              placeholder="Tulis komentar atau revision note…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button size="sm" disabled={submitting || !draft.trim()}>
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          </form>

          {comments.length === 0 ? (
            <p className="mt-4 py-4 text-center text-xs text-muted-foreground">
              Belum ada komentar.
            </p>
          ) : (
            <ul className="mt-4 max-h-72 space-y-3 overflow-auto">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="rounded-lg border border-border/60 bg-background/40 p-3"
                >
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {c.authorName ?? c.authorEmail ?? "User"}
                    </span>
                    <span>{timeAgo(new Date(c.createdAt))}</span>
                  </div>
                  <p className="mt-1 text-xs">{c.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "activity" && (
        <div className="mt-3">
          {activity.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Belum ada aktivitas.
            </p>
          ) : (
            <ul className="relative max-h-80 space-y-3 overflow-auto pl-4">
              <span className="absolute left-[7px] top-1.5 bottom-1.5 w-px bg-border/60" />
              {activity.map((a) => (
                <li key={a.id} className="relative flex gap-3 pb-1">
                  <span className="absolute -left-4 mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-primary bg-background" />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium capitalize">
                        {a.type.replace("_", " ")}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        <Clock className="mr-0.5 inline h-3 w-3" />
                        {timeAgo(new Date(a.createdAt))}
                      </span>
                    </div>
                    {a.fromValue || a.toValue ? (
                      <div className="text-muted-foreground">
                        {a.fromValue && (
                          <span className="rounded bg-card px-1 font-mono text-[10px]">
                            {a.fromValue}
                          </span>
                        )}
                        {a.fromValue && a.toValue && " → "}
                        {a.toValue && (
                          <span className="rounded bg-primary/10 px-1 font-mono text-[10px] text-primary">
                            {a.toValue}
                          </span>
                        )}
                      </div>
                    ) : null}
                    {a.note && (
                      <div className="mt-0.5 text-muted-foreground">
                        {a.note}
                      </div>
                    )}
                    {a.userName && (
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        by {a.userName}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}

function tryFormat(body: string): string {
  if (!body) return "";
  // If the body is JSON (from AI Studio Save Draft), pretty print key parts
  try {
    const parsed = JSON.parse(body);
    if (parsed.variants?.[0]?.text) return parsed.variants[0].text;
    if (parsed.metaTitle) return `${parsed.metaTitle}\n\n${parsed.metaDescription ?? ""}`;
    return JSON.stringify(parsed, null, 2);
  } catch {
    return body;
  }
}
