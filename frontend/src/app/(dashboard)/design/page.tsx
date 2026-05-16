"use client";

import { useEffect, useState } from "react";
import { Wand2, Trash2, Loader2, Plus } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { api, ImageGen } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

export default function DesignPage() {
  const [list, setList] = useState<ImageGen[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState("1:1");
  const [style, setStyle] = useState("Brand default");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const r = await api.images.list(30);
      setList(r);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function generate() {
    if (!prompt.trim()) return;
    setError(null);
    setBusy("gen");
    try {
      await api.images.generate({ prompt, aspect, style });
      setPrompt("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal generate");
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy("rm-" + id);
    try {
      await api.images.remove(id);
      await load();
    } finally {
      setBusy(null);
    }
  }

  const swatches = [
    "from-primary to-accent",
    "from-secondary to-primary",
    "from-accent to-warning",
    "from-primary via-secondary to-accent",
    "from-success to-secondary",
    "from-accent to-primary",
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Image & Design"
        description="Generate design brief untuk visual on-brand. Image generation real coming soon."
        actions={
          <Badge variant="default">
            <Wand2 className="h-3 w-3" />
            Brand Brain Active
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <h3 className="text-base font-semibold">New design brief</h3>
          <p className="text-xs text-muted-foreground">
            Brief disimpan dengan context brand. Saat integrasi image API,
            brief ini langsung jadi prompt.
          </p>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Prompt / Brief</Label>
              <Textarea
                rows={5}
                placeholder="Contoh: Visual untuk launching parfum Ramadhan, mood luxury minimalis, palette emas dan navy."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Aspect</Label>
                <Select value={aspect} onChange={(e) => setAspect(e.target.value)}>
                  <option value="1:1">1:1 (Feed)</option>
                  <option value="4:5">4:5 (Portrait)</option>
                  <option value="9:16">9:16 (Story/Reel)</option>
                  <option value="16:9">16:9 (Landscape)</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Style</Label>
                <Select value={style} onChange={(e) => setStyle(e.target.value)}>
                  <option>Brand default</option>
                  <option>Minimalist</option>
                  <option>Editorial</option>
                  <option>Cinematic</option>
                </Select>
              </div>
            </div>

            {error && (
              <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              onClick={generate}
              disabled={busy === "gen" || !prompt.trim()}
            >
              {busy === "gen" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              Save brief
            </Button>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Recent Briefs</h3>
              <p className="text-xs text-muted-foreground">
                {list.length} brief tersimpan
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={load}>
              <Plus className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : list.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 py-12 text-center">
              <Wand2 className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada brief. Buat dari panel kiri.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((it, i) => (
                <div
                  key={it.id}
                  className="group relative overflow-hidden rounded-xl border border-border/60"
                >
                  <div
                    className={`aspect-[4/5] bg-gradient-to-br ${swatches[i % swatches.length]}`}
                  />
                  <div className="absolute inset-0 bg-noise opacity-30" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                    <div className="line-clamp-2 text-xs font-medium text-white">
                      {it.prompt}
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-[10px] text-white/70">
                        {it.aspect} · {timeAgo(new Date(it.createdAt))}
                      </span>
                      <button
                        onClick={() => remove(it.id)}
                        disabled={busy === "rm-" + it.id}
                        className="rounded p-1 text-white/70 opacity-0 transition-opacity hover:text-white hover:bg-white/10 group-hover:opacity-100"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
