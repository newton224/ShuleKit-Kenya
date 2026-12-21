import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/site";

export function LegalPage({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <>
      <PageHeader title={title} description={description} crumbs={[{ label: "Home", href: "/" }, { label: title }]} />
      <div className="container-page py-10">
        <p className="text-sm text-muted">Last updated: {siteConfig.legalUpdated}</p>
        <div className="prose-legal mt-2">{children}</div>
      </div>
    </>
  );
}
