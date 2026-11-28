import crypto from "crypto";
import { NextResponse } from "next/server";
import { CreateCommandRequestSchema, type RemoteCommand } from "@flop/shared";
import { isAdminAuthenticated } from "@/lib/auth";
import { enqueueCommand } from "@/lib/redis";

export async function POST(req: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const parsed = CreateCommandRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid command payload" },
      { status: 400 }
    );
  }

  const command: RemoteCommand = {
    id: crypto.randomBytes(6).toString("hex"),
    accountId: parsed.data.accountId,
    type: parsed.data.type,
    payload: parsed.data.payload,
    createdAt: Date.now(),
  };

  try {
    await enqueueCommand(command);
    return NextResponse.json({ ok: true, command });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to queue command",
      },
      { status: 500 }
    );
  }
}
