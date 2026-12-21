import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "@/components/logo";
import { footerLinks, siteConfig } from "@/lib/site";

function LinkColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="font-display text-base font-bold">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-[0.95rem] text-muted transition hover:text-primary">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-[0.95rem] text-muted">
              {siteConfig.tagline} Quality CBC resources for Kenyan teachers, schools, parents and learners.
            </p>
            <a
              href={`mailto:${siteConfig.contactEmail}`}
              className="mt-4 inline-flex items-center gap-2 text-[0.95rem] font-semibold text-primary hover:underline"
            >
              <Mail className="size-4" aria-hidden="true" />
              {siteConfig.contactEmail}
            </a>
            {siteConfig.social.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Social media">
                {siteConfig.social.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="chip btn-sm">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <LinkColumn title="Explore" links={footerLinks.explore} />
          <LinkColumn title="ShuleKit" links={footerLinks.company} />
          <LinkColumn title="Legal" links={footerLinks.legal} />
        </div>

        <div className="mt-10 space-y-2 border-t border-border pt-6 text-sm text-muted">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved. Resources remain the property of their
            creators and are licensed for personal and classroom use only.
          </p>
          <p>
            ShuleKit Kenya is an independent publisher. Resources are aligned to the Competency-Based Curriculum but are
            not endorsed or approved by KICD or the Ministry of Education unless a resource states otherwise.
          </p>
        </div>
      </div>
    </footer>
  );
}
