import { NextResponse } from "next/server";
import { getShareSignalsToken } from "@/lib/auth";
import { getPublicSignalsSnapshot } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = (url.searchParams.get("token") || "").trim();
  const expected = getShareSignalsToken();

  if (expected && token !== expected) {
    return NextResponse.json(
      { ok: false, error: "Token akses sinyal tidak valid" },
      { status: 401 }
    );
  }

  try {
    const data = await getPublicSignalsSnapshot();
    return NextResponse.json({
      ok: true,
      serverTime: Date.now(),
      data,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat sinyal",
      },
      { status: 500 }
    );
  }
}
