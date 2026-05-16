import type { Tool } from "./dto";

/**
 * Deterministic mock generator used when OPENAI_API_KEY is not configured.
 * Keeps the platform usable for development and demo without an API key.
 */
export function mockResponse(tool: Tool, input: Record<string, string | undefined>) {
  const topic = input.topic ?? "produk Anda";
  const platform = input.platform ?? "instagram";
  const cta = input.cta ?? "Cek bio sekarang";

  switch (tool) {
    case "caption":
      return {
        variants: [
          {
            tag: "Variant A · Emoji",
            text: `✨ ${topic} hadir dengan kualitas yang sudah lama Anda nantikan.\n\nDirancang untuk Anda yang menghargai detail dan momen istimewa.\n\n${cta}`,
            hashtags: [
              "#KualitasPremium",
              `#${platform.charAt(0).toUpperCase() + platform.slice(1)}`,
              "#KoleksiTerbatas",
            ],
          },
          {
            tag: "Variant B · No Emoji",
            text: `${topic}.\n\nBukan sekadar produk, melainkan pengalaman.\n\n${cta}.`,
            hashtags: ["#Premium", "#Eksklusif"],
          },
        ],
      };
    case "ideas":
      return {
        ideas: Array.from({ length: 10 }, (_, i) => ({
          day: i + 1,
          type: i % 3 === 0 ? "Reels" : i % 3 === 1 ? "Carousel" : "Story",
          title: `Hari ${i + 1}: angle baru tentang ${topic}`,
          hook: `Apakah Anda tahu bahwa ${topic.toLowerCase()} bisa…?`,
        })),
      };
    case "script":
      return {
        script: [
          {
            segment: "0-3s Hook",
            voiceover: `${topic}, yang membuat orang menanyakan rahasia Anda.`,
            visual: "Close-up produk, lighting dramatic.",
          },
          {
            segment: "3-10s Problem",
            voiceover: "Masalah umum yang dihadapi audience target.",
            visual: "Cutaway lifestyle scene.",
          },
          {
            segment: "10-22s Solution",
            voiceover: `Bagaimana ${topic} menjawab masalah tersebut.`,
            visual: "Demo produk, before-after.",
          },
          {
            segment: "22-28s Social Proof",
            voiceover: "Testimoni singkat 1 detik dari 3 pelanggan.",
            visual: "Quick cuts.",
          },
          {
            segment: "28-30s CTA",
            voiceover: cta,
            visual: "Logo + handle.",
          },
        ],
      };
    case "seo":
      return {
        metaTitle: `${topic}: Panduan Lengkap 2025`,
        metaDescription: `Pelajari semua yang perlu Anda tahu tentang ${topic}. Panduan praktis, tip dari ahli, dan rekomendasi terbaik.`,
        outline: [
          `Apa itu ${topic}?`,
          `Kenapa ${topic} penting`,
          `Cara memilih ${topic}`,
          `Kesalahan yang harus dihindari`,
          "Kesimpulan",
        ],
        keywords: [
          topic.toLowerCase(),
          `${topic.toLowerCase()} terbaik`,
          `panduan ${topic.toLowerCase()}`,
        ],
      };
    case "landing":
      return {
        hero: {
          headline: `${topic} yang menyertai setiap momen Anda.`,
          subheadline: "Dirancang untuk pengalaman yang tak terlupakan.",
          cta,
        },
        usp: [
          "Kualitas premium",
          "Made in Indonesia",
          "Garansi kepuasan",
          "Edisi terbatas",
        ],
        features: [
          { title: "Crafted with care", desc: "Setiap detail diperhatikan." },
          { title: "Sustainable", desc: "Bahan dan proses ramah lingkungan." },
        ],
        faq: [
          { q: "Berapa lama pengiriman?", a: "1-3 hari di Pulau Jawa." },
          { q: "Bisa retur?", a: "Garansi 14 hari penuh." },
        ],
      };
    case "carousel":
      return {
        slides: [
          { index: 1, role: "hook", text: `5 hal tentang ${topic} yang jarang dibahas`, design: "Big bold headline, dark bg" },
          { index: 2, role: "body", text: `1. ${topic} mempengaruhi keputusan harian Anda`, design: "Number large, body small" },
          { index: 3, role: "body", text: `2. Tidak semua ${topic} dibuat sama`, design: "Compare visual" },
          { index: 4, role: "body", text: `3. Detail kecil membuat perbedaan besar`, design: "Detail close-up" },
          { index: 5, role: "body", text: `4. Konsistensi mengalahkan intensitas`, design: "Pattern visual" },
          { index: 6, role: "body", text: `5. Mulai dari yang sederhana`, design: "Simple icon" },
          { index: 7, role: "cta", text: cta, design: "Big CTA button visual" },
        ],
      };
  }
}
