"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Lightbulb,
  Film,
  Search,
  LayoutTemplate,
  GalleryHorizontal,
  Wand2,
  Copy,
  RefreshCw,
  Loader2,
  Save,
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
import { useGenerationStore } from "@/stores/generation-store";
import { useBrandStore } from "@/stores/brand-store";
import { useUsageStore } from "@/components/dashboard/sidebar";
import { api, GenerateInput, Tool } from "@/lib/api";

const TOOLS: {
  key: Tool;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "caption", label: "Caption Generator", desc: "IG, TikTok, FB, LinkedIn", icon: Sparkles },
  { key: "ideas", label: "Content Ideas", desc: "30-day plan & hooks", icon: Lightbulb },
  { key: "script", label: "Script Generator", desc: "Reels, ads, voice over", icon: Film },
  { key: "seo", label: "SEO Generator", desc: "Article, meta, schema", icon: Search },
  { key: "landing", label: "Landing Page", desc: "Hero, USP, FAQ, CTA", icon: LayoutTemplate },
  { key: "carousel", label: "Carousel", desc: "Slide & design brief", icon: GalleryHorizontal },
];

interface FormState {
  topic: string;
  platform: string;
  goal: string;
  tone: string;
  cta: string;
  duration: string;
  count: string;
  format: string;
  brief: string;
  audience: string;
}

const initialState: FormState = {
  topic: "",
  platform: "instagram",
  goal: "engagement",
  tone: "",
  cta: "",
  duration: "30",
  count: "10",
  format: "Mixed",
  brief: "",
  audience: "",
};

export default function AIStudioPage() {
  const [tool, setTool] = useState<Tool>("caption");
  const [form, setForm] = useState<FormState>(initialState);
  const { brands, current, fetchAll } = useBrandStore();
  const { isGenerating, current: result, error, generate } = useGenerationStore();
  const refreshUsage = useUsageStore((s) => s.fetch);

  useEffect(() => {
    if (brands.length === 0) void fetchAll();
  }, [brands.length, fetchAll]);

  function update<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function handleGenerate() {
    if (!form.topic.trim()) return;
    const input: GenerateInput = {
      tool,
      topic: form.topic,
      brandId: current?.id,
      platform: form.platform,
      goal: form.goal,
      tone: form.tone || undefined,
      cta: form.cta || undefined,
      duration: form.duration,
      count: form.count,
      format: form.format,
      brief: form.brief || undefined,
      audience: form.audience || undefined,
    };
    await generate(input);
    void refreshUsage();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Studio"
        description="Generate konten on-brand pakai AI yang sudah memahami Brand Brain Anda."
        actions={
          <Badge variant="default">
            <Wand2 className="h-3 w-3" />
            {current ? `Brand: ${current.name}` : "Brand Brain Active"}
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <ToolList active={tool} onSelect={setTool} />
        <div className="grid gap-6 lg:grid-cols-2">
          <ToolForm
            tool={tool}
            form={form}
            update={update}
            onGenerate={handleGenerate}
            isGenerating={isGenerating}
            error={error}
          />
          <ToolResults
            tool={tool}
            isGenerating={isGenerating}
            result={result?.data}
            usage={result?.usage}
            model={result?.model}
            generationId={result?.id}
            onRegenerate={handleGenerate}
            form={form}
          />
        </div>
      </div>
    </div>
  );
}

function ToolList({
  active,
  onSelect,
}: {
  active: Tool;
  onSelect: (k: Tool) => void;
}) {
  return (
    <Card className="p-3 lg:sticky lg:top-20 lg:h-fit">
      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Generators
      </div>
      <ul className="mt-2 space-y-1">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const isActive = active === t.key;
          return (
            <li key={t.key}>
              <button
                onClick={() => onSelect(t.key)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-all",
                  isActive
                    ? "bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:bg-card hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{t.label}</div>
                  <div className="text-xs text-muted-foreground">{t.desc}</div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ToolForm({
  tool,
  form,
  update,
  onGenerate,
  isGenerating,
  error,
}: {
  tool: Tool;
  form: FormState;
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  error: string | null;
}) {
  const meta = TOOLS.find((t) => t.key === tool)!;
  return (
    <Card className="p-6">
      <div className="text-sm font-semibold">{meta.label}</div>
      <p className="mt-1 text-xs text-muted-foreground">
        Lengkapi input. Brand Brain akan memberikan tone & context otomatis.
      </p>

      <div className="mt-6 space-y-4">
        {tool === "caption" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Platform">
                <Select value={form.platform} onChange={(e) => update("platform", e.target.value)}>
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="facebook">Facebook</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="threads">Threads</option>
                  <option value="twitter">Twitter / X</option>
                </Select>
              </Field>
              <Field label="Goal">
                <Select value={form.goal} onChange={(e) => update("goal", e.target.value)}>
                  <option value="awareness">Awareness</option>
                  <option value="engagement">Engagement</option>
                  <option value="conversion">Conversion</option>
                  <option value="launching">Launching</option>
                </Select>
              </Field>
            </div>
            <Field label="Topik konten">
              <Textarea
                placeholder="Contoh: Launching koleksi parfum unisex edisi Ramadhan."
                value={form.topic}
                onChange={(e) => update("topic", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tone (override)">
                <Input
                  placeholder="Default brand tone"
                  value={form.tone}
                  onChange={(e) => update("tone", e.target.value)}
                />
              </Field>
              <Field label="CTA">
                <Input
                  placeholder="Cek bio sekarang"
                  value={form.cta}
                  onChange={(e) => update("cta", e.target.value)}
                />
              </Field>
            </div>
          </>
        )}

        {tool === "ideas" && (
          <>
            <Field label="Niche / Industri">
              <Input
                placeholder="Parfum lokal premium"
                value={form.topic}
                onChange={(e) => update("topic", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah ide">
                <Select value={form.count} onChange={(e) => update("count", e.target.value)}>
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="30">30 (1 bulan)</option>
                </Select>
              </Field>
              <Field label="Format">
                <Select value={form.format} onChange={(e) => update("format", e.target.value)}>
                  <option value="Mixed">Mixed</option>
                  <option value="Reels">Reels only</option>
                  <option value="Carousel">Carousel only</option>
                </Select>
              </Field>
            </div>
            <Field label="Goal kampanye">
              <Textarea
                placeholder="Contoh: meningkatkan awareness koleksi baru."
                value={form.goal}
                onChange={(e) => update("goal", e.target.value)}
              />
            </Field>
          </>
        )}

        {tool === "script" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipe">
                <Select value={form.platform} onChange={(e) => update("platform", e.target.value)}>
                  <option value="reels">Reels Script</option>
                  <option value="tiktok">TikTok Script</option>
                  <option value="ads">Ads Script</option>
                  <option value="ugc">UGC Script</option>
                  <option value="vo">Voice Over</option>
                </Select>
              </Field>
              <Field label="Durasi">
                <Select value={form.duration} onChange={(e) => update("duration", e.target.value)}>
                  <option value="15">15 detik</option>
                  <option value="30">30 detik</option>
                  <option value="60">60 detik</option>
                  <option value="90">90 detik</option>
                </Select>
              </Field>
            </div>
            <Field label="Topik">
              <Textarea
                placeholder="Hook untuk produk parfum unisex."
                value={form.topic}
                onChange={(e) => update("topic", e.target.value)}
              />
            </Field>
          </>
        )}

        {tool === "seo" && (
          <>
            <Field label="Target keyword">
              <Input
                placeholder="parfum unisex terbaik"
                value={form.topic}
                onChange={(e) => update("topic", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipe output">
                <Select value={form.format} onChange={(e) => update("format", e.target.value)}>
                  <option value="Article">SEO Article</option>
                  <option value="Meta Title">Meta Title</option>
                  <option value="Meta Description">Meta Description</option>
                  <option value="Schema Markup">Schema Markup</option>
                  <option value="Keyword Cluster">Keyword Cluster</option>
                </Select>
              </Field>
              <Field label="Panjang">
                <Select value={form.duration} onChange={(e) => update("duration", e.target.value)}>
                  <option value="Short">Short (~500w)</option>
                  <option value="Medium">Medium (~1000w)</option>
                  <option value="Long">Long (~2000w)</option>
                </Select>
              </Field>
            </div>
            <Field label="Brief">
              <Textarea
                placeholder="Audience target, sudut pandang, referensi."
                value={form.brief}
                onChange={(e) => update("brief", e.target.value)}
              />
            </Field>
          </>
        )}

        {tool === "landing" && (
          <>
            <Field label="Nama produk / kampanye">
              <Input
                placeholder="Manggala Parfum — Ramadhan Edition"
                value={form.topic}
                onChange={(e) => update("topic", e.target.value)}
              />
            </Field>
            <Field label="USP utama">
              <Textarea
                placeholder="Apa pembeda utama produk Anda?"
                value={form.brief}
                onChange={(e) => update("brief", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Audience">
                <Input
                  placeholder="Wanita 25-40, urban professional"
                  value={form.audience}
                  onChange={(e) => update("audience", e.target.value)}
                />
              </Field>
              <Field label="CTA utama">
                <Input
                  placeholder="Pesan sekarang"
                  value={form.cta}
                  onChange={(e) => update("cta", e.target.value)}
                />
              </Field>
            </div>
          </>
        )}

        {tool === "carousel" && (
          <>
            <Field label="Topik carousel">
              <Input
                placeholder="5 prinsip branding untuk UMKM 2025"
                value={form.topic}
                onChange={(e) => update("topic", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah slide">
                <Select value={form.count} onChange={(e) => update("count", e.target.value)}>
                  <option value="5">5</option>
                  <option value="7">7</option>
                  <option value="10">10</option>
                </Select>
              </Field>
              <Field label="Platform">
                <Select value={form.platform} onChange={(e) => update("platform", e.target.value)}>
                  <option value="instagram">Instagram</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="facebook">Facebook</option>
                </Select>
              </Field>
            </div>
            <Field label="Pesan utama">
              <Textarea
                placeholder="Inti pesan yang mau disampaikan"
                value={form.brief}
                onChange={(e) => update("brief", e.target.value)}
              />
            </Field>
          </>
        )}

        {error && (
          <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </div>
        )}

        <Button
          size="lg"
          className="w-full"
          onClick={onGenerate}
          disabled={isGenerating || !form.topic.trim()}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate with AI
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function ToolResults({
  tool,
  isGenerating,
  result,
  usage,
  model,
  generationId,
  onRegenerate,
  form,
}: {
  tool: Tool;
  isGenerating: boolean;
  result: unknown;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  model?: string;
  generationId?: string;
  onRegenerate: () => void;
  form: FormState;
}) {
  return (
    <Card className="flex flex-col p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Hasil generation</h3>
          <p className="text-xs text-muted-foreground">
            {generationId
              ? `ID ${generationId.slice(0, 12)}… · ${model ?? "—"}`
              : "Klik Generate untuk membuat konten baru."}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRegenerate}
          disabled={isGenerating}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Regenerate
        </Button>
      </div>

      <div className="mt-4 flex-1 space-y-3">
        {isGenerating && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-24 animate-shimmer rounded-lg border border-border/60"
              />
            ))}
          </div>
        )}

        {!isGenerating && (result === undefined || result === null) && (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/60 bg-background/40 p-8 text-center">
            <Sparkles className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada hasil. Generate untuk melihat output AI.
            </p>
          </div>
        )}

        {!isGenerating && result !== undefined && result !== null && (
          <ResultRenderer tool={tool} data={result} form={form} />
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-4">
        <span className="text-xs text-muted-foreground">
          {usage
            ? `Tokens: ${usage.totalTokens} (in ${usage.promptTokens} / out ${usage.completionTokens})`
            : "Tokens: —"}
        </span>
        <div className="flex gap-2">
          <SaveDraftButton tool={tool} data={result} form={form} />
        </div>
      </div>
    </Card>
  );
}

/* ────────── Save to Drafts ────────── */
function SaveDraftButton({
  tool,
  data,
  form,
}: {
  tool: Tool;
  data: unknown;
  form: FormState;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!data) return;
    setSaving(true);
    try {
      await api.contents.create({
        type: tool,
        platform: form.platform,
        title: form.topic.slice(0, 80) || `${tool} draft`,
        body: typeof data === "string" ? data : JSON.stringify(data),
        status: "draft",
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) {
      // ignore
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={save} disabled={saving || !data}>
      <Save className="h-3.5 w-3.5" />
      {saved ? "Saved!" : saving ? "Saving…" : "Save Draft"}
    </Button>
  );
}

/* ────────── Renderer per tool ────────── */
function ResultRenderer({
  tool,
  data,
  form,
}: {
  tool: Tool;
  data: unknown;
  form: FormState;
}) {
  if (typeof data === "string") {
    return <ResultBlock text={data} tag="Output" />;
  }
  const obj = data as Record<string, unknown>;

  if (tool === "caption" && Array.isArray(obj.variants)) {
    return (
      <div className="space-y-3">
        {(obj.variants as Array<Record<string, unknown>>).map((v, i) => (
          <ResultBlock
            key={i}
            tag={(v.tag as string) ?? `Variant ${i + 1}`}
            text={(v.text as string) ?? ""}
            hashtags={(v.hashtags as string[]) ?? []}
          />
        ))}
      </div>
    );
  }

  if (tool === "ideas" && Array.isArray(obj.ideas)) {
    return (
      <div className="space-y-2">
        {(obj.ideas as Array<Record<string, unknown>>).map((it, i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
              {(it.day as number) ?? i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[10px] uppercase text-muted-foreground">
                <span>{(it.type as string) ?? "Idea"}</span>
              </div>
              <div className="text-sm font-medium">
                {(it.title as string) ?? ""}
              </div>
              {it.hook ? (
                <div className="mt-1 text-xs italic text-muted-foreground">
                  Hook: {String(it.hook)}
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tool === "script" && Array.isArray(obj.script)) {
    return (
      <div className="space-y-2">
        {(obj.script as Array<Record<string, unknown>>).map((s, i) => (
          <div
            key={i}
            className="rounded-lg border border-border/60 bg-background/40 p-3"
          >
            <Badge variant="default">{(s.segment as string) ?? `Step ${i + 1}`}</Badge>
            <div className="mt-2 text-sm">
              <span className="text-muted-foreground">VO:</span>{" "}
              {(s.voiceover as string) ?? ""}
            </div>
            {s.visual ? (
              <div className="mt-1 text-xs text-muted-foreground">
                Visual: {String(s.visual)}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    );
  }

  if (tool === "seo") {
    const metaTitle = obj.metaTitle ? String(obj.metaTitle) : null;
    const metaDescription = obj.metaDescription
      ? String(obj.metaDescription)
      : null;
    const outline = Array.isArray(obj.outline) ? (obj.outline as string[]) : null;
    const keywords = Array.isArray(obj.keywords) ? (obj.keywords as string[]) : null;
    return (
      <div className="space-y-2">
        {metaTitle ? <ResultBlock tag="Meta Title" text={metaTitle} /> : null}
        {metaDescription ? (
          <ResultBlock tag="Meta Description" text={metaDescription} />
        ) : null}
        {outline ? (
          <ResultBlock
            tag="Outline"
            text={outline.map((h, i) => `${i + 1}. ${h}`).join("\n")}
          />
        ) : null}
        {keywords ? (
          <ResultBlock tag="Keywords" text="" hashtags={keywords} />
        ) : null}
      </div>
    );
  }

  if (tool === "landing") {
    const hero = obj.hero as Record<string, string> | undefined;
    const usp = Array.isArray(obj.usp) ? (obj.usp as string[]) : null;
    const features = Array.isArray(obj.features)
      ? (obj.features as Array<Record<string, string>>)
      : null;
    const faq = Array.isArray(obj.faq)
      ? (obj.faq as Array<Record<string, string>>)
      : null;
    return (
      <div className="space-y-2">
        {hero ? (
          <ResultBlock
            tag="Hero"
            text={`${hero.headline ?? ""}\n\n${hero.subheadline ?? ""}\n\nCTA: ${
              hero.cta ?? form.cta
            }`}
          />
        ) : null}
        {usp ? (
          <ResultBlock tag="USP" text={usp.map((u) => `• ${u}`).join("\n")} />
        ) : null}
        {features ? (
          <ResultBlock
            tag="Features"
            text={features.map((f) => `• ${f.title}: ${f.desc}`).join("\n")}
          />
        ) : null}
        {faq ? (
          <ResultBlock
            tag="FAQ"
            text={faq.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n")}
          />
        ) : null}
      </div>
    );
  }

  if (tool === "carousel" && Array.isArray(obj.slides)) {
    return (
      <div className="space-y-2">
        {(obj.slides as Array<Record<string, unknown>>).map((s, i) => (
          <ResultBlock
            key={i}
            tag={`Slide ${(s.index as number) ?? i + 1} · ${(s.role as string) ?? "body"}`}
            text={(s.text as string) ?? ""}
            small={(s.design as string) ? `Design: ${s.design}` : undefined}
          />
        ))}
      </div>
    );
  }

  // Fallback: raw JSON
  return (
    <pre className="overflow-auto rounded-lg border border-border/60 bg-background/40 p-3 text-xs leading-relaxed">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

function ResultBlock({
  tag,
  text,
  hashtags,
  small,
}: {
  tag: string;
  text: string;
  hashtags?: string[];
  small?: string;
}) {
  const [copied, setCopied] = useState(false);
  function copy() {
    const v = `${text}${hashtags?.length ? "\n\n" + hashtags.join(" ") : ""}`;
    navigator.clipboard?.writeText(v);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }
  return (
    <div className="group relative rounded-lg border border-border/60 bg-background/40 p-4">
      <div className="mb-2 flex items-center justify-between">
        <Badge variant="default">{tag}</Badge>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={copy}
          aria-label="Copy"
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
      </div>
      {text && (
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {text}
        </div>
      )}
      {hashtags && hashtags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {hashtags.map((h) => (
            <span
              key={h}
              className="rounded-md bg-primary/10 px-2 py-0.5 text-xs text-primary"
            >
              {h.startsWith("#") ? h : `#${h}`}
            </span>
          ))}
        </div>
      )}
      {small && (
        <div className="mt-2 text-xs text-muted-foreground">{small}</div>
      )}
      {copied && (
        <span className="absolute right-3 top-3 rounded bg-success/15 px-2 py-0.5 text-[10px] text-success">
          Copied
        </span>
      )}
    </div>
  );
}
