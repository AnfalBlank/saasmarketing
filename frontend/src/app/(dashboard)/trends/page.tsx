"use client";

import { useState } from "react";
import {
  TrendingUp,
  Loader2,
  Sparkles,
  Hash,
  Lightbulb,
  Zap,
  ArrowUpRight,
  Target,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

type Prediction = Awaited<ReturnType<typeof api.trends.predict>>;
type Item = Prediction["predictions"][number];

const CATEGORY_META: Record<
  Item["category"],
  {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    color: string;
  }
> = {
  topic: { icon: Lightbulb, label: "Topic", color: "bg-primary/10 text-primary" },
  format: { icon: Zap, label: "Format", color: "bg-accent/10 text-accent" },
  keyword: {
    icon: Sparkles,
    label: "Keyword",
    color: "bg-secondary/10 text-secondary",
  },
  hashtag: { icon: Hash, label: "Hashtag", color: "bg-success/10 text-success" },
};

export default function TrendsPage() {
  const [niche, setNiche] = useState("");
  const [horizon, setHorizon] = useState<"1w" | "1m" | "3m">("1m");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Prediction | null>(null);

  async function predict() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.trends.predict({
        niche: niche.trim() || undefined,
        horizon,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Predict failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trend Prediction"
        description="AI memprediksi topik, format, keyword & hashtag yang akan naik di niche Anda."
      />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold">Predict trends</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            AI menggunakan brand context Anda + niche + horizon untuk forecast.
          </p>
          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Niche (opsional)</Label>
              <Input
                placeholder="Default: industri brand Anda"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Horizon</Label>
              <Select
                value={horizon}
                onChange={(e) =>
                  setHorizon(e.target.value as "1w" | "1m" | "3m")
                }
              >
                <option value="1w">1 minggu</option>
                <option value="1m">1 bulan</option>
                <option value="3m">3 bulan</option>
              </Select>
            </div>
            {error && (
              <div className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}
            <Button
              className="w-full"
              size="lg"
              onClick={predict}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {busy ? "Predicting…" : "Predict"}
            </Button>
            <p className="text-[10px] text-muted-foreground">
              💡 Hasil tergantung horizon. 1 minggu = sudah trending; 3 bulan =
              prediksi yang lebih spekulatif.
            </p>
          </div>
        </Card>

        {!result ? (
          <Card className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Klik <strong>Predict</strong> di kiri untuk dapatkan forecast.
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">
                    Predictions for{" "}
                    <span className="text-gradient">{result.niche}</span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Horizon:{" "}
                    {result.horizon === "1w"
                      ? "1 minggu"
                      : result.horizon === "1m"
                        ? "1 bulan"
                        : "3 bulan"}
                    · {result.predictions.length} predictions · generated{" "}
                    {new Date(result.generatedAt).toLocaleString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <Badge
                  variant={result.source === "ai" ? "default" : "outline"}
                >
                  {result.source === "ai" ? "AI generated" : "Heuristic"}
                </Badge>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {result.predictions.map((p, i) => (
                  <PredictionCard key={i} item={p} />
                ))}
              </div>
            </Card>

            {result.recommendedActions.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <h3 className="text-base font-semibold">
                    Recommended Actions
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Action item siap eksekusi untuk brand Anda.
                </p>
                <ul className="mt-4 space-y-2">
                  {result.recommendedActions.map((a, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                        {i + 1}
                      </span>
                      <span className="text-sm">{a}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PredictionCard({ item }: { item: Item }) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;
  const intensity =
    item.rising >= 75
      ? "border-primary/40"
      : item.rising >= 50
        ? "border-secondary/40"
        : "border-border/60";

  return (
    <div
      className={cn(
        "rounded-lg border bg-background/40 p-4 transition-all",
        intensity,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium uppercase",
            meta.color,
          )}
        >
          <Icon className="h-3 w-3" />
          {meta.label}
        </span>
        <span className="flex items-center gap-1 text-xs">
          <ArrowUpRight
            className={cn(
              "h-3 w-3",
              item.rising >= 75
                ? "text-success"
                : item.rising >= 50
                  ? "text-warning"
                  : "text-muted-foreground",
            )}
          />
          <span className="font-bold">{item.rising}</span>
        </span>
      </div>
      <div className="mt-2 text-sm font-semibold">{item.label}</div>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
        {item.why}
      </p>
      {item.exampleAngles.length > 0 && (
        <ul className="mt-3 space-y-1 text-[11px] text-muted-foreground">
          {item.exampleAngles.slice(0, 3).map((a, i) => (
            <li key={i} className="flex gap-1.5">
              <span className="text-primary">›</span>
              <span>{a}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            item.rising >= 75
              ? "bg-gradient-to-r from-primary to-accent"
              : item.rising >= 50
                ? "bg-warning"
                : "bg-muted-foreground/40",
          )}
          style={{ width: `${item.rising}%` }}
        />
      </div>
    </div>
  );
}
