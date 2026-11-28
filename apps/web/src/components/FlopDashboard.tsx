"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Radio,
  Briefcase,
  SlidersHorizontal,
  Terminal,
  Eye,
  EyeOff,
  LogOut,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import {
  formatRelativeAge,
  isAccountOnline,
  type AccountOverviewItem,
  type CommandReceipt,
  type EquityPoint,
  type RemoteCommand,
  type RemoteCommandType,
  type StoredAccountState,
} from "@flop/shared";
import { BrandMark } from "@/components/BrandMark";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { RadarTab } from "@/components/tabs/RadarTab";
import { PortfolioTab } from "@/components/tabs/PortfolioTab";
import { ControlTab } from "@/components/tabs/ControlTab";
import { LogsAccountsTab } from "@/components/tabs/LogsAccountsTab";
import { cn } from "@/lib/utils";

type TabId = "overview" | "radar" | "portfolio" | "control" | "logs";

const TABS: Array<{ id: TabId; label: string; short: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Ringkasan", short: "Ringkas", icon: Activity },
  { id: "radar", label: "Radar Sinyal", short: "Sinyal", icon: Radio },
  { id: "portfolio", label: "Portofolio", short: "Dompet", icon: Briefcase },
  { id: "control", label: "Kontrol Bot", short: "Kontrol", icon: SlidersHorizontal },
  { id: "logs", label: "Log & Akun", short: "Log", icon: Terminal },
];

interface ApiStateResponse {
  ok: boolean;
  serverTime: number;
  accounts: AccountOverviewItem[];
  activeAccountId: string | null;
  state: StoredAccountState | null;
  equity: EquityPoint[];
  pendingCommands: RemoteCommand[];
  receipts: CommandReceipt[];
  shareToken: string;
  botKey: string;
  error?: string;
}

export function FlopDashboard() {
  const [tab, setTab] = useState<TabId>("overview");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [data, setData] = useState<ApiStateResponse | null>(null);
  const [masked, setMasked] = useState(false);
  const [busyCmd, setBusyCmd] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const [origin, setOrigin] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const fastPollLeftRef = useRef(0);

  useEffect(() => {
    setOrigin(window.location.origin);
    const id = setInterval(() => {
      if (!document.hidden) setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const fetchState = useCallback(async (targetId: string | null, force = false) => {
    if (force) setRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (targetId) params.set("accountId", targetId);
      if (force) params.set("force", "1");
      const qs = params.toString() ? `?${params.toString()}` : "";
      const res = await fetch(`/api/state${qs}`, { cache: "no-store" });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      const json = (await res.json()) as ApiStateResponse;
      if (json.ok) {
        setData(json);
        if (!targetId && json.activeAccountId) {
          setAccountId(json.activeAccountId);
        }
      }
    } catch {
      /* transient poll failure */
    } finally {
      if (force) setRefreshing(false);
    }
  }, []);

  // Eco Polling (hemat kuota Vercel/Upstash): 15d normal, 0 request saat tab hidden, 5d sementara sesaat setelah kirim command!
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const schedule = () => {
      if (!alive) return;
      const delay = fastPollLeftRef.current > 0 ? 5000 : 15000;
      timer = setTimeout(async () => {
        if (!alive) return;
        if (!document.hidden) {
          if (fastPollLeftRef.current > 0) fastPollLeftRef.current -= 1;
          await fetchState(accountId, false);
        }
        schedule();
      }, delay);
    };

    fetchState(accountId, false);
    schedule();

    const onVis = () => {
      if (!document.hidden && alive) fetchState(accountId, false);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [accountId, fetchState]);

  async function sendCommand(
    type: RemoteCommandType,
    payload?: Record<string, unknown>
  ) {
    const target = data?.activeAccountId;
    if (!target) return;
    setBusyCmd(type);
    try {
      const res = await fetch("/api/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: target, type, payload }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && json.ok) {
        fastPollLeftRef.current = 4; // fast-poll 5d x 4x agar receipt eksekusi cepat muncul
        setToast({
          ok: true,
          msg: `Perintah ${type} masuk antrean — menunggu ping Lua.`,
        });
        fetchState(target, true);
      } else {
        setToast({ ok: false, msg: json.error || "Gagal mengirim perintah." });
      }
    } catch {
      setToast({ ok: false, msg: "Koneksi gagal saat mengirim perintah." });
    } finally {
      setBusyCmd(null);
      setTimeout(() => setToast(null), 3500);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.reload();
  }

  const state = data?.state ?? null;
  const online = state ? isAccountOnline(state.lastSeenAt, nowMs) : false;
  const sisa = state?.bot.sisaDetik ?? 60;
  const pulsePct = Math.max(2, Math.min(100, ((60 - sisa) / 60) * 100));
  const shareUrl = `${origin}/signals?token=${encodeURIComponent(data?.shareToken || "flop-radar-999")}`;

  return (
    <div className="min-h-[100dvh] bg-bg pb-20 lg:pb-8">
      {/* Persistent Top Command Strip + Unforgettable 60s Market Pulse Ribbon */}
      <header className="sticky top-0 z-30 border-b border-line bg-[var(--bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-base font-bold tracking-tight text-ink">
                  FLOP Monitor
                </h1>
                <span
                  className={cn(
                    "num inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold",
                    online
                      ? "bg-profit/15 text-profit"
                      : "bg-loss/15 text-loss"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      online ? "bg-profit live-dot" : "bg-loss"
                    )}
                  />
                  {state
                    ? online
                      ? `LIVE · ${formatRelativeAge(state.lastSeenAt, nowMs)}`
                      : `OFFLINE · ${formatRelativeAge(state.lastSeenAt, nowMs)}`
                    : "MENUNGGU BOT"}
                </span>
              </div>
              <div className="num text-[11px] text-muted">
                Tick {String(sisa).padStart(2, "0")}d ·{" "}
                {state?.bot.autoTrade ? "Auto-Trade AKTIF" : "Auto-Trade MATI"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data && data.accounts.length > 0 && (
              <div className="relative">
                <select
                  aria-label="Pilih akun Roblox"
                  value={data.activeAccountId || ""}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="h-9 appearance-none rounded-xl border border-line bg-[var(--surface-1)] pl-3 pr-8 text-xs font-semibold text-ink focus:border-[var(--accent)] focus:outline-none"
                >
                  {data.accounts.map((a) => (
                    <option key={a.accountId} value={a.accountId}>
                      {a.displayName} {a.online ? "(ON)" : "(OFF)"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-muted" />
              </div>
            )}

            <button
              type="button"
              onClick={() => fetchState(accountId, true)}
              aria-label="Refresh data sekarang"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-[var(--surface-1)] text-muted transition-colors hover:text-[var(--accent)]"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </button>

            <button
              type="button"
              onClick={() => setMasked((m) => !m)}
              aria-label={masked ? "Tampilkan saldo" : "Sembunyikan saldo"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-[var(--surface-1)] text-muted transition-colors hover:text-ink"
            >
              {masked ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-[var(--surface-1)] text-muted transition-colors hover:text-loss"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Desktop 5-Tab Bar */}
        <nav
          aria-label="Navigasi utama"
          className="mx-auto hidden max-w-7xl items-center gap-1 px-4 pb-2.5 lg:flex"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors duration-150",
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-muted hover:bg-[var(--surface-1)] hover:text-ink"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* 60s Market Pulse Ribbon */}
        <div className="h-[2px] w-full bg-[var(--surface-1)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-500 ease-out"
            style={{ width: `${pulsePct}%` }}
          />
        </div>
      </header>

      {/* Live Toast */}
      {toast && (
        <div className="mx-auto max-w-7xl px-4 pt-3">
          <div
            className={cn(
              "rounded-xl border px-3.5 py-2.5 text-xs font-medium",
              toast.ok
                ? "border-profit/40 bg-profit/10 text-profit"
                : "border-loss/40 bg-loss/10 text-loss"
            )}
          >
            {toast.msg}
          </div>
        </div>
      )}

      {/* Active Tab Content */}
      <main className="mx-auto max-w-7xl px-4 py-5">
        {tab === "overview" && (
          <OverviewTab
            state={state}
            equity={data?.equity ?? []}
            accounts={data?.accounts ?? []}
            masked={masked}
            online={online}
            busyCmd={busyCmd}
            onCommand={sendCommand}
            onSelectAccount={(id) => setAccountId(id)}
          />
        )}

        {tab === "radar" && (
          <RadarTab
            market={state?.market ?? []}
            holdings={state?.holdings ?? []}
            hermes={state?.hermes}
            shareUrl={shareUrl}
            busyCmd={busyCmd}
            onCommand={sendCommand}
          />
        )}

        {tab === "portfolio" && (
          <PortfolioTab
            holdings={state?.holdings ?? []}
            history={state?.history ?? []}
            news={state?.news ?? []}
            sultanBoard={state?.sultanBoard ?? []}
            masked={masked}
            busyCmd={busyCmd}
            onCommand={sendCommand}
          />
        )}

        {tab === "control" && (
          <ControlTab
            state={state}
            pendingCommands={data?.pendingCommands ?? []}
            receipts={data?.receipts ?? []}
            hermes={state?.hermes}
            busyCmd={busyCmd}
            onCommand={sendCommand}
          />
        )}

        {tab === "logs" && (
          <LogsAccountsTab
            accounts={data?.accounts ?? []}
            activeAccountId={data?.activeAccountId ?? null}
            logs={state?.logs ?? []}
            masked={masked}
            botKey={data?.botKey ?? ""}
            shareUrl={shareUrl}
            origin={origin}
            onSelectAccount={(id) => setAccountId(id)}
          />
        )}
      </main>

      {/* Thumb-First Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-[var(--bg)]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors",
                active ? "text-[var(--accent)]" : "text-muted"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{t.short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
