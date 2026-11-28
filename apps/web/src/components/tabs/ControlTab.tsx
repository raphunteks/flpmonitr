"use client";

import React, { useState } from "react";
import {
  Power,
  ShieldCheck,
  FlaskConical,
  Zap,
  RefreshCw,
  AlertTriangle,
  Brain,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  formatRelativeAge,
  type CommandReceipt,
  type HermesSummary,
  type RemoteCommand,
  type RemoteCommandType,
  type StoredAccountState,
} from "@flop/shared";
import { cn } from "@/lib/utils";

function parseRpShort(input: string): number {
  const s = input.trim().toLowerCase().replace(/,/g, ".").replace(/^rp\s*/i, "");
  const m = s.match(/^([0-9]+(?:\.[0-9]+)?)\s*([kmbjtq]?)$/);
  if (!m) return Number(s.replace(/[^0-9]/g, "")) || 0;
  const val = Number(m[1]);
  const suf = m[2];
  if (suf === "q") return Math.round(val * 1e15);
  if (suf === "t") return Math.round(val * 1e12);
  if (suf === "b" || suf === "m") return Math.round(val * 1e9);
  if (suf === "j") return Math.round(val * 1e6);
  if (suf === "k") return Math.round(val * 1e3);
  return Math.round(val);
}

export function ControlTab({
  state,
  pendingCommands,
  receipts,
  hermes,
  busyCmd,
  onCommand,
}: {
  state: StoredAccountState | null;
  pendingCommands: RemoteCommand[];
  receipts: CommandReceipt[];
  hermes?: HermesSummary;
  busyCmd: string | null;
  onCommand: (type: RemoteCommandType, payload?: Record<string, unknown>) => void;
}) {
  const [walletInput, setWalletInput] = useState("");
  const [panicArmed, setPanicArmed] = useState(false);

  const bot = state?.bot;

  function triggerWallet(type: "TOP_UP" | "WITHDRAW") {
    const rp = parseRpShort(walletInput);
    if (rp < 1000) return;
    onCommand(type, { amountRp: rp });
    setWalletInput("");
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: 2-Way Remote Command Center */}
      <section className="panel space-y-5 p-5 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Remote Command Center (2-Arah)
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Perintah masuk antrean Upstash Redis dan dieksekusi bot Roblox
              dalam 5–12 detik.
            </p>
          </div>
          {pendingCommands.length > 0 && (
            <span className="num rounded-lg bg-warn/15 px-2.5 py-1 text-xs font-semibold text-warn">
              {pendingCommands.length} antrean
            </span>
          )}
        </div>

        {/* Toggle Switch Controls */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            disabled={!state || busyCmd !== null}
            onClick={() =>
              onCommand("TOGGLE_AUTO", { enabled: !bot?.autoTrade })
            }
            className={cn(
              "flex min-h-[60px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-45",
              bot?.autoTrade
                ? "border-[var(--accent)] bg-[var(--accent)]/12"
                : "border-line bg-[var(--bg)] hover:border-muted/50"
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Power
                className={cn(
                  "h-3.5 w-3.5",
                  bot?.autoTrade ? "text-[var(--accent)]" : "text-muted"
                )}
              />
              Auto-Trade
            </span>
            <span
              className={cn(
                "num mt-1 text-xs font-bold",
                bot?.autoTrade ? "text-[var(--accent)]" : "text-muted"
              )}
            >
              {bot?.autoTrade ? "AKTIF" : "MATI"}
            </span>
          </button>

          <button
            type="button"
            disabled={!state || busyCmd !== null}
            onClick={() =>
              onCommand("SET_PAPER", { enabled: !bot?.paperTrade })
            }
            className={cn(
              "flex min-h-[60px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-45",
              bot?.paperTrade
                ? "border-warn bg-warn/12"
                : "border-line bg-[var(--bg)] hover:border-muted/50"
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <FlaskConical
                className={cn(
                  "h-3.5 w-3.5",
                  bot?.paperTrade ? "text-warn" : "text-muted"
                )}
              />
              Mode Akun
            </span>
            <span
              className={cn(
                "num mt-1 text-xs font-bold",
                bot?.paperTrade ? "text-warn" : "text-profit"
              )}
            >
              {bot?.paperTrade ? "LATIHAN" : "AKUN ASLI"}
            </span>
          </button>

          <button
            type="button"
            disabled={!state || busyCmd !== null}
            onClick={() =>
              onCommand("TOGGLE_NO_SELL_LOSS", { enabled: !bot?.noSellAtLoss })
            }
            className={cn(
              "flex min-h-[60px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-45",
              bot?.noSellAtLoss
                ? "border-profit bg-profit/12"
                : "border-line bg-[var(--bg)] hover:border-muted/50"
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <ShieldCheck
                className={cn(
                  "h-3.5 w-3.5",
                  bot?.noSellAtLoss ? "text-profit" : "text-muted"
                )}
              />
              Anti-Jual Minus
            </span>
            <span
              className={cn(
                "num mt-1 text-xs font-bold",
                bot?.noSellAtLoss ? "text-profit" : "text-loss"
              )}
            >
              {bot?.noSellAtLoss ? "TERKUNCI" : "NONAKTIF"}
            </span>
          </button>
        </div>

        {/* Instant Actions */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={!state || busyCmd !== null}
            onClick={() => onCommand("SCAN_NOW")}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-[var(--surface-2)] px-4 text-xs font-semibold text-ink hover:border-[var(--accent)] disabled:opacity-45"
          >
            <Zap className="h-4 w-4 text-[var(--accent)]" />
            Jalankan Scan & Auto-Buy Sekarang
          </button>

          <button
            type="button"
            disabled={!state || busyCmd !== null}
            onClick={() => onCommand("REFRESH_AKUN")}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-[var(--bg)] px-4 text-xs font-semibold text-ink hover:border-[var(--accent)] disabled:opacity-45"
          >
            <RefreshCw className="h-4 w-4 text-info" />
            Paksa Refresh Saldo & Aset FLOP
          </button>
        </div>

        {/* Wallet Remote TopUp / Withdraw */}
        <div className="border-t border-line pt-4">
          <label
            htmlFor="wallet-nominal"
            className="block text-xs font-semibold text-ink"
          >
            Top Up / Tarik Saldo FLOP Jarak Jauh
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="wallet-nominal"
              type="text"
              value={walletInput}
              onChange={(e) => setWalletInput(e.target.value)}
              placeholder="Contoh: 500M, 1T, atau 250000000"
              className="num h-11 flex-1 rounded-xl border border-line bg-[var(--bg)] px-3.5 text-xs text-ink placeholder:text-muted/60 focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!state || busyCmd !== null || parseRpShort(walletInput) < 1000}
                onClick={() => triggerWallet("TOP_UP")}
                className="min-h-[44px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] disabled:opacity-45 sm:flex-none"
              >
                Top Up
              </button>
              <button
                type="button"
                disabled={!state || busyCmd !== null || parseRpShort(walletInput) < 1000}
                onClick={() => triggerWallet("WITHDRAW")}
                className="min-h-[44px] flex-1 rounded-xl border border-line bg-[var(--surface-2)] px-4 text-xs font-semibold text-ink disabled:opacity-45 sm:flex-none"
              >
                Tarik
              </button>
            </div>
          </div>
        </div>

        {/* 2-Step Panic Sell */}
        <div className="border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-loss/35 bg-loss/10 p-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
              <div>
                <div className="text-xs font-bold text-ink">
                  Jual Semua Aset (Panic Sell)
                </div>
                <p className="text-[11px] text-muted">
                  Melikuidasi seluruh posisi aktif pada akun terpilih di Roblox.
                </p>
              </div>
            </div>

            {panicArmed ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!state || busyCmd !== null}
                  onClick={() => {
                    onCommand("PANIC_SELL");
                    setPanicArmed(false);
                  }}
                  className="min-h-[40px] rounded-xl bg-loss px-3.5 text-xs font-bold text-white"
                >
                  Konfirmasi Jual Semua
                </button>
                <button
                  type="button"
                  onClick={() => setPanicArmed(false)}
                  className="min-h-[40px] rounded-xl border border-line bg-[var(--bg)] px-3 text-xs text-muted"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!state}
                onClick={() => setPanicArmed(true)}
                className="min-h-[40px] rounded-xl border border-loss/50 bg-[var(--bg)] px-3.5 text-xs font-semibold text-loss hover:bg-loss hover:text-white disabled:opacity-45"
              >
                Aktifkan Panic Sell
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Right: Hermes AI Brain + Command Execution Receipts */}
      <div className="space-y-4 lg:col-span-5">
        <section className="panel p-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Brain className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-sm font-semibold text-ink">
              Hermes Long-Learner & Akurasi 60d
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-line bg-[var(--bg)] p-2.5">
              <div className="text-[11px] text-muted">Hit-Rate 60d</div>
              <div className="num mt-0.5 text-base font-bold text-profit">
                {hermes?.hitRate60s != null
                  ? `${hermes.hitRate60s.toFixed(0)}%`
                  : "-"}
              </div>
              <div className="num text-[10px] text-muted">
                {hermes?.hitTotal ?? 0} sinyal
              </div>
            </div>

            <div className="rounded-xl border border-line bg-[var(--bg)] p-2.5">
              <div className="text-[11px] text-muted">Bias Kalibrasi</div>
              <div className="num mt-0.5 text-base font-bold text-ink">
                {(hermes?.bias60sPct ?? 0) >= 0 ? "+" : ""}
                {(hermes?.bias60sPct ?? 0).toFixed(2)}%
              </div>
              <div className="num text-[10px] text-muted">
                Koridor {hermes?.rangeHits ?? 0}/{hermes?.rangeTotal ?? 0}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-[var(--bg)] p-2.5">
              <div className="text-[11px] text-muted">Memori Hermes</div>
              <div className="num mt-0.5 text-base font-bold text-info">
                {hermes?.lessonsCount ?? 0}
              </div>
              <div className="truncate text-[10px] text-muted">
                {hermes?.marketRegime || "-"}
              </div>
            </div>
          </div>

          {hermes?.recentLessons && hermes.recentLessons.length > 0 && (
            <div className="mt-3 space-y-1.5 border-t border-line pt-3">
              {hermes.recentLessons.slice(0, 5).map((item, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-[var(--bg)] px-2.5 py-1.5 text-[11px] text-muted"
                >
                  {item}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-ink">
              Status Perintah Remote
            </h2>
            <span className="num text-[11px] text-muted">
              {pendingCommands.length} tunggu · {receipts.length} selesai
            </span>
          </div>

          <div className="max-h-[260px] overflow-y-auto divide-y divide-[oklch(0.24_0.01_250)]">
            {pendingCommands.map((cmd) => (
              <div
                key={cmd.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-warn" />
                  <span className="num font-semibold text-warn">{cmd.type}</span>
                </div>
                <span className="num text-[11px] text-muted">
                  Menunggu ping Lua...
                </span>
              </div>
            ))}

            {receipts.length === 0 && pendingCommands.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted">
                Belum ada perintah remote yang dikirim.
              </div>
            ) : (
              receipts.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {r.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-profit" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-loss" />
                    )}
                    <div className="min-w-0">
                      <span className="num font-semibold text-ink">{r.type}</span>
                      <p className="truncate text-[11px] text-muted">
                        {r.message}
                      </p>
                    </div>
                  </div>
                  <span className="num shrink-0 text-[11px] text-muted">
                    {formatRelativeAge(r.doneAt * (r.doneAt < 1e12 ? 1000 : 1))}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
