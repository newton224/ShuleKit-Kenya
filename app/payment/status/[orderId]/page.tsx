import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { PaymentStatus } from "@/components/checkout/payment-status";
import { requireUser } from "@/lib/auth";
import { getOrderStatus } from "@/lib/payment-status";

export const metadata: Metadata = { title: "Payment status", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PaymentStatusPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!z.uuid().safeParse(orderId).success) notFound();
  await requireUser(`/payment/status/${orderId}`);

  const status = await getOrderStatus(orderId); // read as the user: other people's orders are invisible
  if (!status) notFound();

  return (
    <>
      <PageHeader title="Payment status" crumbs={[{ label: "Home", href: "/" }, { label: "Payment" }]} />
      <div className="container-page py-10">
        <PaymentStatus initial={status} />
      </div>
    </>
  );
}
