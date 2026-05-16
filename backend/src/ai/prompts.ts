import type { Tool } from "./dto";

interface BrandContext {
  name: string;
  description?: string | null;
  industry?: string | null;
  targetAudience?: string | null;
  toneOfVoice?: string | null;
  ctaStyle?: string | null;
  writingStyle?: string | null;
  forbiddenWords?: string[];
  preferredHashtags?: string[];
  rules?: string[];
}

interface BrandMemory {
  hooks: string[];
  ctas: string[];
  captions: string[];
}

export function systemPrompt(
  brand: BrandContext,
  memory?: BrandMemory,
): string {
  return [
    `You are an official AI marketing assistant for the brand "${brand.name}".`,
    brand.description ? `About brand: ${brand.description}` : "",
    brand.industry ? `Industry: ${brand.industry}.` : "",
    brand.targetAudience ? `Target audience: ${brand.targetAudience}.` : "",
    brand.toneOfVoice
      ? `Tone of voice: ${brand.toneOfVoice}.`
      : "Tone: friendly and modern.",
    brand.ctaStyle ? `CTA style: ${brand.ctaStyle}.` : "",
    brand.writingStyle ? `Writing style: ${brand.writingStyle}.` : "",
    brand.forbiddenWords?.length
      ? `Forbidden words (NEVER use): ${brand.forbiddenWords.join(", ")}.`
      : "",
    brand.preferredHashtags?.length
      ? `Preferred hashtags pool: ${brand.preferredHashtags.join(" ")}.`
      : "",
    brand.rules?.length
      ? `Brand rules:\n- ${brand.rules.join("\n- ")}`
      : "",
    memory && (memory.hooks.length || memory.ctas.length)
      ? [
          "BRAND MEMORY (recent outputs — do NOT repeat these patterns; use as inspiration only):",
          memory.hooks.length
            ? `Recent hooks: ${memory.hooks.slice(0, 5).map((h) => `"${truncate(h)}"`).join(" | ")}`
            : "",
          memory.ctas.length
            ? `Recent CTAs: ${memory.ctas.slice(0, 5).map((c) => `"${truncate(c)}"`).join(" | ")}`
            : "",
        ]
          .filter(Boolean)
          .join("\n")
      : "",
    "Always respond in Bahasa Indonesia unless explicitly asked otherwise.",
    "Always return a valid JSON matching the schema described in the user message. Do not include any text outside the JSON.",
  ]
    .filter(Boolean)
    .join("\n");
}

function truncate(s: string, n = 80): string {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

export function userPrompt(
  tool: Tool,
  input: Record<string, string | undefined>,
): string {
  switch (tool) {
    case "caption":
      return JSON.stringify({
        task: "Generate social media caption",
        platform: input.platform ?? "instagram",
        goal: input.goal ?? "engagement",
        topic: input.topic,
        cta: input.cta,
        tone_override: input.tone,
        schema: {
          variants: [
            {
              tag: "Variant A · Emoji",
              text: "string (multiline allowed, may include emoji)",
              hashtags: ["#tag", "..."],
            },
            {
              tag: "Variant B · No Emoji",
              text: "string",
              hashtags: ["#tag"],
            },
          ],
        },
        instructions:
          "Provide exactly 2 variants. Caption length appropriate for the platform. End with the CTA.",
      });
    case "ideas":
      return JSON.stringify({
        task: "Generate content ideas",
        niche: input.topic,
        count: input.count ?? "10",
        format: input.format ?? "Mixed",
        goal: input.goal,
        schema: {
          ideas: [{ day: 1, type: "Reels", title: "string", hook: "string" }],
        },
        instructions:
          "Return practical, brand-aligned content ideas. Mix formats unless specified.",
      });
    case "script":
      return JSON.stringify({
        task: "Generate short-form video script",
        type: input.platform ?? "Reels",
        duration: input.duration ?? "30s",
        topic: input.topic,
        schema: {
          script: [
            {
              segment: "0-3s Hook",
              voiceover: "string",
              visual: "string",
            },
          ],
        },
        instructions:
          "Use the formula: Hook → Problem → Solution → Social Proof → CTA. Annotate timestamps.",
      });
    case "seo":
      return JSON.stringify({
        task: "Generate SEO assets",
        keyword: input.topic,
        type: input.format ?? "Article",
        length: input.duration ?? "Medium",
        brief: input.brief,
        schema: {
          metaTitle: "string",
          metaDescription: "string",
          outline: ["H2 ...", "H2 ..."],
          keywords: ["..."],
        },
      });
    case "landing":
      return JSON.stringify({
        task: "Generate landing page copy",
        product: input.topic,
        audience: input.audience,
        cta: input.cta,
        schema: {
          hero: { headline: "string", subheadline: "string", cta: "string" },
          usp: ["..."],
          features: [{ title: "...", desc: "..." }],
          faq: [{ q: "...", a: "..." }],
        },
      });
    case "carousel":
      return JSON.stringify({
        task: "Generate IG/LinkedIn carousel content",
        topic: input.topic,
        slides: input.count ?? "7",
        platform: input.platform ?? "instagram",
        schema: {
          slides: [
            { index: 1, role: "hook", text: "...", design: "..." },
            { index: 2, role: "body", text: "...", design: "..." },
            { index: 99, role: "cta", text: "...", design: "..." },
          ],
        },
      });
  }
}
