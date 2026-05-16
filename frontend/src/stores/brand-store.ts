"use client";

import { create } from "zustand";
import { api, Brand } from "@/lib/api";

interface BrandState {
  brands: Brand[];
  current: Brand | null;
  loading: boolean;
  error: string | null;
  fetchAll: () => Promise<void>;
  setCurrent: (id: string) => void;
  update: (id: string, input: Partial<Brand>) => Promise<Brand>;
  create: (input: Partial<Brand>) => Promise<Brand>;
}

export const useBrandStore = create<BrandState>((set, get) => ({
  brands: [],
  current: null,
  loading: false,
  error: null,

  fetchAll: async () => {
    set({ loading: true, error: null });
    try {
      const brands = await api.brands.list();
      const current = get().current
        ? brands.find((b) => b.id === get().current?.id) ?? brands[0] ?? null
        : brands[0] ?? null;
      set({ brands, current, loading: false });
    } catch (e) {
      set({ loading: false, error: (e as Error).message });
    }
  },

  setCurrent: (id) => {
    const found = get().brands.find((b) => b.id === id);
    if (found) set({ current: found });
  },

  update: async (id, input) => {
    const updated = await api.brands.update(id, input);
    set((state) => ({
      brands: state.brands.map((b) => (b.id === id ? updated : b)),
      current: state.current?.id === id ? updated : state.current,
    }));
    return updated;
  },

  create: async (input) => {
    const brand = await api.brands.create(input);
    set((state) => ({
      brands: [brand, ...state.brands],
      current: brand,
    }));
    return brand;
  },
}));
