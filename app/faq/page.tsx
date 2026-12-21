import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { jsonLd } from "@/lib/format";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers to common questions about buying, paying for and downloading CBC resources on ShuleKit Kenya.",
  alternates: { canonical: "/faq" },
};

const faqs: { q: string; a: string }[] = [
  {
    q: "What is ShuleKit Kenya?",
    a: "ShuleKit Kenya is an online marketplace for CBC teaching and learning resources, such as lesson plans, schemes of work, exam papers, notes and worksheets. You can find a resource, pay with M-Pesa and download it from your account.",
  },
  {
    q: "Are the resources aligned to the CBC?",
    a: "Yes. Resources are organised by CBC grade, learning area and term and written for the Competency-Based Curriculum. ShuleKit Kenya is an independent publisher, so resources are not endorsed by KICD or the Ministry of Education unless a resource says so.",
  },
  {
    q: "Do I need an account to buy?",
    a: "Yes. An account keeps your purchases safe, so you can download them again whenever you need to. Registration only needs your name, email address and a password.",
  },
  {
    q: "How do I pay?",
    a: "You pay with M-Pesa. At checkout, enter your M-Pesa phone number and you will receive a payment prompt on your phone. Approve it with your M-Pesa PIN. We never see or store your PIN.",
  },
  {
    q: "When can I download my resource?",
    a: "As soon as your payment is confirmed. We only unlock a download after Safaricom confirms your payment, so please wait on the payment status screen until it updates.",
  },
  {
    q: "I paid but I cannot download my resource. What should I do?",
    a: "Open My Purchases in your account and refresh after a minute. If it is still missing, email us your M-Pesa transaction code and we will sort it out. If we cannot fix it, you will get a refund.",
  },
  {
    q: "Can I share a resource with other teachers?",
    a: "Resources are licensed for use by the person who bought them, including printing for learners in their own classes. Sharing files with other people is not allowed. If your school needs a licence for several teachers, please contact us.",
  },
  {
    q: "Can I get a refund?",
    a: "We refund or fix purchases when a file is corrupted, is not as described, was charged twice, or was paid for but not delivered. Our refund policy has the full details.",
  },
  {
    q: "What file formats do you use?",
    a: "Each resource page shows the file format (such as PDF or Word) and file size before you buy.",
  },
  {
    q: "Are there free resources?",
    a: "Some resources may be free. Use the Free only option in the price filter on the resources page to see them.",
  },
  {
    q: "I am a teacher. Can I sell my own resources?",
    a: "We are building a contributor programme for teachers who create original CBC materials. You can tell us you are interested and we will be in touch when it opens.",
  },
];

export default function FaqPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <PageHeader
        eyebrow="FAQs"
        title="Frequently asked questions"
        description="Quick answers about finding, buying and downloading resources."
        crumbs={[{ label: "Home", href: "/" }, { label: "FAQs" }]}
      />
      <div className="container-page py-10">
        <div className="max-w-3xl space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="card group open:shadow-pop">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-5 shrink-0 text-primary transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-5 text-foreground/90">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-muted">
          Still need help? Email{" "}
          <a href={`mailto:${siteConfig.contactEmail}`} className="font-semibold text-primary underline">
            {siteConfig.contactEmail}
          </a>{" "}
          or visit our{" "}
          <Link href="/contact" className="font-semibold text-primary underline">
            contact page
          </Link>
          .
        </p>
      </div>
    </>
  );
}
