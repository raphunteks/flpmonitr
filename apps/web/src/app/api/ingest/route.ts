import { NextResponse } from "next/server";
import { IngestPayloadSchema } from "@flop/shared";
import { verifyBotIngestRequest } from "@/lib/auth";
import { saveAccountSnapshot } from "@/lib/redis";

export async function POST(req: Request) {
  if (!verifyBotIngestRequest(req)) {
    return NextResponse.json(
      { ok: false, error: "Invalid bot ingest key" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const parsed = IngestPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Schema mismatch", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const res = await saveAccountSnapshot(parsed.data);
    return NextResponse.json({
      ok: true,
      accountId: res.accountId,
      serverTime: res.lastSeenAt,
      commands: res.commands,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Redis ingest failed",
      },
      { status: 500 }
    );
  }
}
