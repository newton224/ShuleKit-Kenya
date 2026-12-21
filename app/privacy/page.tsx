import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How ShuleKit Kenya collects, uses and protects your personal data under the Kenya Data Protection Act, 2019.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const email = siteConfig.contactEmail;
  return (
    <LegalPage title="Privacy Policy" description="How we collect, use and protect your personal data.">
      <p>
        ShuleKit Kenya (&quot;ShuleKit&quot;, &quot;we&quot;, &quot;us&quot;) is the data controller for personal data collected through this website. We handle
        personal data in line with the Kenya Data Protection Act, 2019.
      </p>

      <h2>1. What we collect</h2>
      <ul>
        <li>
          <strong>Account details:</strong> your full name, email address and password. Passwords are handled by our authentication provider and are never
          visible to us in readable form.
        </li>
        <li>
          <strong>Payment details:</strong> the M-Pesa phone number you pay from, the amount, and the M-Pesa transaction reference. We never see or store your
          M-Pesa PIN.
        </li>
        <li>
          <strong>Order and usage records:</strong> what you purchased, when, and when you downloaded it.
        </li>
        <li>
          <strong>Technical data:</strong> basic logs such as IP address and browser type, used to keep the service secure and working.
        </li>
        <li>
          <strong>Messages:</strong> anything you send us when you contact us.
        </li>
      </ul>

      <h2>2. Why we use it</h2>
      <ul>
        <li>To create and manage your account.</li>
        <li>To process payments, deliver purchases and let you download them again.</li>
        <li>To provide support, handle refund requests and resolve payment problems.</li>
        <li>To prevent fraud and abuse, and to keep our systems secure.</li>
        <li>To keep financial and tax records that the law requires.</li>
      </ul>
      <p>We do not sell your personal data, and we do not use it for advertising.</p>

      <h2>3. Who we share it with</h2>
      <p>We use trusted service providers to run the platform. They process data only on our instructions:</p>
      <ul>
        <li>Supabase, for our database, authentication and file storage.</li>
        <li>Vercel, for website hosting.</li>
        <li>Safaricom (M-Pesa), to process your payment.</li>
      </ul>
      <p>
        Some of these providers may process data outside Kenya. Where this happens, we rely on providers that apply appropriate safeguards. We may also
        disclose information where the law requires it.
      </p>

      <h2>4. Cookies and local storage</h2>
      <p>
        We use only what the site needs to work: a sign-in session, your cart, and your light/dark theme choice. We do not currently use advertising or
        analytics cookies. If that changes, we will update this policy and ask for consent where required.
      </p>

      <h2>5. How long we keep it</h2>
      <p>
        We keep your account data while your account is open. Payment and order records are kept for as long as Kenyan tax and accounting law requires.
        When data is no longer needed, we delete or anonymise it.
      </p>

      <h2>6. Your rights</h2>
      <p>Under the Data Protection Act, 2019 you have the right to:</p>
      <ul>
        <li>Be informed about how your data is used and ask for a copy of it.</li>
        <li>Ask us to correct data that is wrong or out of date.</li>
        <li>Ask us to delete your data, where we are not required to keep it.</li>
        <li>Object to or ask us to restrict certain uses of your data.</li>
      </ul>
      <p>
        To use any of these rights, email <a href={`mailto:${email}`}>{email}</a>. If you are unhappy with how we handle your data, you may complain to the
        Office of the Data Protection Commissioner of Kenya (<a href="https://www.odpc.go.ke" rel="noopener noreferrer">odpc.go.ke</a>).
      </p>

      <h2>7. Security</h2>
      <p>
        We protect your data with access controls, encrypted connections and private storage for paid files. No system is perfectly secure, so please use a
        strong, unique password.
      </p>

      <h2>8. Children</h2>
      <p>Accounts are intended for adults such as teachers, parents and schools. Learners under 18 should use the service with a parent or teacher.</p>

      <h2>9. Changes to this policy</h2>
      <p>We will post any changes on this page and update the date above.</p>

      <h2>10. Contact</h2>
      <p>
        Questions about privacy? Email <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </LegalPage>
  );
}
