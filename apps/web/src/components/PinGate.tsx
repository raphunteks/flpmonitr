"use client";

import React, { useState } from "react";
import { Lock, ArrowRight, Radio } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export function PinGate({ onSuccess }: { onSuccess?: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pin.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "PIN tidak cocok");
        setPin("");
      } else {
        if (onSuccess) onSuccess();
        else window.location.reload();
      }
    } catch {
      setError("Gagal menghubungi server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-bg px-4 py-10">
      <div className="panel w-full max-w-sm p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10 shrink-0" />
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-ink">
              FLOP Monitor
            </h1>
            <p className="text-xs text-muted">
              Akses terminal portofolio & kontrol bot
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted"
            >
              <Lock className="h-3.5 w-3.5" />
              PIN Admin
            </label>
            <input
              id="admin-pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN..."
              className="num h-12 w-full rounded-xl border border-line bg-[var(--bg)] px-4 text-base tracking-[0.25em] text-ink placeholder:tracking-normal placeholder:text-muted/60 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-loss/40 bg-loss/10 px-3 py-2 text-xs font-medium text-loss">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !pin.trim()}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Memverifikasi..." : "Masuk Terminal"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-4">
          <Link
            href="/signals"
            className="flex min-h-[40px] items-center justify-between rounded-lg px-2 text-xs text-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
          >
            <span className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 text-[var(--accent)]" />
              Buka Radar Sinyal Publik (Read-Only)
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}
