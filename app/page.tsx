import Link from "next/link";
import {
  ArrowRight, Baby, BookOpen, Download, FlaskConical, GraduationCap,
  Layers, Library, Search, ShieldCheck, Smartphone, Sparkles, Wallet,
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
  "lower-primary": ShapesIcon,
  "upper-primary": BookOpen,
  "junior-school": FlaskConical,
  "senior-school": GraduationCap,
};
function ShapesIcon(props: React.ComponentProps<LucideIcon>) {
  return <Layers {...props} />;
}

const features = [
  { icon: Smartphone, title: "Made for everyday teaching", text: "Find and organise useful classroom materials from your phone, tablet or computer." },
  { icon: BookOpen, title: "Built around the Kenyan CBC", text: "Browse by learning level, grade, subject, term and resource type." },
  { icon: Wallet, title: "Prices in Kenya shillings", text: "See clear prices before checkout, with resources for different budgets." },
  { icon: ShieldCheck, title: "A careful checkout", text: "Payment status is verified before an order is marked as paid." },
  { icon: Download, title: "Your resources in one place", text: "Access eligible purchases from your account and download them when you need them." },
  { icon: Layers, title: "A growing teaching library", text: "Discover lesson plans, schemes, assessments, notes and classroom activities." },
];

const suggestions = [
  { label: "Lesson plans", href: "/resources?category=lesson-plans" },
  { label: "Schemes of work", href: "/resources?category=schemes-of-work" },
  { label: "Revision papers", href: "/resources?category=revision-papers" },
  { label: "Exam papers", href: "/resources?category=exams" },
  { label: "Junior school", href: "/resources?level=junior-school" },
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

      <section className="home-hero relative isolate overflow-hidden">
        <div className="hero-orb hero-orb-one" aria-hidden="true" />
        <div className="hero-orb hero-orb-two" aria-hidden="true" />
        <div className="container-page relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.08fr_.92fr] lg:py-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white/90 shadow-sm backdrop-blur">
              <Sparkles className="size-4 text-amber-300" aria-hidden="true" />
              A resource hub for Kenya's CBC classrooms
            </div>
            <h1 className="mt-6 text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.7rem]">
              Teach with confidence.
              <span className="mt-1 block text-amber-300">Find the right resources.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-blue-50/85 sm:text-lg sm:leading-8">
              A growing digital library for Kenyan teachers, schools, parents and learners — bringing CBC learning materials together in one simple place.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/resources" className="btn btn-accent min-h-13 rounded-xl px-7 text-base shadow-lg shadow-black/10">
                Explore the library <ArrowRight className="size-5" aria-hidden="true" />
              </Link>
              <Link href="/register" className="btn min-h-13 rounded-xl border border-white/25 bg-white/10 px-7 text-base text-white hover:bg-white/15">
                Create a free account
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-blue-50/80">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-emerald-300" /> Secure account access</span>
              <span className="inline-flex items-center gap-2"><Wallet className="size-4 text-amber-300" /> KSh pricing</span>
              <span className="inline-flex items-center gap-2"><Download className="size-4 text-sky-200" /> Digital downloads</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[33rem] lg:max-w-none">
            <div className="hero-art-frame relative rounded-[2rem] border border-white/15 bg-white/10 p-3 shadow-2xl shadow-slate-950/20 backdrop-blur-sm sm:p-5">
              <div className="rounded-[1.5rem] bg-white p-3 sm:p-5">
                <HeroArt className="mx-auto w-full" />
              </div>
              <div className="absolute -bottom-5 -left-2 rounded-2xl border border-white/15 bg-white px-4 py-3 text-slate-900 shadow-xl sm:-left-7">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Your teaching toolkit</p>
                <p className="mt-1 text-sm font-extrabold">Plan · Teach · Assess</p>
              </div>
              <div className="absolute -top-4 -right-2 rounded-2xl bg-amber-300 px-4 py-3 text-slate-900 shadow-xl sm:-right-5">
                <p className="text-xs font-bold">Made for Kenya</p>
                <p className="text-lg font-black leading-tight">CBC / CBE</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page relative z-10 -mt-5">
        <div className="search-panel rounded-2xl border border-border bg-surface p-5 shadow-xl shadow-slate-900/5 sm:p-7">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Find what you need</p>
              <h2 className="mt-1 text-2xl sm:text-3xl">Search the teaching library</h2>
              <p className="mt-2 text-sm text-muted">Search by grade, subject, term, resource type or keyword.</p>
            </div>
            <Link href="/resources" className="hidden items-center gap-1 text-sm font-bold text-primary hover:underline sm:inline-flex">
              Browse everything <ArrowRight className="size-4" />
            </Link>
          </div>
          <SearchForm size="lg" id="home-search" className="mt-5" />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-bold tracking-wide text-muted uppercase">Popular searches</span>
            {suggestions.map((s) => (
              <Link key={s.href} href={s.href} className="chip">{s.label}</Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="levels-heading" className="container-page mt-20 sm:mt-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">Explore the curriculum</p>
            <h2 id="levels-heading" className="mt-2 text-3xl sm:text-4xl">Resources for every learning stage</h2>
            <p className="mt-3 text-muted">Move straight to the level you teach or support, from pre-primary through senior school.</p>
          </div>
          <Link href="/grades" className="inline-flex items-center gap-2 font-bold text-primary hover:underline">View all levels <ArrowRight className="size-4" /></Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {levels.map((level) => {
            const Icon = levelIcons[level.slug] ?? Library;
            return (
              <li key={level.slug}>
                <Link href={`/resources?level=${level.slug}`} className="level-card group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-pop">
                  <span className="grid size-12 place-items-center rounded-2xl bg-soft text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg">{level.name}</h3>
                  <p className="mt-1 text-xs font-extrabold tracking-wide text-primary uppercase">{level.gradeRange}</p>
                  <p className="mt-3 text-sm leading-6 text-muted">{level.description}</p>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-primary">Explore level <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="popular-heading" className="container-page mt-20 sm:mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The resource library</p>
            <h2 id="popular-heading" className="mt-2 text-3xl sm:text-4xl">{items.length ? "Explore popular resources" : "A library built for real classrooms"}</h2>
            <p className="mt-3 max-w-xl text-muted">Practical materials to support lesson preparation, classroom activities and assessment.</p>
          </div>
          <Link href="/resources" className="inline-flex items-center gap-2 font-bold text-primary hover:underline">View all resources <ArrowRight className="size-4" /></Link>
        </div>
        <div className="mt-8">
          {items.length ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((resource) => <li key={resource.id}><ResourceCard resource={resource} /></li>)}
            </ul>
          ) : (
            <EmptyState
              icon={popular.status === "error" ? Search : Library}
              tone={popular.status === "error" ? "error" : "neutral"}
              title={popular.status === "error" ? "The library is temporarily unavailable" : "The library is getting ready"}
              description={popular.status === "error" ? "We couldn't load the latest resources. Please try again shortly." : "New learning materials are being prepared. Browse the catalogue by level or resource type as the collection grows."}
            >
              <Link href="/resources" className="btn btn-primary">Explore the library</Link>
            </EmptyState>
          )}
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="container-page mt-20 sm:mt-24">
        <div className="max-w-2xl">
          <p className="eyebrow">Browse by resource type</p>
          <h2 id="categories-heading" className="mt-2 text-3xl sm:text-4xl">The materials that keep learning moving</h2>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link href={`/resources?category=${category.slug}`} className="group flex h-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card sm:flex-col sm:items-start sm:p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-primary transition group-hover:bg-primary group-hover:text-white">
                  <CategoryIcon icon={category.icon} className="size-5" />
                </span>
                <span className="font-display text-sm font-extrabold leading-snug sm:text-base">{category.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="why-heading" className="mt-20 border-y border-border bg-surface sm:mt-24">
        <div className="container-page py-16 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Why ShuleKit</p>
            <h2 id="why-heading" className="mt-2 text-3xl sm:text-4xl">Less time searching. More time teaching.</h2>
            <p className="mt-4 text-muted">A simpler way to discover, organise and access learning materials for the Kenyan classroom.</p>
          </div>
          <ul className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-soft text-primary"><Icon className="size-5" aria-hidden="true" /></span>
                <div><h3 className="text-base">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="contribute-heading" className="container-page mt-20 sm:mt-24">
        <div className="contributor-panel relative overflow-hidden rounded-[2rem] px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold tracking-[.18em] text-amber-300 uppercase">For teachers and education creators</p>
              <h2 id="contribute-heading" className="mt-3 text-3xl text-white sm:text-4xl">Your classroom experience can help another teacher.</h2>
              <p className="mt-4 max-w-xl leading-7 text-white/75">Create original learning materials? Join the ShuleKit contributor community and help build a useful library for schools and families across Kenya.</p>
            </div>
            <Link href="/contribute" className="btn btn-accent min-h-13 rounded-xl px-7 text-base">Become a contributor <ArrowRight className="size-5" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
