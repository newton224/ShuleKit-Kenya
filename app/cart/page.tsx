import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <>
      <PageHeader title="Your cart" crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <div className="container-page py-10">
        <CartView />
      </div>
    </>
  );
}
