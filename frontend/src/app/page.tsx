import Link from "next/link";
import {
  Brain,
  Sparkles,
  Calendar,
  Workflow,
  ShieldCheck,
  BarChart3,
  Search,
  ImageIcon,
  Users,
  CheckCircle2,
  ArrowRight,
  Bot,
  Zap,
  Target,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MarketingNavbar } from "@/components/marketing/navbar";
import { MarketingFooter } from "@/components/marketing/footer";

export default function HomePage() {
  return (
    <>
      <MarketingNavbar />
      <main className="flex-1">
        <Hero />
        <LogoStrip />
        <FeatureHighlights />
        <ModulesSection />
        <WorkflowSection />
        <PricingSection />
        <RoadmapSection />
        <CTASection />
      </main>
      <MarketingFooter />
    </>
  );
}

/* ───────────────────────── Hero ───────────────────────── */
function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-aurora" />
      <div className="absolute inset-0 bg-grid opacity-40" />
      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 md:px-6 md:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="default" className="mb-6">
            <Sparkles className="h-3 w-3" />
            AI Operating System for Marketing
          </Badge>
          <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            <span className="text-gradient">AI Marketing OS</span>{" "}
            untuk Bisnis Modern Indonesia
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-balance text-base text-muted-foreground md:text-lg">
            Buat konten konsisten, jaga identitas brand, dan kelola seluruh
            workflow marketing dalam satu platform AI. Dari caption sampai
            strategi konten 30 hari.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register">
              <Button size="lg">
                Mulai Gratis
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="secondary">
                Lihat Demo Dashboard
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Tidak perlu kartu kredit · 14 hari free trial · Support Bahasa
            Indonesia
          </p>
        </div>

        {/* Hero preview card */}
        <div className="mx-auto mt-16 max-w-5xl">
          <div className="relative rounded-2xl border border-border bg-card/60 p-2 shadow-2xl backdrop-blur">
            <div className="absolute -inset-px -z-10 rounded-2xl bg-gradient-to-r from-primary/30 via-secondary/30 to-accent/30 blur-xl" />
            <div className="rounded-xl border border-border/60 bg-background/70 p-6">
              <div className="grid gap-4 md:grid-cols-3">
                <PreviewCard
                  icon={<Brain className="h-4 w-4" />}
                  label="Brand Brain"
                  title="Tone: Luxury Modern"
                  desc="Pusat identitas brand untuk seluruh AI generation."
                />
                <PreviewCard
                  icon={<Sparkles className="h-4 w-4" />}
                  label="Caption Generator"
                  title="Instagram · Reel · TikTok"
                  desc="Generate caption multi-platform dalam hitungan detik."
                />
                <PreviewCard
                  icon={<Workflow className="h-4 w-4" />}
                  label="AI Workflow"
                  title="Strategist → Copy → SEO"
                  desc="Multi-agent orchestration dengan retry & approval."
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PreviewCard({
  icon,
  label,
  title,
  desc,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-4">
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
      </div>
      <div className="mt-3 text-sm font-semibold">{title}</div>
      <div className="mt-1 text-xs text-muted-foreground">{desc}</div>
    </div>
  );
}

/* ─────────────────────── Logo Strip ─────────────────────── */
function LogoStrip() {
  const logos = ["Fashion Co.", "Parfum X", "Kuliner 88", "Koperasi N", "Brand Y", "Studio Z"];
  return (
    <section className="border-y border-border/40 bg-card/30">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">
          Dipercaya oleh agency, brand, dan UMKM modern
        </p>
        <div className="mt-6 grid grid-cols-3 gap-4 md:grid-cols-6">
          {logos.map((l) => (
            <div
              key={l}
              className="flex h-10 items-center justify-center rounded-md border border-border/40 bg-background/60 text-xs text-muted-foreground"
            >
              {l}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────── Features ────────────────────── */
function FeatureHighlights() {
  const items = [
    {
      icon: <Brain className="h-5 w-5" />,
      title: "Brand Brain System",
      desc: "Pusat identitas brand: tone, style, knowledge base, dan aset visual yang dipakai otomatis di setiap generation.",
    },
    {
      icon: <Bot className="h-5 w-5" />,
      title: "Multi-Agent Workflow",
      desc: "Strategist → Copywriter → SEO → Reviewer. Hubungkan banyak AI agent dalam satu pipeline cerdas.",
    },
    {
      icon: <Layers className="h-5 w-5" />,
      title: "Brand Consistency Engine",
      desc: "Memory system + similarity detection menjaga semua output tetap konsisten dan tidak repetitif.",
    },
    {
      icon: <Calendar className="h-5 w-5" />,
      title: "Social Media Planner",
      desc: "Calendar drag & drop, schedule posting, campaign planner ke Instagram, TikTok, Facebook, LinkedIn.",
    },
    {
      icon: <ShieldCheck className="h-5 w-5" />,
      title: "Approval Workflow",
      desc: "Editor → Reviewer → Owner → Publish. Aman untuk agency dan tim multi-brand.",
    },
    {
      icon: <Target className="h-5 w-5" />,
      title: "Competitor Intelligence",
      desc: "Analisis tone, CTA, strategi konten, dan keyword competitor langsung dari URL atau Instagram handle.",
    },
  ];

  return (
    <section id="features" className="mx-auto max-w-7xl px-4 py-24 md:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="secondary">Why Manggala AI</Badge>
        <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
          Lebih dari sekadar AI content generator
        </h2>
        <p className="mt-3 text-muted-foreground">
          Sebuah operating system lengkap untuk strategi, produksi, dan
          distribusi konten marketing.
        </p>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <Card
            key={it.title}
            className="group relative overflow-hidden p-6 transition-all hover:border-primary/40"
          >
            <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/10 blur-2xl transition-opacity group-hover:opacity-100" />
            <div className="relative">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {it.icon}
              </div>
              <h3 className="mt-4 text-base font-semibold">{it.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{it.desc}</p>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

/* ────────────────────── Modules ────────────────────── */
function ModulesSection() {
  const modules = [
    { icon: <Users className="h-4 w-4" />, name: "Auth & Organization", tag: "Module 1" },
    { icon: <Brain className="h-4 w-4" />, name: "Brand Brain System", tag: "Module 2" },
    { icon: <Sparkles className="h-4 w-4" />, name: "AI Content Generator", tag: "Module 3" },
    { icon: <Workflow className="h-4 w-4" />, name: "AI Workflow Engine", tag: "Module 4" },
    { icon: <ShieldCheck className="h-4 w-4" />, name: "Brand Consistency", tag: "Module 5" },
    { icon: <Calendar className="h-4 w-4" />, name: "Social Media Planner", tag: "Module 6" },
    { icon: <CheckCircle2 className="h-4 w-4" />, name: "Approval Workflow", tag: "Module 7" },
    { icon: <BarChart3 className="h-4 w-4" />, name: "Analytics Dashboard", tag: "Module 8" },
    { icon: <Search className="h-4 w-4" />, name: "Competitor Intelligence", tag: "Module 9" },
    { icon: <ImageIcon className="h-4 w-4" />, name: "AI Image & Design", tag: "Module 10" },
  ];

  return (
    <section
      id="modules"
      className="border-y border-border/40 bg-gradient-to-b from-card/20 to-transparent"
    >
      <div className="mx-auto max-w-7xl px-4 py-24 md:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="accent">10 Modules</Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            Satu platform, sepuluh modul terintegrasi
          </h2>
          <p className="mt-3 text-muted-foreground">
            Dari brand identity sampai analytics dashboard, semua terhubung
            dalam satu AI ecosystem.
          </p>
        </div>

        <div className="mt-12 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {modules.map((m) => (
            <div
              key={m.name}
              className="group flex flex-col gap-2 rounded-xl border border-border/60 bg-card/40 p-4 transition-all hover:border-primary/40 hover:bg-card/70"
            >
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {m.tag}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-primary">{m.icon}</span>
                <span className="text-sm font-medium">{m.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────── Workflow Visual ────────────────────── */
function WorkflowSection() {
  const steps = [
    { step: "1", title: "Strategist AI", desc: "Generate strategi & content pillar" },
    { step: "2", title: "Copywriter AI", desc: "Caption, hook, & CTA on-brand" },
    { step: "3", title: "SEO AI", desc: "Optimize keyword & meta data" },
    { step: "4", title: "Reviewer AI", desc: "Validasi tone & rules" },
    { step: "5", title: "Final Output", desc: "Siap publish atau approval" },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 md:px-6">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <Badge variant="secondary">
            <Zap className="h-3 w-3" />
            AI Workflow Engine
          </Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            Multi-agent orchestration yang chainable
          </h2>
          <p className="mt-3 text-muted-foreground">
            Hubungkan banyak AI agent dengan prompt chaining, retry mechanism,
            dan human approval. Setiap agent punya peran dan brand context yang
            sama.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              "Visual workflow builder dengan drag & drop",
              "Brand context dipakai otomatis di tiap node",
              "Memory & similarity detection mencegah konten repetitif",
              "Approval gate untuk human-in-the-loop",
            ].map((b) => (
              <li key={b} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-success" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/20 via-transparent to-accent/20 blur-2xl" />
          <Card className="relative p-6">
            <div className="space-y-3">
              {steps.map((s, i) => (
                <div key={s.step} className="relative">
                  <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-primary to-accent text-xs font-semibold text-white">
                      {s.step}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{s.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {s.desc}
                      </div>
                    </div>
                  </div>
                  {i < steps.length - 1 && (
                    <div className="ml-7 h-3 w-px bg-border" />
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────── Pricing ────────────────────── */
function PricingSection() {
  const plans = [
    {
      name: "Starter",
      price: "Rp 199K",
      period: "/bulan",
      desc: "Untuk UMKM dan personal brand",
      features: [
        "1 brand",
        "300 generation/bulan",
        "Caption & ide konten",
        "Basic memory",
        "Email support",
      ],
      cta: "Mulai Starter",
      featured: false,
    },
    {
      name: "Pro",
      price: "Rp 499K",
      period: "/bulan",
      desc: "Untuk bisnis dengan banyak brand",
      features: [
        "Multi-brand (sampai 5)",
        "2.000 generation/bulan",
        "Semua content generator",
        "Workflow & approval",
        "Priority support",
      ],
      cta: "Mulai Pro",
      featured: true,
    },
    {
      name: "Agency",
      price: "Rp 1.499K",
      period: "/bulan",
      desc: "Untuk agency dan tim besar",
      features: [
        "Unlimited brand",
        "10.000 generation/bulan",
        "Team workflow & roles",
        "Competitor intelligence",
        "Dedicated success manager",
      ],
      cta: "Mulai Agency",
      featured: false,
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "",
      desc: "Untuk korporasi & multi-branch",
      features: [
        "Custom AI fine-tuning",
        "On-premise deployment",
        "SSO & audit logs",
        "Custom integration",
        "SLA & DPA",
      ],
      cta: "Hubungi Sales",
      featured: false,
    },
  ];

  return (
    <section
      id="pricing"
      className="border-y border-border/40 bg-gradient-to-b from-transparent to-card/20"
    >
      <div className="mx-auto max-w-7xl px-4 py-24 md:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge>Pricing</Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            Pilih plan sesuai skala bisnis Anda
          </h2>
          <p className="mt-3 text-muted-foreground">
            Bayar bulanan, batalkan kapan saja. Semua plan termasuk Brand Brain
            dan AI memory.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <Card
              key={p.name}
              className={`relative flex flex-col p-6 ${
                p.featured ? "border-primary/60 glow-primary" : ""
              }`}
            >
              {p.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="default">Most Popular</Badge>
                </div>
              )}
              <div className="text-sm font-semibold">{p.name}</div>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-3xl font-bold">{p.price}</span>
                <span className="pb-1 text-xs text-muted-foreground">
                  {p.period}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{p.desc}</p>
              <ul className="mt-6 flex-1 space-y-2">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-success" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/register" className="mt-6">
                <Button
                  className="w-full"
                  variant={p.featured ? "default" : "secondary"}
                >
                  {p.cta}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────── Roadmap ────────────────────── */
function RoadmapSection() {
  const phases = [
    {
      tag: "MVP · Phase 1",
      title: "Foundation",
      items: [
        "Authentication & Organization",
        "Brand Brain System",
        "Caption Generator",
        "Content Idea Generator",
        "Basic Memory",
      ],
      status: "Ongoing",
      variant: "default" as const,
    },
    {
      tag: "Phase 2",
      title: "Workflow & Planning",
      items: ["Workflow AI", "Planner", "Approval system"],
      status: "Next",
      variant: "secondary" as const,
    },
    {
      tag: "Phase 3",
      title: "Intelligence",
      items: [
        "Analytics Dashboard",
        "Competitor analysis",
        "Multi-agent orchestration",
      ],
      status: "Q3",
      variant: "accent" as const,
    },
    {
      tag: "Phase 4",
      title: "Autonomous AI",
      items: [
        "AI autonomous campaign",
        "Auto posting",
        "AI trend prediction",
      ],
      status: "Future",
      variant: "outline" as const,
    },
  ];

  return (
    <section id="roadmap" className="mx-auto max-w-7xl px-4 py-24 md:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="secondary">Roadmap</Badge>
        <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
          Visi jangka panjang yang transparan
        </h2>
        <p className="mt-3 text-muted-foreground">
          Dari MVP sampai AI autonomous campaign — berikut peta jalan kami.
        </p>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {phases.map((ph) => (
          <Card key={ph.tag} className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {ph.tag}
              </span>
              <Badge variant={ph.variant}>{ph.status}</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold">{ph.title}</h3>
            <ul className="mt-4 space-y-2">
              {ph.items.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </section>
  );
}

/* ────────────────────── CTA ────────────────────── */
function CTASection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 md:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-card/60 to-accent/10 p-10 md:p-16">
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="relative grid items-center gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Siap membangun <span className="text-gradient">AI Marketing OS</span> Anda?
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Mulai gratis hari ini. Tidak perlu kartu kredit, setup dalam 5
              menit, hasilkan konten pertama Anda dalam 1 menit.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link href="/register">
              <Button size="lg">
                Start Free Trial
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="secondary">
                Lihat Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
