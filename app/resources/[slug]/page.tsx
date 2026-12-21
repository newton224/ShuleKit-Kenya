import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Download, FileText, Lock, ShieldCheck } from "lucide-react";
import { ResourcePurchaseBox } from "@/components/resource-purchase-box";
import { ReviewForm } from "@/components/reviews/review-form";
import { Stars } from "@/components/reviews/stars";
import { PageHeader } from "@/components/page-header";
import { Price } from "@/components/price";
import { ResourceCard } from "@/components/resource-card";
import { ResourceCover } from "@/components/resource-cover";
import { SaveResourceButton } from "@/components/save-resource-button";
import { formatDate, formatFileSize, jsonLd } from "@/lib/format";
import { getRelatedResources, getResourceBySlug } from "@/lib/resources";
import { getReviews } from "@/lib/reviews";
import { siteConfig } from "@/lib/site";
import { publicStorageUrl } from "@/lib/storage";
import { termName } from "@/lib/taxonomy";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resource = await getResourceBySlug(slug);
  if (!resource) return { title: "Resource not found", robots: { index: false } };

  const description = resource.description.replace(/\s+/g, " ").trim().slice(0, 158);
  const cover = publicStorageUrl("covers", resource.cover_image);
  return {
    title: resource.title,
    description,
    alternates: { canonical: `/resources/${resource.slug}` },
    openGraph: {
      type: "website",
      title: resource.title,
      description,
      url: `/resources/${resource.slug}`,
      images: cover ? [{ url: cover, alt: resource.title }] : undefined,
    },
  };
}

export default async function ResourceDetailPage({ params }: Props) {
  const { slug } = await params;
  const resource = await getResourceBySlug(slug);
  if (!resource) notFound();

  const [related, reviews] = await Promise.all([getRelatedResources(resource, 4), getReviews(resource.id)]);
  const previewUrl = publicStorageUrl("previews", resource.preview_path);
  const previewIsPdf = resource.preview_path?.toLowerCase().endsWith(".pdf") ?? false;
  const cover = publicStorageUrl("covers", resource.cover_image);

  const details: [string, string][] = [
    ["Resource type", resource.category.name],
    ["Grade", resource.grade.name],
    ...(resource.subject ? ([["Subject", resource.subject.name]] as [string, string][]) : []),
    ["Term", termName(resource.term)],
    ...(resource.year ? ([["Year", String(resource.year)]] as [string, string][]) : []),
    ["File format", resource.file_format.toUpperCase()],
    ["File size", formatFileSize(resource.file_size)],
    ["Published by", "ShuleKit Kenya"],
    ["Last updated", formatDate(resource.updated_at)],
  ];

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: resource.title,
    description: resource.description.slice(0, 500),
    image: cover ?? undefined,
    category: resource.category.name,
    brand: { "@type": "Brand", name: siteConfig.name },
    url: `${siteConfig.url}/resources/${resource.slug}`,
    offers: {
      "@type": "Offer",
      price: resource.price,
      priceCurrency: "KES",
      availability: "https://schema.org/InStock",
      url: `${siteConfig.url}/resources/${resource.slug}`,
    },
    // Only real reviews are ever published as structured data.
    ...(reviews.count > 0 && reviews.average !== null
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.count } }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <PageHeader
        title={resource.title}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/resources" },
          { label: resource.category.name, href: `/resources?category=${resource.category.slug}` },
          { label: resource.title },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <span className="badge">{resource.category.name}</span>
          <span className="badge">{resource.grade.name}</span>
          {resource.subject && <span className="badge">{resource.subject.name}</span>}
          <span className="badge">{termName(resource.term)}</span>
        </div>
      </PageHeader>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          <div className="card overflow-hidden">
            <ResourceCover resource={resource} priority sizes="(min-width:1024px) 60vw, 100vw" className="aspect-[16/10]" />
          </div>

          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="text-2xl">
              About this resource
            </h2>
            <p className="mt-3 text-[1.05rem] leading-7 whitespace-pre-line text-foreground/90">{resource.description}</p>
            {resource.curriculum_alignment && (
              <div className="mt-5 rounded-xl bg-soft p-4">
                <h3 className="text-base">Curriculum alignment</h3>
                <p className="mt-1 whitespace-pre-line text-foreground/90">{resource.curriculum_alignment}</p>
              </div>
            )}
          </section>

          {resource.includes.length > 0 && (
            <section aria-labelledby="included-heading">
              <h2 id="included-heading" className="text-2xl">
                What&apos;s included
              </h2>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {resource.includes.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="preview" aria-labelledby="preview-heading" className="scroll-mt-24">
            <h2 id="preview-heading" className="text-2xl">
              Preview
            </h2>
            {previewUrl && !previewIsPdf ? (
              <div className="card relative mt-4 aspect-[3/4] max-w-xl overflow-hidden">
                <Image src={previewUrl} alt={`Preview of ${resource.title}`} fill sizes="(min-width:1024px) 40rem, 100vw" className="object-contain" />
              </div>
            ) : previewUrl && previewIsPdf ? (
              <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-4">
                <FileText className="size-5" aria-hidden="true" />
                Open the preview (PDF)
              </a>
            ) : (
              <p className="mt-3 text-muted">A preview isn&apos;t available for this resource. The description and contents above list what you will receive.</p>
            )}
            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <Lock className="size-4" aria-hidden="true" />
              The full document is only available to download after purchase.
            </p>
          </section>

          <section aria-labelledby="details-heading">
            <h2 id="details-heading" className="text-2xl">
              Resource details
            </h2>
            <dl className="card mt-4 divide-y divide-border">
              {details.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-3 sm:grid-cols-[12rem_1fr]">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="reviews-heading">
            <h2 id="reviews-heading" className="text-2xl">
              Reviews
            </h2>
            {reviews.count === 0 ? (
              <p className="mt-3 text-muted">No reviews yet. Customers who buy this resource can leave the first one.</p>
            ) : (
              <>
                <p className="mt-3 flex items-center gap-2">
                  <Stars value={reviews.average ?? 0} className="size-5" />
                  <span className="font-semibold">{reviews.average?.toFixed(1)}</span>
                  <span className="text-muted">
                    from {reviews.count} review{reviews.count === 1 ? "" : "s"}
                  </span>
                </p>
                <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-surface">
                  {reviews.items.map((r) => (
                    <li key={r.id} className="p-4">
                      <div className="flex items-center justify-between gap-3">
                        <Stars value={r.rating} />
                        <span className="text-sm text-muted">{formatDate(r.created_at)}</span>
                      </div>
                      {r.comment && <p className="mt-2 whitespace-pre-line">{r.comment}</p>}
                      <p className="mt-2 text-xs text-muted">Verified buyer</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <ReviewForm resourceId={resource.id} />
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5 sm:p-6">
            <Price price={resource.price} compareAt={resource.compare_at_price} large />
            <p className="mt-1 text-sm text-muted">One-time payment · Digital download</p>
            <div className="mt-5 space-y-3">
              <ResourcePurchaseBox resource={resource} />
              <SaveResourceButton resourceId={resource.id} resourceSlug={resource.slug} />
            </div>
            <ul className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
              <li className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
                Pay securely with M-Pesa. Access is granted only once your payment is verified.
              </li>
              <li className="flex gap-2.5">
                <Download className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
                Download from your account any time after purchase.
              </li>
              <li className="flex gap-2.5">
                <FileText className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
                {resource.file_format.toUpperCase()} · {formatFileSize(resource.file_size)}
              </li>
            </ul>
            <p className="mt-5 text-xs text-muted">
              For personal and classroom use by the purchaser. See our{" "}
              <Link href="/terms" className="underline">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/refund-policy" className="underline">
                refund policy
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="container-page pb-4">
          <h2 id="related-heading" className="text-2xl sm:text-3xl">
            Related resources
          </h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <li key={r.id}>
                <ResourceCard resource={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
