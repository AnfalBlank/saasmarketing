import Link from "next/link";
import { Sparkles } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border/40 bg-background/60">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-semibold">Manggala AI</span>
            </Link>
            <p className="mt-3 text-xs text-muted-foreground">
              AI Marketing Operating System untuk bisnis modern Indonesia.
            </p>
          </div>

          <FooterCol
            title="Product"
            items={[
              ["Features", "#features"],
              ["Modules", "#modules"],
              ["Pricing", "#pricing"],
              ["Roadmap", "#roadmap"],
            ]}
          />
          <FooterCol
            title="Company"
            items={[
              ["About", "#"],
              ["Blog", "#"],
              ["Careers", "#"],
              ["Contact", "#"],
            ]}
          />
          <FooterCol
            title="Legal"
            items={[
              ["Privacy", "#"],
              ["Terms", "#"],
              ["Security", "#"],
              ["DPA", "#"],
            ]}
          />
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-border/40 pt-6 md:flex-row md:items-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} PT. Manggala Utama Indonesia. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Made in Indonesia · Powered by AI
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div>
      <div className="text-sm font-semibold">{title}</div>
      <ul className="mt-3 space-y-2">
        {items.map(([label, href]) => (
          <li key={label}>
            <Link
              href={href}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
