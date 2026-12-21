function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

const socialCandidates = [
  { label: "Facebook", href: process.env.NEXT_PUBLIC_FACEBOOK_URL },
  { label: "Instagram", href: process.env.NEXT_PUBLIC_INSTAGRAM_URL },
  { label: "X", href: process.env.NEXT_PUBLIC_X_URL },
  { label: "YouTube", href: process.env.NEXT_PUBLIC_YOUTUBE_URL },
];

export const siteConfig = {
  name: "ShuleKit Kenya",
  shortName: "ShuleKit",
  tagline: "Empowering Teachers. Inspiring Learners.",
  description:
    "Discover, buy with M-Pesa and download carefully organised lesson plans, schemes of work, exams, notes and worksheets for Kenya's Competency-Based Curriculum (CBC).",
  url: resolveSiteUrl(),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@shulekit.co.ke",
  /** Only links that have been configured are shown. */
  social: socialCandidates.filter((s): s is { label: string; href: string } => Boolean(s.href)),
  legalUpdated: "14 December 2026",
} as const;

export const mainNav = [
  { href: "/", label: "Home" },
  { href: "/resources", label: "Browse Resources" },
  { href: "/grades", label: "Learning Levels" },
  { href: "/subjects", label: "Subjects" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
] as const;

export const footerLinks = {
  explore: [
    { href: "/resources", label: "Browse Resources" },
    { href: "/categories", label: "Resource Types" },
    { href: "/grades", label: "Learning Levels" },
    { href: "/subjects", label: "Subjects" },
  ],
  company: [
    { href: "/about", label: "About ShuleKit" },
    { href: "/contact", label: "Contact Us" },
    { href: "/faq", label: "FAQs" },
    { href: "/contribute", label: "Become a Contributor" },
  ],
  legal: [
    { href: "/terms", label: "Terms and Conditions" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/refund-policy", label: "Refund Policy" },
  ],
} as const;
