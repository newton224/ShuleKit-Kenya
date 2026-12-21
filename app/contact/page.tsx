import type { Metadata } from "next";
import Link from "next/link";
import { CircleHelp, CreditCard, Mail, Store } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with ShuleKit Kenya about orders, payments, resources, school licences and contributions.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const email = siteConfig.contactEmail;
  const topics = [
    { icon: CreditCard, title: "Payments and downloads", text: "Include your M-Pesa transaction code and the title of the resource." },
    { icon: CircleHelp, title: "Questions about a resource", text: "Tell us the resource title and what you would like to know." },
    { icon: Store, title: "School licences and contributions", text: "Tell us about your school or the resources you would like to share." },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="We'd love to hear from you"
        description="Email us and we will reply as soon as we can."
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />
      <div className="container-page grid gap-8 py-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="card self-start p-6 sm:p-8">
          <span className="grid size-12 place-items-center rounded-xl bg-soft text-primary">
            <Mail className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-2xl">Email</h2>
          <p className="mt-1 text-muted">The fastest way to reach us.</p>
          <a href={`mailto:${email}`} className="mt-4 inline-block font-display text-xl font-bold break-all text-primary hover:underline">
            {email}
          </a>
          <div className="mt-6">
            <a href={`mailto:${email}`} className="btn btn-primary">
              Send an email
            </a>
          </div>
        </div>

        <div>
          <h2 className="text-2xl">What to include</h2>
          <ul className="mt-5 space-y-4">
            {topics.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-primary">
                  <Icon className="size-5.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg">{title}</h3>
                  <p className="text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-muted">
            Many answers are on our{" "}
            <Link href="/faq" className="font-semibold text-primary underline">
              FAQ page
            </Link>
            , and refund rules are in our{" "}
            <Link href="/refund-policy" className="font-semibold text-primary underline">
              refund policy
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
