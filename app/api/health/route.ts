import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness probe for hosts, Docker and uptime monitors. Deliberately reveals nothing about configuration. */
export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
