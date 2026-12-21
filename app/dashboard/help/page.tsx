import type { Metadata } from "next";
import Link from "next/link";
import { CircleHelp, Mail, ReceiptText } from "lucide-react";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Help and Support" };

export default function HelpPage() {
  const items = [
    { href: "/faq", Icon: CircleHelp, title: "Frequently asked questions", text: "Quick answers about buying, paying and downloading." },
    { href: "/refund-policy", Icon: ReceiptText, title: "Refund policy", text: "When we refund or fix a purchase, and how to ask." },
    {
      href: `mailto:${siteConfig.contactEmail}?subject=Support%20request`,
      Icon: Mail,
      title: "Email support",
      text: "Include your M-Pesa transaction code and the resource title if your question is about a payment.",
    },
  ];
  return (
    <section aria-labelledby="help-heading">
      <h2 id="help-heading" className="mb-4 text-2xl">
        Help and support
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map(({ href, Icon, title, text }) => (
          <li key={title}>
            <Link href={href} className="card flex h-full gap-4 p-5 transition hover:border-primary">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-lg font-bold">{title}</span>
                <span className="mt-1 block text-muted">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
