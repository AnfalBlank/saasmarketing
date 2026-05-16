"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Brain,
  Palette,
  FileText,
  Hash,
  Plus,
  Trash2,
  Loader2,
  Save,
  Check,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useBrandStore } from "@/stores/brand-store";
import { Brand, KnowledgeDoc, api } from "@/lib/api";

const TABS = [
  { key: "profile", label: "Profile", icon: Brain },
  { key: "assets", label: "Assets", icon: Palette },
  { key: "knowledge", label: "Knowledge Base", icon: FileText },
  { key: "rules", label: "AI Rules", icon: Hash },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function BrandBrainPage() {
  const [tab, setTab] = useState<TabKey>("profile");
  const { current, brands, fetchAll, update, loading } = useBrandStore();
  const [draft, setDraft] = useState<Partial<Brand> | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    if (brands.length === 0) void fetchAll();
  }, [brands.length, fetchAll]);

  useEffect(() => {
    if (current && !draft) setDraft({ ...current });
  }, [current, draft]);

  function patch<K extends keyof Brand>(key: K, value: Brand[K]) {
    setDraft((d) => ({ ...(d ?? {}), [key]: value }));
  }

  async function save() {
    if (!current || !draft) return;
    setSaving(true);
    try {
      await update(current.id, draft);
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 1800);
    } finally {
      setSaving(false);
    }
  }

  if (loading || !draft) {
    return (
      <div className="flex flex-1 items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand Brain"
        description="Pusat identitas brand. Setiap AI generation akan menggunakan konfigurasi ini secara otomatis."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="success">
              {current ? `Active · ${current.name}` : "Active"}
            </Badge>
            <Button onClick={save} disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : savedAt ? (
                <Check className="h-4 w-4" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving…" : savedAt ? "Saved" : "Save changes"}
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex flex-1 min-w-[140px] items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all",
                isActive
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "profile" && <ProfileTab draft={draft} patch={patch} />}
      {tab === "assets" && <AssetsTab />}
      {tab === "knowledge" && <KnowledgeTab />}
      {tab === "rules" && <RulesTab draft={draft} patch={patch} />}
    </div>
  );
}

function ProfileTab({
  draft,
  patch,
}: {
  draft: Partial<Brand>;
  patch: <K extends keyof Brand>(k: K, v: Brand[K]) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-6 lg:col-span-2">
        <h3 className="text-base font-semibold">Brand Profile</h3>
        <p className="text-xs text-muted-foreground">
          Informasi inti yang membentuk persona brand Anda.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Brand name</Label>
            <Input
              value={draft.name ?? ""}
              onChange={(e) => patch("name", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Industry</Label>
            <Input
              value={draft.industry ?? ""}
              onChange={(e) => patch("industry", e.target.value)}
              placeholder="Parfum / Fragrance"
            />
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label>Brand description</Label>
            <Textarea
              rows={3}
              value={draft.description ?? ""}
              onChange={(e) => patch("description", e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label>Target audience</Label>
            <Textarea
              rows={2}
              value={draft.targetAudience ?? ""}
              onChange={(e) => patch("targetAudience", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Tone of voice</Label>
            <Select
              value={draft.toneOfVoice ?? ""}
              onChange={(e) => patch("toneOfVoice", e.target.value)}
            >
              <option value="">Select tone</option>
              <option value="Luxury Modern">Luxury Modern</option>
              <option value="Friendly Casual">Friendly Casual</option>
              <option value="Bold Confident">Bold Confident</option>
              <option value="Playful">Playful</option>
              <option value="Formal Professional">Formal Professional</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>CTA style</Label>
            <Select
              value={draft.ctaStyle ?? ""}
              onChange={(e) => patch("ctaStyle", e.target.value)}
            >
              <option value="">Select style</option>
              <option value="Soft suggestive">Soft suggestive</option>
              <option value="Direct actionable">Direct actionable</option>
              <option value="Urgency / FOMO">Urgency / FOMO</option>
            </Select>
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label>Writing style</Label>
            <Textarea
              rows={2}
              value={draft.writingStyle ?? ""}
              onChange={(e) => patch("writingStyle", e.target.value)}
            />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-base font-semibold">Forbidden & Preferred</h3>
        <p className="text-xs text-muted-foreground">
          AI akan menghindari atau memprioritaskan kata-kata berikut.
        </p>

        <div className="mt-6 space-y-4">
          <TagInput
            label="Forbidden words"
            tone="danger"
            values={draft.forbiddenWords ?? []}
            onChange={(v) => patch("forbiddenWords", v)}
            placeholder="Tambah kata…"
          />
          <TagInput
            label="Preferred hashtags"
            tone="primary"
            values={draft.preferredHashtags ?? []}
            onChange={(v) => patch("preferredHashtags", v)}
            placeholder="#Tag"
          />
        </div>
      </Card>
    </div>
  );
}

function TagInput({
  label,
  values,
  onChange,
  tone,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  tone: "danger" | "primary";
  placeholder?: string;
}) {
  const [input, setInput] = useState("");
  const tagClass =
    tone === "danger"
      ? "bg-danger/10 text-danger"
      : "bg-primary/10 text-primary";

  function add() {
    const v = input.trim();
    if (!v) return;
    if (!values.includes(v)) onChange([...values, v]);
    setInput("");
  }
  function remove(t: string) {
    onChange(values.filter((x) => x !== t));
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-input/40 p-2 min-h-[44px]">
        {values.map((w) => (
          <span
            key={w}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs ${tagClass}`}
          >
            {w}
            <button onClick={() => remove(w)} aria-label={`Remove ${w}`}>
              <Trash2 className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={placeholder ?? "Tambah…"}
          className="min-w-[100px] flex-1 bg-transparent px-1 text-xs outline-none"
        />
      </div>
    </div>
  );
}

function AssetsTab() {
  const { current, update } = useBrandStore();
  const [colors, setColors] = useState<{ name: string; hex: string }[]>(
    current?.brandColors?.length
      ? current.brandColors
      : [
          { name: "Primary", hex: "#8B5CF6" },
          { name: "Secondary", hex: "#38BDF8" },
          { name: "Accent", hex: "#EC4899" },
        ],
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  async function saveColors() {
    if (!current) return;
    setBusy("colors");
    try {
      await update(current.id, { brandColors: colors });
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 1500);
    } finally {
      setBusy(null);
    }
  }

  async function uploadLogo(
    e: React.ChangeEvent<HTMLInputElement>,
    variant: "light" | "dark",
  ) {
    const file = e.target.files?.[0];
    if (!file || !current) return;
    if (file.size > 1_000_000) {
      alert("Ukuran maksimum 1 MB");
      return;
    }
    setBusy(variant);
    try {
      const dataUrl = await fileToDataUrl(file);
      const updated = await api.brandLogo(current.id, dataUrl, variant);
      // Update local store with new brand
      const { fetchAll } = useBrandStore.getState();
      await fetchAll();
      void updated;
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <h3 className="text-base font-semibold">Logo & Visual</h3>
        <p className="text-xs text-muted-foreground">
          Upload logo (PNG/SVG, max 1 MB).
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <LogoSlot
            label="Logo (light)"
            url={current?.logoUrl}
            busy={busy === "light"}
            onChange={(e) => uploadLogo(e, "light")}
          />
          <LogoSlot
            label="Logo (dark)"
            url={current?.logoDarkUrl}
            busy={busy === "dark"}
            onChange={(e) => uploadLogo(e, "dark")}
          />
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Brand Colors</h3>
          <Button
            size="sm"
            onClick={saveColors}
            disabled={busy === "colors"}
          >
            {busy === "colors" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : savedAt ? (
              <Check className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savedAt ? "Saved" : "Save colors"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Palette warna utama brand Anda.
        </p>
        <div className="mt-6 space-y-3">
          {colors.map((c, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
            >
              <input
                type="color"
                value={c.hex}
                onChange={(e) =>
                  setColors((cs) =>
                    cs.map((x, idx) =>
                      idx === i ? { ...x, hex: e.target.value } : x,
                    ),
                  )
                }
                className="h-9 w-9 cursor-pointer rounded-md border border-border/60 bg-transparent"
              />
              <div className="flex-1">
                <Input
                  value={c.name}
                  onChange={(e) =>
                    setColors((cs) =>
                      cs.map((x, idx) =>
                        idx === i ? { ...x, name: e.target.value } : x,
                      ),
                    )
                  }
                  className="border-0 bg-transparent text-sm font-medium px-0 focus-visible:ring-0"
                />
                <div className="text-xs text-muted-foreground font-mono">
                  {c.hex}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setColors((cs) => cs.filter((_, idx) => idx !== i))
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setColors((cs) => [
                ...cs,
                { name: "New", hex: "#888888" },
              ])
            }
            className="w-full"
          >
            <Plus className="h-3.5 w-3.5" />
            Add color
          </Button>
        </div>
      </Card>
    </div>
  );
}

function LogoSlot({
  label,
  url,
  busy,
  onChange,
}: {
  label: string;
  url?: string | null;
  busy: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="cursor-pointer rounded-xl border border-dashed border-border/80 bg-background/40 p-6 text-center transition-colors hover:border-primary/40">
      {url ? (
        <img
          src={url}
          alt={label}
          className="mx-auto h-16 w-16 object-contain"
        />
      ) : busy ? (
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
      ) : (
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Plus className="h-4 w-4" />
        </div>
      )}
      <div className="mt-2 text-xs font-medium">{label}</div>
      <div className="text-[10px] text-muted-foreground">
        PNG, SVG · max 1MB
      </div>
      <input
        type="file"
        accept="image/png,image/svg+xml,image/jpeg,image/webp"
        className="hidden"
        onChange={onChange}
      />
    </label>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

function KnowledgeTab() {
  const { current } = useBrandStore();
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [textName, setTextName] = useState("");
  const [textContent, setTextContent] = useState("");

  const load = useCallback(async () => {
    if (!current) return;
    setLoading(true);
    try {
      const r = await api.knowledge.list(current.id);
      setDocs(r);
    } finally {
      setLoading(false);
    }
  }, [current]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addUrl() {
    if (!url.trim() || !current) return;
    setBusy("url");
    try {
      await api.knowledge.addUrl({ url: url.trim(), brandId: current.id });
      setUrl("");
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function addText() {
    if (!textName.trim() || !textContent.trim() || !current) return;
    setBusy("text");
    try {
      await api.knowledge.create({
        type: "text",
        name: textName.trim(),
        content: textContent.trim(),
        brandId: current.id,
        sizeBytes: textContent.length,
      });
      setTextName("");
      setTextContent("");
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus dokumen?")) return;
    setBusy("rm-" + id);
    try {
      await api.knowledge.remove(id);
      await load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-6 lg:col-span-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold">Knowledge Base</h3>
            <p className="text-xs text-muted-foreground">
              Dokumen, URL, dan teks yang dipakai sebagai context AI.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-6 flex items-center justify-center py-8">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : docs.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/60 bg-background/40 p-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada knowledge. Tambah URL atau teks dari panel kanan.
            </p>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-border/60">
            {docs.map((d) => (
              <li
                key={d.id}
                className="flex items-center gap-3 py-3 first:pt-0"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-card text-primary">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{d.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {d.type.toUpperCase()} · {d.status}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(d.id)}
                  disabled={busy === "rm-" + d.id}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="text-base font-semibold">Tambah Knowledge</h3>
        <p className="text-xs text-muted-foreground">
          Index URL atau paste teks untuk dipakai context AI.
        </p>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label>URL website</Label>
            <Input
              placeholder="https://yourbrand.com/about"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <Button
              className="w-full"
              variant="secondary"
              onClick={addUrl}
              disabled={busy === "url" || !url.trim()}
            >
              {busy === "url" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Index URL
            </Button>
          </div>

          <div className="border-t border-border/40 pt-4 space-y-2">
            <Label>Atau paste teks</Label>
            <Input
              placeholder="Nama dokumen"
              value={textName}
              onChange={(e) => setTextName(e.target.value)}
            />
            <Textarea
              rows={4}
              placeholder="Brand story, SOP, FAQ, dll…"
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
            />
            <Button
              className="w-full"
              onClick={addText}
              disabled={busy === "text" || !textName.trim() || !textContent.trim()}
            >
              {busy === "text" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Tambah teks
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function RulesTab({
  draft,
  patch,
}: {
  draft: Partial<Brand>;
  patch: <K extends keyof Brand>(k: K, v: Brand[K]) => void;
}) {
  const rules = draft.rules ?? [];
  const [input, setInput] = useState("");

  function add() {
    const v = input.trim();
    if (!v) return;
    patch("rules", [...rules, v]);
    setInput("");
  }
  function remove(idx: number) {
    patch(
      "rules",
      rules.filter((_, i) => i !== idx),
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold">AI Rules</h3>
          <p className="text-xs text-muted-foreground">
            Aturan yang harus dipatuhi oleh seluruh AI generator.
          </p>
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Contoh: hindari hard selling — gunakan storytelling"
        />
        <Button onClick={add}>
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </div>

      <ul className="mt-6 space-y-2">
        {rules.length === 0 && (
          <li className="rounded-lg border border-dashed border-border/60 bg-background/40 p-6 text-center text-xs text-muted-foreground">
            Belum ada rule. Tambahkan untuk membentuk perilaku AI.
          </li>
        )}
        {rules.map((r, i) => (
          <li
            key={i}
            className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
              {i + 1}
            </span>
            <span className="flex-1 text-sm">{r}</span>
            <Button variant="ghost" size="icon" onClick={() => remove(i)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
