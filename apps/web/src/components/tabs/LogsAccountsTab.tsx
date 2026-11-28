"use client";

import React, { useMemo, useState } from "react";
import { Terminal, Copy, Check, Users, Link2 } from "lucide-react";
import {
  formatRelativeAge,
  formatRp,
  type AccountOverviewItem,
} from "@flop/shared";
import { cn } from "@/lib/utils";

type LogFilter = "ALL" | "TRADE" | "AI" | "ERR";

export function LogsAccountsTab({
  accounts,
  activeAccountId,
  logs,
  masked,
  botKey,
  shareUrl,
  origin,
  onSelectAccount,
}: {
  accounts: AccountOverviewItem[];
  activeAccountId: string | null;
  logs: string[];
  masked: boolean;
  botKey: string;
  shareUrl: string;
  origin: string;
  onSelectAccount: (id: string) => void;
}) {
  const [filter, setFilter] = useState<LogFilter>("ALL");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((line) => {
      const low = line.toLowerCase();
      if (filter === "TRADE" && !/(beli|jual|top up|tarik|smart)/i.test(low)) {
        return false;
      }
      if (filter === "AI" && !/(ai|hermes|sinyal|prediksi)/i.test(low)) {
        return false;
      }
      if (filter === "ERR" && !/(err|gagal|timeout|blokir)/i.test(low)) {
        return false;
      }
      if (q && !low.includes(q)) return false;
      return true;
    });
  }, [logs, filter, query]);

  const ingestUrl = `${origin}/api/ingest`;

  async function copy(id: string, val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-4">
      {/* Multi-Account Health Grid */}
      <section className="panel p-5">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
            <Users className="h-4 w-4 text-[var(--accent)]" />
            Kesehatan Akun Terhubung ({accounts.length})
          </h2>
          <span className="text-xs text-muted">
            Otomatis OFFLINE jika tidak ping &gt; 2 menit (mode hemat kuota)
          </span>
        </div>

        {accounts.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted">
            Belum ada akun Roblox yang mengirim ping ke API. Tempel URL & Key di
            bawah ke tab Pengaturan script Lua.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((acc) => (
              <button
                key={acc.accountId}
                type="button"
                onClick={() => onSelectAccount(acc.accountId)}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors",
                  acc.accountId === activeAccountId
                    ? "border-[var(--accent)] bg-[var(--surface-2)]"
                    : "border-line bg-[var(--bg)] hover:border-muted/50"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-sm font-bold text-ink">
                    {acc.displayName}
                  </span>
                  <span
                    className={cn(
                      "num inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold",
                      acc.online
                        ? "bg-profit/15 text-profit"
                        : "bg-loss/15 text-loss"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        acc.online ? "bg-profit live-dot" : "bg-loss"
                      )}
                    />
                    {acc.online ? "ONLINE" : "OFFLINE"}
                  </span>
                </div>
                <div className="num flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">
                    {formatRp(acc.totalVal, masked)}
                  </span>
                  <span className="text-muted">
                    {formatRelativeAge(acc.lastSeenAt)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Live Terminal Logs */}
        <section className="panel flex flex-col overflow-hidden lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
              <Terminal className="h-4 w-4 text-[var(--accent)]" />
              Log Terminal Bot ({filteredLogs.length})
            </h2>
            <div className="flex items-center gap-1">
              {(["ALL", "TRADE", "AI", "ERR"] as LogFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={cn(
                    "min-h-[30px] rounded-lg px-2.5 text-[11px] font-semibold",
                    filter === f
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "bg-[var(--bg)] text-muted hover:text-ink"
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="border-b border-line px-4 py-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari teks log (misal SNDL, BELI, error)..."
              className="h-9 w-full rounded-lg border border-line bg-[var(--bg)] px-3 text-xs text-ink placeholder:text-muted/60 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="num max-h-[340px] overflow-y-auto bg-[var(--bg)]/60 p-3 text-[11px] leading-relaxed">
            {filteredLogs.length === 0 ? (
              <p className="py-8 text-center text-muted">
                Tidak ada log yang cocok.
              </p>
            ) : (
              filteredLogs.map((l, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "border-b border-line/40 py-1.5 last:border-none",
                    /(err|gagal|timeout|blokir)/i.test(l)
                      ? "text-loss"
                      : /(beli|jual|untung)/i.test(l)
                        ? "text-profit"
                        : "text-ink/85"
                  )}
                >
                  {l}
                </div>
              ))
            )}
          </div>
        </section>

        {/* Lua Bridge & Friend Share Config */}
        <section className="panel space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Link2 className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-sm font-semibold text-ink">
              Koneksi Script Lua & Share Teman
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="mb-1 text-muted">Endpoint API Ingest (untuk Lua)</div>
              <div className="flex items-center gap-2">
                <code className="num flex-1 truncate rounded-lg border border-line bg-[var(--bg)] px-3 py-2 text-[11px] text-ink">
                  {ingestUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copy("url", ingestUrl)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-[var(--surface-2)] text-ink"
                  aria-label="Salin URL Ingest"
                >
                  {copied === "url" ? (
                    <Check className="h-4 w-4 text-profit" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 text-muted">Bot Ingest Key (`x-bot-key`)</div>
              <div className="flex items-center gap-2">
                <code className="num flex-1 truncate rounded-lg border border-line bg-[var(--bg)] px-3 py-2 text-[11px] text-ink">
                  {botKey || "(set BOT_INGEST_KEY di Vercel Env)"}
                </code>
                <button
                  type="button"
                  disabled={!botKey}
                  onClick={() => copy("key", botKey)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-[var(--surface-2)] text-ink disabled:opacity-40"
                  aria-label="Salin Bot Key"
                >
                  {copied === "key" ? (
                    <Check className="h-4 w-4 text-profit" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="border-t border-line pt-3">
              <div className="mb-1 text-muted">
                Link Publik Read-Only (Khusus Radar Sinyal Teman)
              </div>
              <div className="flex items-center gap-2">
                <code className="num flex-1 truncate rounded-lg border border-line bg-[var(--bg)] px-3 py-2 text-[11px] text-info">
                  {shareUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copy("share", shareUrl)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-[var(--surface-2)] text-ink"
                  aria-label="Salin Link Sinyal Publik"
                >
                  {copied === "share" ? (
                    <Check className="h-4 w-4 text-profit" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                Teman hanya melihat Radar Sinyal +60d & Berita Pasar. Saldo dan
                tombol kontrol Anda 100% tersembunyi.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
