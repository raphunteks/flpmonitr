import { NextResponse } from "next/server";
import {
  getBotIngestKey,
  getShareSignalsToken,
  isAdminAuthenticated,
} from "@/lib/auth";
import { getAccountDetail, listAccountsOverview } from "@/lib/redis";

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
    const accounts = await listAccountsOverview();
    const activeAccountId =
      requestedId && accounts.some((a) => a.accountId === requestedId)
        ? requestedId
        : accounts[0]?.accountId ?? null;

    const detail = activeAccountId
      ? await getAccountDetail(activeAccountId)
      : { state: null, equity: [], pendingCommands: [], receipts: [] };

    const botKey = getBotIngestKey();

    return NextResponse.json({
      ok: true,
      serverTime: Date.now(),
      accounts,
      activeAccountId,
      state: detail.state,
      equity: detail.equity,
      pendingCommands: detail.pendingCommands,
      receipts: detail.receipts,
      shareToken: getShareSignalsToken(),
      botKey,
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
