"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { getToken } from "@/lib/api";

interface AuthProviderProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export function AuthProvider({
  children,
  requireAuth = false,
}: AuthProviderProps) {
  const refresh = useAuthStore((s) => s.refresh);
  const status = useAuthStore((s) => s.status);
  const router = useRouter();
  const refreshed = useRef(false);

  useEffect(() => {
    if (refreshed.current) return;
    refreshed.current = true;
    if (getToken()) {
      void refresh();
    } else if (requireAuth) {
      router.replace("/login");
    }
  }, [refresh, requireAuth, router]);

  useEffect(() => {
    if (requireAuth && status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, requireAuth, router]);

  return <>{children}</>;
}
