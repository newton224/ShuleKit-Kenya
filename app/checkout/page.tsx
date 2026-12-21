import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/checkout-view";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { profile } = await requireUser("/checkout");
  return (
    <>
      <PageHeader title="Checkout" crumbs={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      <div className="container-page py-10">
        <CheckoutView defaultPhone={profile.phone ?? ""} />
      </div>
    </>
  );
}
