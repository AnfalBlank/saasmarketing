/**
 * Lightweight web scraper for competitor URL analysis.
 * Uses native fetch + simple HTML parsing — no Puppeteer to keep it
 * deploy-anywhere friendly. Extracts what we need for AI analysis:
 *  - title, description, OG metadata
 *  - keywords from <meta keywords> + most-frequent words in body text
 *  - body text (first ~5000 chars after stripping HTML)
 */

interface ScrapeResult {
  ok: boolean;
  url: string;
  title?: string;
  description?: string;
  ogImage?: string;
  ogSiteName?: string;
  bodyText?: string;
  topWords?: string[];
  error?: string;
}

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Manggala-AI-Bot/1.0; +https://manggala.id) AppleWebKit/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
};

const STOPWORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "adalah",
  "atau", "ini", "itu", "akan", "tidak", "saya", "kami", "kita", "anda",
  "bisa", "juga", "agar", "supaya", "sebagai", "kepada", "telah", "sudah",
  "the", "and", "for", "with", "this", "that", "from", "your", "you",
  "are", "have", "has", "was", "but", "not", "all", "can", "any",
  "our", "out", "about", "their", "more", "what", "who", "how", "why",
]);

export async function scrapeUrl(url: string): Promise<ScrapeResult> {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);

    const res = await fetch(u.toString(), {
      headers: HEADERS,
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        url: u.toString(),
        error: `HTTP ${res.status} ${res.statusText}`,
      };
    }

    const html = await res.text();
    return parseHtml(u.toString(), html);
  } catch (e) {
    return {
      ok: false,
      url,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

function parseHtml(url: string, html: string): ScrapeResult {
  const truncated = html.slice(0, 200_000); // cap parsing cost

  const title =
    matchOnce(truncated, /<title[^>]*>([^<]+)<\/title>/i) ??
    metaContent(truncated, "og:title") ??
    metaContent(truncated, "twitter:title");

  const description =
    metaContent(truncated, "description") ??
    metaContent(truncated, "og:description") ??
    metaContent(truncated, "twitter:description");

  const ogImage =
    metaContent(truncated, "og:image") ??
    metaContent(truncated, "twitter:image");

  const ogSiteName = metaContent(truncated, "og:site_name");

  // Extract body text (strip scripts, styles, tags)
  const cleaned = truncated
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

  const bodyText = cleaned.slice(0, 5000);
  const topWords = topFrequent(cleaned, 12);

  return {
    ok: true,
    url,
    title: clean(title),
    description: clean(description),
    ogImage,
    ogSiteName: clean(ogSiteName),
    bodyText,
    topWords,
  };
}

function matchOnce(s: string, re: RegExp): string | undefined {
  const m = s.match(re);
  return m?.[1];
}

function metaContent(s: string, key: string): string | undefined {
  const re = new RegExp(
    `<meta[^>]+(?:name|property)=["']${escapeRe(key)}["'][^>]*content=["']([^"']+)["']`,
    "i",
  );
  const reAlt = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]*(?:name|property)=["']${escapeRe(key)}["']`,
    "i",
  );
  return matchOnce(s, re) ?? matchOnce(s, reAlt);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function clean(s?: string | null): string | undefined {
  if (!s) return undefined;
  return s.replace(/\s+/g, " ").trim().slice(0, 500);
}

function topFrequent(text: string, n: number): string[] {
  const freq = new Map<string, number>();
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([w]) => w);
}
