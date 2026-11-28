import { NextResponse } from "next/server";
import {
  getBotIngestKey,
  getShareSignalsToken,
  isAdminAuthenticated,
} from "@/lib/auth";
import { getStateBundle } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const url = new URL(req.url);
    const requestedId = url.searchParams.get("accountId");
    const force = url.searchParams.get("force") === "1";
    const bundle = await getStateBundle(requestedId, force);

    return NextResponse.json({
      ok: true,
      serverTime: Date.now(),
      accounts: bundle.accounts,
      activeAccountId: bundle.activeAccountId,
      state: bundle.state,
      equity: bundle.equity,
      pendingCommands: bundle.pendingCommands,
      receipts: bundle.receipts,
      shareToken: getShareSignalsToken(),
      botKey: getBotIngestKey(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Redis read failed",
      },
      { status: 500 }
    );
  }
}
