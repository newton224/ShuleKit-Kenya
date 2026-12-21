import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, FileCheck2, Handshake, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "About Us",
  description: "ShuleKit Kenya is a marketplace for quality, affordable and well-organised CBC teaching and learning resources.",
  alternates: { canonical: "/about" },
};

const principles = [
  { icon: FileCheck2, title: "Original or properly licensed", text: "We publish only material we created or have permission to distribute. We never copy books, paid notes or other people's papers." },
  { icon: BadgeCheck, title: "Clear and organised", text: "Every resource states its grade, learning area, term, format and size, so you know what you are buying." },
  { icon: ShieldCheck, title: "Secure by design", text: "Payments are verified before access is granted, and paid files are kept private and delivered only to the people who bought them." },
  { icon: Handshake, title: "Fair to teachers", text: "Prices are set in Kenya Shillings and kept affordable. We are building a way for teachers to share and earn from their own work." },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About us"
        title="Empowering Teachers. Inspiring Learners."
        description="ShuleKit Kenya is a digital marketplace that makes quality CBC teaching and learning resources easy to find, affordable to buy and quick to download."
        crumbs={[{ label: "Home", href: "/" }, { label: "About us" }]}
      />
      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5 text-[1.05rem] leading-7 text-foreground/90">
            <h2 className="text-2xl text-foreground">Why we exist</h2>
            <p>
              Planning for the Competency-Based Curriculum takes time: lesson plans, schemes of work, assessments, notes and activities for every learning area
              and term. Good materials are often scattered across WhatsApp groups, photocopied papers and files of unknown origin.
            </p>
            <p>
              ShuleKit Kenya brings carefully organised resources into one place. Search by grade, subject, term or type, pay with M-Pesa, and download what you
              need from your account whenever you need it.
            </p>
            <h2 className="pt-4 text-2xl text-foreground">Who it is for</h2>
            <p>
              Teachers and schools planning and assessing; parents supporting learning at home; and learners revising with well-structured material.
            </p>
            <h2 className="pt-4 text-2xl text-foreground">An independent publisher</h2>
            <p>
              Our resources are written for the CBC, but ShuleKit Kenya is independent. Resources are not endorsed or approved by KICD or the Ministry of
              Education unless a resource states otherwise.
            </p>
          </div>

          <ul className="grid gap-4 self-start">
            {principles.map(({ icon: Icon, title, text }) => (
              <li key={title} className="card flex gap-4 p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-primary">
                  <Icon className="size-5.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-1 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card mt-12 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl">Ready to find your next resource?</h2>
            <p className="mt-1 text-muted">Browse by level, subject or type.</p>
          </div>
          <Link href="/resources" className="btn btn-accent">
            Browse resources
          </Link>
        </div>
      </div>
    </>
  );
}
