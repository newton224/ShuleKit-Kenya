import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { getOrderStatus, reconcileOrder } from "@/lib/payment-status";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  if (!rateLimit(`order-status:${user.id}`, 90, 60).allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  // Read as the user: a stranger's order id simply returns nothing.
  let status = await getOrderStatus(id);
  if (!status) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!status.final) {
    await reconcileOrder(id);
    status = (await getOrderStatus(id)) ?? status;
  }
  return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
}
