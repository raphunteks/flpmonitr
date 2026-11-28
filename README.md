# FLOP Monitor — Live Quant Terminal & Remote Control

Monorepo Next.js + TypeScript + `@upstash/redis` untuk memantau bot `FlopTradingAI_Standalone.lua` secara realtime 24/7 (multi-akun, grafik equity 24 jam, radar sinyal +60d/+3m/+5m/+10m, link share teman read-only, dan remote control 2-arah).

## Struktur Monorepo

```text
flop-monitor/
├── packages/shared/   # TypeScript types, Zod schema Lua <-> Web, formatter Rupiah
└── apps/web/          # Next.js App Router SPA + API Routes (/api/ingest, /api/state, /api/command)
```

## Setup Lokal

1. Salin `.env.example` ke `apps/web/.env.local` dan isi kredensial Upstash Redis + `ADMIN_PIN` + `BOT_INGEST_KEY`.
2. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:3000` (PIN default sesuai `ADMIN_PIN`).

## Deploy ke Vercel

1. Import repository GitHub ke Vercel (root monorepo langsung terbaca lewat `vercel.json`).
2. Tambahkan Environment Variables di Vercel Project Settings:
   - `ADMIN_PIN`
   - `BOT_INGEST_KEY`
   - `SESSION_SECRET`
   - `SHARE_SIGNALS_TOKEN`
   - `KV_REST_API_URL` (atau `UPSTASH_REDIS_REST_URL`)
   - `KV_REST_API_TOKEN` (atau `UPSTASH_REDIS_REST_TOKEN`)
3. Setelah deploy, tempel `https://<domain-anda>.vercel.app/api/ingest` dan `BOT_INGEST_KEY` ke tab **Pengaturan** di `FlopTradingAI_Standalone.lua`.
