"use client";

import { create } from "zustand";
import {
  api,
  ApiError,
  GenerateInput,
  GenerationResponse,
  Tool,
} from "@/lib/api";

interface GenerationState {
  isGenerating: boolean;
  error: string | null;
  current: GenerationResponse | null;
  history: GenerationResponse[];
  generate: (input: GenerateInput) => Promise<GenerationResponse | null>;
  reset: () => void;
}

export const useGenerationStore = create<GenerationState>((set, get) => ({
  isGenerating: false,
  error: null,
  current: null,
  history: [],

  generate: async (input) => {
    set({ isGenerating: true, error: null });
    try {
      const res = await api.ai.generate(input);
      set({
        isGenerating: false,
        current: res,
        history: [res, ...get().history].slice(0, 20),
      });
      return res;
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Generation gagal";
      set({ isGenerating: false, error: msg });
      return null;
    }
  },

  reset: () => set({ current: null, error: null }),
}));

export type { Tool };
