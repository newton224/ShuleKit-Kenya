import Link from "next/link";
import {
  ArrowRight,
  Baby,
  BookOpen,
  Download,
  FlaskConical,
  GraduationCap,
  Layers,
  Library,
  Search,
  Shapes,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/empty-state";
import { HeroArt } from "@/components/hero-art";
import { ResourceCard } from "@/components/resource-card";
import { SearchForm } from "@/components/search-form";
import { jsonLd } from "@/lib/format";
import { listResources } from "@/lib/resources";
import { siteConfig } from "@/lib/site";
import { getTaxonomy } from "@/lib/taxonomy-db";

const levelIcons: Record<string, LucideIcon> = {
  "pre-primary": Baby,
  "lower-primary": Shapes,
  "upper-primary": BookOpen,
  "junior-school": FlaskConical,
  "senior-school": GraduationCap,
};

const features: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Smartphone, title: "Convenient digital access", text: "Find what you need from your phone or laptop and get it in minutes, with no travelling or photocopying." },
  { icon: BookOpen, title: "CBC-aligned materials", text: "Every resource is organised by grade, learning area and term, so it is easy to match to your scheme." },
  { icon: Wallet, title: "Affordable resources", text: "Single lesson plans through to term packages, priced in Kenya Shillings so you only pay for what you need." },
  { icon: Layers, title: "Organised learning materials", text: "Clear titles, file formats and descriptions, so you know exactly what you are getting before you buy." },
  { icon: ShieldCheck, title: "Secure M-Pesa payments", text: "Pay with an M-Pesa prompt on your phone. Your order is only confirmed once the payment is verified." },
  { icon: Download, title: "Download anytime", text: "Purchased resources stay in your account, ready to download whenever you need them." },
];

const steps = [
  { n: "1", title: "Find the resource you need", text: "Search or filter by grade, subject, term and resource type." },
  { n: "2", title: "Pay securely using M-Pesa", text: "Approve the payment prompt on your phone with your M-Pesa PIN." },
  { n: "3", title: "Download your resource", text: "Your purchase appears in your account, ready to download straight away." },
];

const suggestions = [
  { label: "Lesson Plans", href: "/resources?category=lesson-plans" },
  { label: "Schemes of Work", href: "/resources?category=schemes-of-work" },
  { label: "Revision Papers", href: "/resources?category=revision-papers" },
  { label: "Exam Papers", href: "/resources?category=exams" },
  { label: "Upper Primary", href: "/resources?level=upper-primary" },
  { label: "Junior School", href: "/resources?level=junior-school" },
  { label: "Free resources", href: "/resources?price=free" },
];

export default async function HomePage() {
  const { categories, levels } = await getTaxonomy();
  const popular = await listResources({ sort: "popular", page: 1 }, 4);
  const items = popular.status === "ok" ? popular.items : [];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      description: siteConfig.description,
      email: siteConfig.contactEmail,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteConfig.url}/resources?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />

      {/* A. Hero */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div>
            <p className="badge mb-5 gap-1.5 px-3 py-1 text-sm">
              <Sparkles className="size-4" aria-hidden="true" />
              Built for Kenya&apos;s Competency-Based Curriculum
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem]">
              Quality CBC Resources. <span className="text-primary">Smarter Teaching.</span> Better Learning.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Discover, access and download carefully organised educational resources designed for Kenya&apos;s Competency-Based Curriculum.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/resources" className="btn btn-accent min-h-12 px-7 text-base">
                Explore Resources
                <ArrowRight className="size-5" aria-hidden="true" />
              </Link>
              <Link href="/register" className="btn btn-outline min-h-12 px-7 text-base">
                Get Started
              </Link>
            </div>
          </div>
          <HeroArt className="mx-auto w-full max-w-md lg:max-w-none" />
        </div>
      </section>

      {/* B. Search */}
      <section aria-labelledby="search-heading" className="container-page">
        <div className="card p-5 sm:p-8">
          <h2 id="search-heading" className="text-2xl sm:text-3xl">
            What are you looking for?
          </h2>
          <p className="mt-1.5 text-muted">Search by resource name, grade, subject, learning area, type or keyword.</p>
          <SearchForm size="lg" id="home-search" className="mt-5" />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-muted">Try:</span>
            {suggestions.map((s) => (
              <Link key={s.href} href={s.href} className="chip">
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* C. Learning levels */}
      <section aria-labelledby="levels-heading" className="container-page mt-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Learning levels</p>
          <h2 id="levels-heading" className="mt-2 text-3xl sm:text-4xl">
            Browse by learning level
          </h2>
          <p className="mt-3 text-muted">From PP1 to Grade 12, find resources for the level you teach.</p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {levels.map((level) => {
            const Icon = levelIcons[level.slug] ?? Library;
            return (
              <li key={level.slug}>
                <Link href={`/resources?level=${level.slug}`} className="card group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-pop">
                  <span className="grid size-12 place-items-center rounded-xl bg-soft text-primary transition group-hover:bg-primary group-hover:text-on-primary">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-xl">{level.name}</h3>
                  <p className="mt-0.5 text-sm font-semibold text-primary">{level.gradeRange}</p>
                  <p className="mt-2 text-sm text-muted">{level.description}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* D. Popular resources */}
      <section aria-labelledby="popular-heading" className="container-page mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <p className="eyebrow">Resources</p>
            <h2 id="popular-heading" className="mt-2 text-3xl sm:text-4xl">
              {items.length > 0 ? "Popular resources" : "Resources"}
            </h2>
          </div>
          <Link href="/resources" className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
            View all resources <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-8">
          {items.length > 0 ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((r) => (
                <li key={r.id}>
                  <ResourceCard resource={r} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={popular.status === "error" ? Search : Library}
              tone={popular.status === "error" ? "error" : "neutral"}
              title={popular.status === "error" ? "Resources are temporarily unavailable" : "New resources are being added"}
              description={
                popular.status === "error"
                  ? "We couldn't load the latest resources. Please try again in a moment."
                  : "Our first CBC resources are being published. Browse by level or type to see what is available."
              }
            >
              <Link href="/resources" className="btn btn-primary">
                Browse resources
              </Link>
            </EmptyState>
          )}
        </div>
      </section>

      {/* E. Categories */}
      <section aria-labelledby="categories-heading" className="container-page mt-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Resource types</p>
          <h2 id="categories-heading" className="mt-2 text-3xl sm:text-4xl">
            Everything a CBC teacher needs
          </h2>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/resources?category=${c.slug}`} className="card group flex h-full items-center gap-3 p-4 transition hover:border-primary hover:shadow-pop sm:flex-col sm:items-start sm:gap-4 sm:p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-primary transition group-hover:bg-primary group-hover:text-on-primary">
                  <CategoryIcon icon={c.icon} className="size-5.5" />
                </span>
                <span className="font-display text-base leading-snug font-bold">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* F. Why ShuleKit */}
      <section aria-labelledby="why-heading" className="mt-20 border-y border-border bg-surface">
        <div className="container-page py-16">
          <div className="max-w-2xl">
            <p className="eyebrow">Why ShuleKit?</p>
            <h2 id="why-heading" className="mt-2 text-3xl sm:text-4xl">
              Less searching. More teaching.
            </h2>
          </div>
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-soft text-primary">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-1 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* G. How it works */}
      <section aria-labelledby="how-heading" className="container-page mt-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 id="how-heading" className="mt-2 text-3xl sm:text-4xl">
            Three simple steps
          </h2>
        </div>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="card p-6">
              <span className="grid size-11 place-items-center rounded-full bg-primary font-display text-lg font-extrabold text-on-primary">{s.n}</span>
              <h3 className="mt-4 text-xl">{s.title}</h3>
              <p className="mt-2 text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* H. Contributor */}
      <section aria-labelledby="contribute-heading" className="container-page mt-20">
        <div className="overflow-hidden rounded-3xl bg-navy px-6 py-12 text-white sm:px-12 sm:py-14 dark:border dark:border-border">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <p className="text-sm font-bold tracking-wide text-accent uppercase">For teachers and educators</p>
              <h2 id="contribute-heading" className="mt-2 text-3xl text-white sm:text-4xl">
                Have quality educational resources? Share your knowledge with Kenya.
              </h2>
              <p className="mt-4 text-lg text-white/80">
                We are building a contributor programme for teachers who create original CBC materials. Tell us you are interested and we will be in touch as it opens.
              </p>
            </div>
            <Link href="/contribute" className="btn btn-accent min-h-12 px-7 text-base">
              Express interest
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
