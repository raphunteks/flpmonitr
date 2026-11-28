import React from "react";
import { isAdminAuthenticated } from "@/lib/auth";
import { FlopDashboard } from "@/components/FlopDashboard";
import { PinGate } from "@/components/PinGate";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const authed = await isAdminAuthenticated();
  if (!authed) return <PinGate />;
  return <FlopDashboard />;
}
