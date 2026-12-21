import { NextResponse } from "next/server";
import { adminContext, audit } from "@/lib/admin";
import { parseRange, rangeInstants } from "@/lib/admin/report-range";
import { toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = await adminContext(); // 404 for non-admins, login redirect when signed out
  const url = new URL(request.url);
  const range = parseRange(url.searchParams.get("from") ?? undefined, url.searchParams.get("to") ?? undefined);
  const kind = url.searchParams.get("kind") === "daily" ? "daily" : "sales";
  let csv: string;

  if (kind === "daily") {
    const { data, error } = await ctx.db.rpc("admin_report", { p_from: range.from, p_to: range.to });
    if (error) return new NextResponse("Report failed", { status: 500 });
    const daily = (data as { daily: { day: string; orders: number; revenue: number }[] }).daily;
    csv = toCsv(["Date", "Paid orders", "Revenue (KSh)"], daily.map((d) => [d.day, d.orders, d.revenue]));
  } else {
    const { start, end } = rangeInstants(range);
    const { data, error } = await ctx.db
      .from("payments")
      .select("amount,phone_number,mpesa_receipt_number,updated_at,order:orders(order_number,items:order_items(resource:resources(title))),profile:profiles(email,full_name)")
      .eq("transaction_status", "success")
      .gte("updated_at", start)
      .lte("updated_at", end)
      .order("updated_at", { ascending: true })
      .limit(10000);
    if (error) return new NextResponse("Report failed", { status: 500 });
    const rows = (data ?? []) as unknown as { amount: number; phone_number: string; mpesa_receipt_number: string; updated_at: string; order: { order_number: string; items: { resource: { title: string } | null }[] } | null; profile: { email: string; full_name: string } | null }[];
    csv = toCsv(
      ["Paid at (Kenya time)", "Order", "Customer", "Email", "Phone", "Items", "Amount (KSh)", "M-Pesa receipt"],
      rows.map((r) => [
        new Date(r.updated_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" }),
        r.order?.order_number, r.profile?.full_name, r.profile?.email, r.phone_number,
        r.order?.items.map((i) => i.resource?.title ?? "").join("; "), r.amount, r.mpesa_receipt_number,
      ]),
    );
  }
  await audit(ctx, "report.export", "report", null, { kind, ...range });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="shulekit-${kind}-${range.from}-to-${range.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
