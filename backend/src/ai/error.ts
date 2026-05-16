import OpenAI from "openai";

interface ParsedError {
  httpStatus: number | null;
  code: string | null;
  friendly: string;
  raw: string;
}

/**
 * Convert errors from any OpenAI-compatible provider (OpenAI, Z.ai, Azure,
 * DeepSeek, etc.) into a structured shape so the client gets a useful message
 * instead of a generic 500.
 */
export function parseOpenAIError(err: unknown): ParsedError {
  const raw = err instanceof Error ? err.message : String(err);

  if (err instanceof OpenAI.APIError) {
    const status = err.status ?? null;
    const code = err.code ?? err.type ?? null;
    const friendly = friendlyMessage(status, code, err.message);
    return { httpStatus: status, code, friendly, raw };
  }

  return {
    httpStatus: 500,
    code: null,
    friendly:
      "AI service tidak dapat dihubungi. Cek koneksi internet atau base URL provider.",
    raw,
  };
}

function friendlyMessage(
  status: number | null,
  code: string | null,
  fallback: string,
): string {
  // Gemini-specific: free tier quota = 0 untuk model tertentu di region Anda
  if (status === 429 && /limit:\s*0/i.test(fallback)) {
    return "Model AI ini tidak tersedia di free tier untuk akun/region Anda (kuota = 0). Coba ganti AI_MODEL ke 'gemini-2.5-flash' atau 'gemini-2.5-flash-lite' di backend/.env.";
  }

  // Z.ai numeric codes (https://docs.z.ai)
  // 1113 = insufficient balance, 1114 = no resource package, 1301 = content moderation
  if (code === "1113" || code === "1114") {
    return "Saldo Z.ai Anda habis. Buka z.ai dashboard → Billing untuk top up credit.";
  }
  if (code === "1301") {
    return "Konten ditolak oleh content moderation Z.ai. Coba ubah topik atau prompt Anda.";
  }
  if (code === "1300") {
    return "Konten input dianggap melanggar policy. Periksa kembali topik dan brand rules.";
  }

  // Quota / billing (OpenAI-style)
  if (status === 429 && code === "insufficient_quota") {
    return "Kuota AI provider Anda habis atau billing belum diaktifkan. Buka dashboard provider Anda dan top up credit.";
  }

  // Generic 429 (rate limit)
  if (status === 429) {
    // Many providers return 429 also for balance issues; mention both.
    return "Request ditolak provider (429). Penyebab umum: (a) saldo/credit habis, (b) terlalu banyak request dalam waktu singkat, atau (c) model tidak tersedia di free tier akun Anda. Cek billing dashboard provider atau coba model lain.";
  }

  if (status === 401) {
    return "API key tidak valid atau sudah revoked. Periksa AI_API_KEY di backend/.env.";
  }

  if (status === 403) {
    return "API key tidak punya akses ke model ini, atau dibatasi project tertentu.";
  }

  if (status === 404 && code === "model_not_found") {
    return "Model tidak ditemukan. Set AI_MODEL ke nama model yang tersedia di provider Anda (mis. gpt-4o-mini untuk OpenAI, glm-4.6 untuk Z.ai).";
  }

  if (status === 404) {
    return "Endpoint tidak ditemukan. Periksa AI_BASE_URL — pastikan path benar (mis. https://api.z.ai/api/paas/v4 untuk Z.ai).";
  }

  if (status === 400) {
    return `Permintaan ditolak provider: ${fallback}`;
  }

  if (status && status >= 500) {
    return "AI provider sedang bermasalah. Coba lagi beberapa saat lagi.";
  }

  return fallback;
}
