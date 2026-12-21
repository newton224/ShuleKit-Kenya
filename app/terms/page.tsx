import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "The terms for using ShuleKit Kenya and buying and downloading educational resources.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const email = siteConfig.contactEmail;
  return (
    <LegalPage title="Terms and Conditions" description="The rules for using ShuleKit Kenya and buying resources from it.">
      <p>
        By creating an account or buying a resource on ShuleKit Kenya, you agree to these terms. Please read them with our{" "}
        <Link href="/privacy">Privacy Policy</Link> and <Link href="/refund-policy">Refund Policy</Link>.
      </p>

      <h2>1. Using the service</h2>
      <ul>
        <li>You must give accurate information when you register and keep your password private.</li>
        <li>You are responsible for activity on your account.</li>
        <li>You must not misuse the site, attempt to break its security, or access files you have not paid for.</li>
      </ul>

      <h2>2. Prices and payment</h2>
      <ul>
        <li>All prices are in Kenya Shillings (KSh) and are shown on each resource page.</li>
        <li>The price you pay is the price shown when you check out. We may change prices at any time; this does not affect purchases already made.</li>
        <li>Payment is made with M-Pesa. An order is confirmed, and access is granted, only after we receive verified confirmation of your payment.</li>
        <li>You are responsible for entering the correct M-Pesa phone number.</li>
      </ul>

      <h2>3. Your licence to use resources</h2>
      <p>
        When you buy a resource, we grant you a personal, non-exclusive, non-transferable licence to download it and use it for your own teaching, home
        schooling or study, including printing copies for learners in your own classes.
      </p>
      <p>You must not:</p>
      <ul>
        <li>Resell, share, post or distribute a resource, or make it available to others online or offline.</li>
        <li>Upload resources to other websites, groups, cloud folders or messaging channels for others to access.</li>
        <li>Remove copyright notices, or claim a resource as your own work.</li>
      </ul>
      <p>If your school wants to use resources across several teachers, please contact us about a school licence.</p>

      <h2>4. Ownership and copyright</h2>
      <p>
        Resources remain the property of ShuleKit Kenya or the creators who licence them to us. We only publish original material or material we have the
        right to distribute. If you believe a resource infringes your rights, email <a href={`mailto:${email}`}>{email}</a> with the resource title and
        details of your claim, and we will review it promptly.
      </p>

      <h2>5. Curriculum alignment</h2>
      <p>
        Resources are written for Kenya&apos;s Competency-Based Curriculum. ShuleKit Kenya is an independent publisher. Resources are not endorsed or approved
        by KICD or the Ministry of Education unless a resource says so. Teachers should check material against the latest official curriculum designs.
      </p>

      <h2>6. Availability</h2>
      <p>
        We work to keep the site available, but we cannot guarantee it will always be uninterrupted or error-free. We may update, suspend or remove
        resources or features. Resources you have already purchased remain available to download from your account.
      </p>

      <h2>7. Suspension</h2>
      <p>We may suspend or close an account that breaks these terms, for example by sharing paid resources or committing payment fraud.</p>

      <h2>8. Liability</h2>
      <p>
        We provide resources in good faith but cannot guarantee they will suit every classroom or achieve particular results. To the extent the law allows,
        we are not liable for indirect or consequential loss. Nothing in these terms limits your rights under the Consumer Protection Act, 2012 or any
        liability that cannot lawfully be excluded.
      </p>

      <h2>9. Changes and governing law</h2>
      <p>
        We may update these terms and will post the new version here. Continued use after a change means you accept it. These terms are governed by the laws
        of Kenya, and Kenyan courts have jurisdiction.
      </p>

      <h2>10. Contact</h2>
      <p>
        Questions about these terms? Email <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </LegalPage>
  );
}
