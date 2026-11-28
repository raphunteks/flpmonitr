import React from "react";
import { getShareSignalsToken } from "@/lib/auth";
import { PublicSignalsView } from "@/components/PublicSignalsView";

export const dynamic = "force-dynamic";

export default async function SignalsPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = (params?.token || getShareSignalsToken()).trim();
  return <PublicSignalsView token={token} />;
}
