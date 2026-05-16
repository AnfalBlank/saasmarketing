import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative grid min-h-screen flex-1 lg:grid-cols-2">
      <div className="absolute inset-0 bg-aurora opacity-60" />
      <div className="absolute inset-0 bg-grid opacity-30" />

      <div className="relative z-10 flex flex-col p-8 md:p-12">
        <Link href="/" className="flex items-center gap-2">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">
              Manggala AI
            </div>
            <div className="text-[10px] text-muted-foreground">
              Marketing OS
            </div>
          </div>
        </Link>

        <div className="flex flex-1 items-center">
          <div className="w-full max-w-md">{children}</div>
        </div>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} PT. Manggala Utama Indonesia
        </p>
      </div>

      <div className="relative hidden overflow-hidden border-l border-border/40 lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20" />
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative flex h-full flex-col justify-center p-12">
          <blockquote className="space-y-4">
            <p className="text-2xl font-medium leading-snug">
              &ldquo;Manggala AI mengurangi waktu produksi konten kami sampai
              <span className="text-gradient"> 70% </span>
              dengan tetap menjaga konsistensi tone setiap brand.&rdquo;
            </p>
            <footer className="text-sm text-muted-foreground">
              — Tim Marketing, Brand Fashion Indonesia
            </footer>
          </blockquote>

          <div className="mt-12 grid grid-cols-3 gap-4">
            <Stat label="Faster" value="70%" />
            <Stat label="Brand voice" value="100%" />
            <Stat label="Modules" value="10+" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/40 p-4 backdrop-blur-sm">
      <div className="text-2xl font-bold text-gradient">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
