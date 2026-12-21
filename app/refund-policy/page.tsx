import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "When ShuleKit Kenya refunds digital resource purchases, and how to request a refund.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  const email = siteConfig.contactEmail;
  return (
    <LegalPage title="Refund Policy" description="Fair, simple rules for refunds on digital resources.">
      <p>
        Resources are digital files that can be copied once downloaded, so we cannot offer refunds simply because you changed your mind. We do, however, put
        things right when something goes wrong.
      </p>

      <h2>We will refund or fix your purchase if</h2>
      <ul>
        <li>The file is corrupted or will not open, and we cannot fix it quickly.</li>
        <li>The resource you received is materially different from its description.</li>
        <li>You were charged more than once for the same resource.</li>
        <li>Your M-Pesa payment went through but you did not receive access to the resource.</li>
      </ul>

      <h2>We cannot refund when</h2>
      <ul>
        <li>You have downloaded a resource that matches its description and are no longer interested in it.</li>
        <li>You bought the wrong resource by mistake after downloading it.</li>
        <li>A resource does not match a particular school scheme, timetable or syllabus choice that was not part of its description.</li>
      </ul>

      <h2>How to request a refund</h2>
      <ul>
        <li>
          Email <a href={`mailto:${email}`}>{email}</a> within 7 days of your purchase.
        </li>
        <li>Include your M-Pesa transaction code, the resource title and a short description of the problem.</li>
        <li>We will review your request and reply by email. For file problems, we will first try to send you a working file.</li>
      </ul>

      <h2>How refunds are paid</h2>
      <p>Approved refunds are sent back to the M-Pesa number used for the purchase. Please allow a few working days for us to process it.</p>

      <h2>Your legal rights</h2>
      <p>
        This policy does not affect your rights under the Consumer Protection Act, 2012. See our <Link href="/terms">Terms and Conditions</Link> for the
        full terms of sale.
      </p>
    </LegalPage>
  );
}
