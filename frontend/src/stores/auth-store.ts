"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  api,
  ApiError,
  AuthUser,
  Organization,
  setToken,
} from "@/lib/api";

interface AuthState {
  user: AuthUser | null;
  organization: Organization | null;
  status: "idle" | "loading" | "authenticated" | "unauthenticated";
  error: string | null;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    organizationName: string;
  }) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      organization: null,
      status: "idle",
      error: null,

      login: async (input) => {
        set({ status: "loading", error: null });
        try {
          const res = await api.login(input);
          setToken(res.accessToken);
          set({
            user: res.user,
            organization: res.organization,
            status: "authenticated",
          });
        } catch (e) {
          const message = e instanceof ApiError ? e.message : "Login gagal";
          set({ status: "unauthenticated", error: message });
          throw e;
        }
      },

      register: async (input) => {
        set({ status: "loading", error: null });
        try {
          const res = await api.register(input);
          setToken(res.accessToken);
          set({
            user: res.user,
            organization: res.organization,
            status: "authenticated",
          });
        } catch (e) {
          const message = e instanceof ApiError ? e.message : "Registrasi gagal";
          set({ status: "unauthenticated", error: message });
          throw e;
        }
      },

      logout: () => {
        setToken(null);
        set({ user: null, organization: null, status: "unauthenticated" });
      },

      refresh: async () => {
        try {
          const res = await api.me();
          set({
            user: res.user,
            organization: res.organization,
            status: "authenticated",
          });
        } catch {
          setToken(null);
          set({ user: null, organization: null, status: "unauthenticated" });
        }
      },
    }),
    {
      name: "manggala.auth",
      partialize: (s) => ({ user: s.user, organization: s.organization }),
    },
  ),
);
