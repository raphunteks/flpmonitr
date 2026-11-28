"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Newspaper, ArrowUpRight, ArrowDownRight } from "lucide-react";
import {
  formatRelativeAge,
  type HermesSummary,
  type MarketAsset,
  type NewsItem,
} from "@flop/shared";
import { BrandMark } from "@/components/BrandMark";
import { RadarTab } from "@/components/tabs/RadarTab";
import { cn } from "@/lib/utils";

interface PublicData {
  lastSeenAt: number;
  online: boolean;
  sisaDetik: number;
  currentJam: number;
  market: MarketAsset[];
  news: NewsItem[];
  hermes: HermesSummary;
}

export function PublicSignalsView({ token }: { token: string }) {
  const [data, setData] = useState<PublicData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(
          `/api/public-signals?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const json = (await res.json()) as {
          ok?: boolean;
          data?: PublicData | null;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !json.ok) {
          setErr(json.error || "Akses ditolak");
        } else {
          setErr(null);
          setData(json.data ?? null);
        }
      } catch {
        if (active) setErr("Gagal memuat radar sinyal.");
      }
    }
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 20000);
    const onVis = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [token]);

  return (
    <div className="min-h-[100dvh] bg-bg pb-10">
      <header className="sticky top-0 z-20 border-b border-line bg-[var(--bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <BrandMark className="h-8 w-8" />
            <div>
              <h1 className="font-display text-base font-bold text-ink">
                FLOP Radar Sinyal
              </h1>
              <p className="num text-[11px] text-muted">
                Mode Publik Read-Only ·{" "}
                {data
                  ? `${data.online ? "LIVE" : "OFFLINE"} (${formatRelativeAge(data.lastSeenAt)})`
                  : "Menunggu feed"}
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line bg-[var(--surface-1)] px-3 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Admin
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        {err ? (
          <div className="panel p-6 text-center">
            <p className="text-sm font-semibold text-loss">{err}</p>
            <p className="mt-1 text-xs text-muted">
              Minta link share terbaru dari pemilik terminal FLOP.
            </p>
          </div>
        ) : (
          <>
            <RadarTab
              market={data?.market ?? []}
              holdings={[]}
              hermes={data?.hermes}
              readOnly
            />

            {data && data.news.length > 0 && (
              <section className="panel overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                  <Newspaper className="h-4 w-4 text-[var(--accent)]" />
                  <h2 className="font-display text-sm font-semibold text-ink">
                    Berita Pasar Live
                  </h2>
                </div>
                <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
                  {data.news.slice(0, 6).map((b, i) => (
                    <div key={i} className="flex items-start gap-2 px-4 py-3 text-xs">
                      {b.a > 0 ? (
                        <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-profit" />
                      ) : (
                        <ArrowDownRight className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
                      )}
                      <div>
                        <span className="num font-bold text-ink">{b.id}</span>{" "}
                        <span
                          className={cn(
                            "num font-semibold",
                            b.a > 0 ? "text-profit" : "text-loss"
                          )}
                        >
                          {b.a > 0 ? "+" : "-"}
                          {Math.abs(b.p).toFixed(1)}%
                        </span>
                        <p className="text-muted">{b.alasan}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
