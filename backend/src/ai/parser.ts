/**
 * Some OpenAI-compatible providers don't fully implement
 * `response_format: { type: "json_object" }` and will sometimes wrap JSON in
 * markdown code fences (```json ... ```). This helper accepts both raw and
 * fenced JSON, returning {} on irrecoverable failure rather than throwing.
 */
export function parseModelJson(content: string): unknown {
  if (!content) return {};
  const trimmed = content.trim();

  // 1) Try direct parse
  try {
    return JSON.parse(trimmed);
  } catch {
    /* fallthrough */
  }

  // 2) Strip markdown code fences
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {
      /* fallthrough */
    }
  }

  // 3) Last resort: find first { and last } then parse
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last > first) {
    try {
      return JSON.parse(trimmed.slice(first, last + 1));
    } catch {
      /* fallthrough */
    }
  }

  return { _raw: content };
}

/**
 * Whether a provider's chat-completions endpoint reliably honors
 * `response_format: { type: "json_object" }`.
 */
export function providerSupportsJsonMode(provider: string): boolean {
  const p = provider.toLowerCase();
  // Providers known to support strict json mode
  if (["openai", "azure", "groq", "deepseek", "openrouter", "zai"].includes(p)) {
    return true;
  }
  // Gemini's OpenAI-compat layer accepts the field but is less strict;
  // we rely on prompt instructions + tolerant parser instead.
  if (p === "gemini" || p === "google") return false;
  return true;
}
