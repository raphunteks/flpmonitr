import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "flop_admin_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 hari

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.KV_REST_API_TOKEN ||
    "flop-monitor-local-dev-secret"
  );
}

export function getAdminPin(): string {
  return (process.env.ADMIN_PIN || "999").trim();
}

export function getBotIngestKey(): string {
  return (process.env.BOT_INGEST_KEY || "").trim();
}

export function getShareSignalsToken(): string {
  return (process.env.SHARE_SIGNALS_TOKEN || "flop-radar-999").trim();
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyPin(inputPin: string): boolean {
  return safeEqual(inputPin.trim(), getAdminPin());
}

export function signSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC;
  const payload = `admin.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, expRaw, sig] = parts;
  if (role !== "admin") return false;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${role}.${expRaw}`)
    .digest("hex");
  return safeEqual(sig, expected);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function setAdminCookie(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, signSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function clearAdminCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export function verifyBotIngestRequest(req: Request): boolean {
  const expected = getBotIngestKey();
  if (!expected) return true; // shortcut: jika BOT_INGEST_KEY kosong di dev lokal, izinkan ingest
  const headerKey =
    req.headers.get("x-bot-key") ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";
  return safeEqual(headerKey.trim(), expected);
}
