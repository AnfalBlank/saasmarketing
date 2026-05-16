"use client";

import { useEffect, useState } from "react";
import {
  Workflow as WorkflowIcon,
  Bot,
  Brain,
  Search,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Play,
  Trash2,
  Loader2,
  Clock,
  Zap,
  Send,
  Save,
  Pencil,
  ChevronUp,
  ChevronDown,
  X,
  Check,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { api, Workflow, WorkflowRun, WorkflowStep } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

const STEP_META: Record<
  WorkflowStep["type"],
  {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    desc: string;
  }
> = {
  strategist: {
    icon: Brain,
    label: "Strategist",
    desc: "Generate ide & content pillar",
  },
  copywriter: {
    icon: Bot,
    label: "Copywriter",
    desc: "Caption, hook, dan CTA on-brand",
  },
  seo: {
    icon: Search,
    label: "SEO",
    desc: "Keyword cluster & meta data",
  },
  reviewer: {
    icon: ShieldCheck,
    label: "Reviewer",
    desc: "Cek tone, rules, repetisi",
  },
  publish: {
    icon: CheckCircle2,
    label: "Publish",
    desc: "Final marker, kirim ke approval",
  },
};

const STEP_TYPES: WorkflowStep["type"][] = [
  "strategist",
  "copywriter",
  "seo",
  "reviewer",
  "publish",
];

export default function WorkflowPage() {
  const [list, setList] = useState<Workflow[]>([]);
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [selected, setSelected] = useState<Workflow | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<{
    name: string;
    description: string;
    steps: WorkflowStep[];
  } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [w, r] = await Promise.all([
        api.workflows.list(),
        api.workflows.runs(10),
      ]);
      setList(w);
      setRuns(r);
      if (!selected || !w.find((x) => x.id === selected.id)) {
        setSelected(w[0] ?? null);
      } else {
        // refresh selected from new list
        setSelected(w.find((x) => x.id === selected.id) ?? null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEdit(wf: Workflow | null) {
    if (!wf) {
      setDraft({
        name: "New Workflow",
        description: "",
        steps: [{ type: "strategist" }, { type: "copywriter" }],
      });
    } else {
      setDraft({
        name: wf.name,
        description: wf.description ?? "",
        steps: [...wf.steps],
      });
    }
    setEditing(true);
  }

  async function saveDraft() {
    if (!draft) return;
    if (draft.steps.length === 0) {
      alert("Workflow harus punya minimal 1 step");
      return;
    }
    setBusy("save");
    try {
      let saved: Workflow;
      if (selected && editing) {
        saved = await api.workflows.update(selected.id, {
          name: draft.name,
          description: draft.description,
          steps: draft.steps,
        });
      } else {
        saved = await api.workflows.create({
          name: draft.name,
          description: draft.description,
          steps: draft.steps,
        });
      }
      setEditing(false);
      setDraft(null);
      // load() will refresh selected by id; pre-set to saved so the UI updates
      // before the network round-trip completes.
      setSelected(saved);
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function run() {
    if (!selected) return;
    setBusy("run");
    try {
      await api.workflows.run(selected.id, {
        topic: topic.trim() || "produk Anda",
      });
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus workflow?")) return;
    setBusy("rm-" + id);
    try {
      await api.workflows.remove(id);
      if (selected?.id === id) setSelected(null);
      await load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Workflows"
        description="Multi-agent orchestration: rancang pipeline strategist → copy → SEO → review."
        actions={
          <div className="flex gap-2">
            {selected && !editing && (
              <Button variant="secondary" onClick={() => startEdit(selected)}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            )}
            <Button
              onClick={() => startEdit(null)}
              disabled={busy !== null}
            >
              <Plus className="h-4 w-4" />
              New
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : list.length === 0 && !editing ? (
        <Card className="p-12 text-center">
          <WorkflowIcon className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            Belum ada workflow.
          </p>
          <Button className="mt-4" onClick={() => startEdit(null)}>
            <Plus className="h-4 w-4" />
            Create your first workflow
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-3 lg:col-span-1 lg:h-fit">
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workflows
            </div>
            <ul className="mt-2 space-y-1">
              {list.map((wf) => (
                <li key={wf.id}>
                  <div
                    className={`flex w-full items-center justify-between gap-2 rounded-md text-sm transition-colors ${
                      selected?.id === wf.id
                        ? "bg-primary/10 text-foreground"
                        : "text-muted-foreground hover:bg-card hover:text-foreground"
                    }`}
                  >
                    <button
                      onClick={() => {
                        setSelected(wf);
                        setEditing(false);
                      }}
                      className="min-w-0 flex-1 truncate px-3 py-2 text-left"
                    >
                      <span className="block truncate font-medium">
                        {wf.name}
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        {wf.steps.length} steps
                      </span>
                    </button>
                    <button
                      onClick={() => void remove(wf.id)}
                      disabled={busy === "rm-" + wf.id}
                      aria-label="Delete workflow"
                      className="mr-2 shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {editing && draft ? (
              <BuilderCard
                draft={draft}
                setDraft={setDraft}
                onSave={saveDraft}
                onCancel={() => {
                  setEditing(false);
                  setDraft(null);
                }}
                saving={busy === "save"}
              />
            ) : selected ? (
              <Card className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold">{selected.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {selected.description || "—"}
                    </p>
                  </div>
                </div>

                <StepChain steps={selected.steps} />

                <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto]">
                  <div className="space-y-2">
                    <Label>Topik untuk run</Label>
                    <Input
                      placeholder="Launching parfum unisex Ramadhan"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button onClick={run} disabled={busy === "run"} size="lg">
                      {busy === "run" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                      Run
                    </Button>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
                  <Zap className="h-4 w-4 text-primary" />
                  <span className="text-muted-foreground">
                    Brand Brain context aktif. Setiap step inject tone & rules,
                    output step sebelumnya jadi input step berikutnya.
                  </span>
                </div>
              </Card>
            ) : (
              <Card className="p-12 text-center">
                <p className="text-sm text-muted-foreground">
                  Pilih workflow dari kiri atau buat baru.
                </p>
              </Card>
            )}

            <Card className="p-6">
              <h3 className="text-base font-semibold">Recent Runs</h3>
              <p className="text-xs text-muted-foreground">
                Riwayat eksekusi (real AI calls)
              </p>

              {runs.length === 0 ? (
                <div className="mt-6 flex flex-col items-center gap-2 py-8 text-center">
                  <Send className="h-6 w-6 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    Belum ada run. Jalankan workflow untuk melihat hasilnya.
                  </p>
                </div>
              ) : (
                <ul className="mt-6 space-y-3">
                  {runs.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-lg border border-border/60 bg-background/40 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">
                            {r.workflowName}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {timeAgo(new Date(r.createdAt))}
                            <span>·</span>
                            {(r.durationMs / 1000).toFixed(2)}s
                          </div>
                        </div>
                        <Badge
                          variant={
                            r.status === "success" ? "success" : "danger"
                          }
                        >
                          {r.status}
                        </Badge>
                      </div>
                      {r.steps?.length > 0 && (
                        <ul className="mt-3 space-y-1.5 text-xs">
                          {r.steps.map((s, i) => {
                            const meta =
                              STEP_META[s.type as WorkflowStep["type"]];
                            const Icon = meta?.icon;
                            return (
                              <li
                                key={i}
                                className="flex gap-2 rounded-md border border-border/40 bg-card/40 p-2"
                              >
                                <span
                                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                                    s.status === "success"
                                      ? "bg-success/15 text-success"
                                      : "bg-danger/15 text-danger"
                                  }`}
                                >
                                  {Icon ? (
                                    <Icon className="h-3 w-3" />
                                  ) : (
                                    <span className="text-[9px]">·</span>
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium capitalize text-foreground">
                                      {meta?.label ?? s.type}
                                    </span>
                                    <span className="shrink-0 text-[10px] text-muted-foreground">
                                      {(s.durationMs / 1000).toFixed(1)}s
                                    </span>
                                  </div>
                                  {s.summary ? (
                                    <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-muted-foreground">
                                      {s.summary}
                                    </p>
                                  ) : null}
                                  {s.error ? (
                                    <p className="mt-0.5 text-[10px] text-danger">
                                      {s.error}
                                    </p>
                                  ) : null}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

/* ────────────── Step chain (read-only, with arrows) ────────────── */
function StepChain({ steps }: { steps: WorkflowStep[] }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      {steps.map((s, i) => {
        const meta = STEP_META[s.type];
        const Icon = meta?.icon ?? Bot;
        return (
          <div key={i} className="flex items-center gap-1">
            <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-card/60 px-3 py-2">
              <Icon className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium">
                {meta?.label ?? s.type}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span className="text-muted-foreground">→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ────────────── Visual builder ────────────── */
function BuilderCard({
  draft,
  setDraft,
  onSave,
  onCancel,
  saving,
}: {
  draft: { name: string; description: string; steps: WorkflowStep[] };
  setDraft: (
    d: { name: string; description: string; steps: WorkflowStep[] } | null,
  ) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  function setName(v: string) {
    setDraft({ ...draft, name: v });
  }
  function setDescription(v: string) {
    setDraft({ ...draft, description: v });
  }
  function addStep(type: WorkflowStep["type"]) {
    setDraft({ ...draft, steps: [...draft.steps, { type }] });
  }
  function removeStep(idx: number) {
    setDraft({
      ...draft,
      steps: draft.steps.filter((_, i) => i !== idx),
    });
  }
  function moveStep(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= draft.steps.length) return;
    const next = [...draft.steps];
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft({ ...draft, steps: next });
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">Workflow Builder</h3>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel}>
            <X className="h-4 w-4" />
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving || draft.steps.length === 0}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Name</Label>
          <Input
            value={draft.name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Content Production Pipeline"
          />
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <Input
            value={draft.description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Strategist → Copy → Review"
          />
        </div>
      </div>

      <div className="mt-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Steps ({draft.steps.length})
        </div>

        {draft.steps.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-border/60 bg-background/40 p-6 text-center text-xs text-muted-foreground">
            Belum ada step. Tambahkan dari panel di bawah.
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {draft.steps.map((s, i) => {
              const meta = STEP_META[s.type];
              const Icon = meta?.icon ?? Bot;
              return (
                <li
                  key={i}
                  className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                    {i + 1}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">
                      {meta?.label ?? s.type}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {meta?.desc}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => moveStep(i, -1)}
                      disabled={i === 0}
                      aria-label="Move up"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === draft.steps.length - 1}
                      aria-label="Move down"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeStep(i)}
                      aria-label="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Add step
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {STEP_TYPES.map((t) => {
              const meta = STEP_META[t];
              const Icon = meta.icon;
              return (
                <button
                  key={t}
                  onClick={() => addStep(t)}
                  className="group flex items-start gap-3 rounded-lg border border-border/60 bg-card/40 p-3 text-left transition-all hover:border-primary/40 hover:bg-card/60"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{meta.label}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {meta.desc}
                    </div>
                  </div>
                  <Plus className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-muted-foreground">
        <Check className="mr-2 inline h-3.5 w-3.5 text-primary" />
        Tip: urutan step penting. Strategist sebaiknya pertama (jadi konteks
        untuk Copywriter). Reviewer di akhir sebelum Publish.
      </div>
    </Card>
  );
}
