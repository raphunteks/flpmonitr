import { NextResponse } from "next/server";
import { setAdminCookie, verifyPin } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { pin?: string };
  try {
    body = (await req.json()) as { pin?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid" },
      { status: 400 }
    );
  }

  const pin = String(body?.pin ?? "");
  if (!verifyPin(pin)) {
    return NextResponse.json(
      { ok: false, error: "PIN Admin salah" },
      { status: 401 }
    );
  }

  await setAdminCookie();
  return NextResponse.json({ ok: true });
}
