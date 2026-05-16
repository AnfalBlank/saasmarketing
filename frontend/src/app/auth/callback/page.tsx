"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { setToken } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export default function OAuthCallbackPage() {
  const router = useRouter();
  const refresh = useAuthStore((s) => s.refresh);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const token = params.get("token");
    if (!token) {
      setError("Token tidak ditemukan");
      return;
    }
    setToken(token);
    void refresh().then(() => router.replace("/dashboard"));
  }, [refresh, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        {error ? (
          <p className="text-sm text-danger">{error}</p>
        ) : (
          <>
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">
              Menyelesaikan login…
            </p>
          </>
        )}
      </div>
    </div>
  );
}
