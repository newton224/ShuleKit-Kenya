import "server-only";
import { getMpesaConfig } from "@/lib/mpesa/config";

export type CheckItem = { label: string; ok: boolean; detail: string };

/** Setup checklist for the admin overview. Reports variable NAMES only, never values. */
export function systemChecks(env: NodeJS.ProcessEnv = process.env): CheckItem[] {
  const site = env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  const siteOk = /^https:\/\//.test(site) && !/localhost|127\.0\.0\.1/.test(site);
  const mpesa = getMpesaConfig(env);
  const production = mpesa.ok && mpesa.config.env === "production";
  return [
    {
      label: "Site address",
      ok: siteOk,
      detail: siteOk ? site : "Set NEXT_PUBLIC_SITE_URL to your live https:// address (it is used for links, emails and the sitemap).",
    },
    {
      label: "Service role key",
      ok: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
      detail: env.SUPABASE_SERVICE_ROLE_KEY ? "Present" : "Set SUPABASE_SERVICE_ROLE_KEY on the server. Payments and downloads cannot work without it.",
    },
    {
      label: "M-Pesa settings",
      ok: mpesa.ok,
      detail: mpesa.ok ? `Complete (${mpesa.config.env})` : `Missing or invalid: ${mpesa.missing.join(", ")}`,
    },
    {
      label: "M-Pesa mode",
      ok: production,
      detail: mpesa.ok ? (production ? "Production: real money" : "Sandbox: test payments only. Switch MPESA_ENV to production when you go live.") : "Not configured",
    },
  ];
}
