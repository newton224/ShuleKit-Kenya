import type { Metadata } from "next";
import { BadgeCheck, FileUp, Wallet } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Become a Contributor",
  description: "Register your interest in sharing original CBC resources with teachers across Kenya through ShuleKit Kenya.",
  alternates: { canonical: "/contribute" },
};

const steps = [
  { icon: FileUp, title: "Share original work", text: "Submit resources you created yourself, such as lesson plans, schemes of work, notes, worksheets and assessments." },
  { icon: BadgeCheck, title: "Reviewed before publishing", text: "Every contributed resource is checked by our team before it goes live, so quality and rights stay protected." },
  { icon: Wallet, title: "Earn from your work", text: "Contributors will earn a share of each sale. Terms will be confirmed before the programme opens." },
];

export default function ContributePage() {
  const subject = encodeURIComponent("ShuleKit contributor interest");
  const body = encodeURIComponent(
    "Hello ShuleKit team,\n\nI am interested in becoming a contributor.\n\nName:\nSchool / organisation:\nGrades and learning areas I teach:\nTypes of resources I create:\n\nThank you.",
  );

  return (
    <>
      <PageHeader
        eyebrow="Contributors"
        title="Share your knowledge with Kenya"
        description="We are building a programme for teachers who create original CBC resources. It is not open yet, but you can tell us you are interested."
        crumbs={[{ label: "Home", href: "/" }, { label: "Become a contributor" }]}
      />
      <div className="container-page py-12">
        <ul className="grid gap-5 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }) => (
            <li key={title} className="card p-6">
              <span className="grid size-12 place-items-center rounded-xl bg-soft text-primary">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl">{title}</h2>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ul>

        <div className="card mt-10 flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl">
            <h2 className="text-2xl">Register your interest</h2>
            <p className="mt-2 text-muted">
              Send us a short email with your name, the grades and learning areas you teach, and the kind of resources you create. We will contact you when
              contributor applications open.
            </p>
          </div>
          <a href={`mailto:${siteConfig.contactEmail}?subject=${subject}&body=${body}`} className="btn btn-accent min-h-12 px-7 text-base">
            Email us your interest
          </a>
        </div>
      </div>
    </>
  );
}
