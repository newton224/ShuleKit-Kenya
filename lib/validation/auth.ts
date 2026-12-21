import { z } from "zod";
import { normalizeKenyanPhone } from "@/lib/phone";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .max(254, "That email address is too long")
  .pipe(z.email("Enter a valid email address"));

// Supabase hashes passwords with bcrypt, which only uses the first 72 bytes.
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number");

const fullName = z
  .string()
  .trim()
  .min(2, "Enter your full name")
  .max(120, "That name is too long")
  .refine((v) => !/[<>]/.test(v), "Names cannot contain < or >");

export const registerSchema = z
  .object({
    fullName,
    email,
    password: newPassword,
    confirmPassword: z.string(),
    acceptTerms: z.literal("on", { error: "Please accept the Terms and Privacy Policy" }),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(72, "Use 72 characters or fewer"),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password").max(72), password: newPassword, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" })
  .refine((d) => d.password !== d.currentPassword, { path: ["password"], message: "Choose a different password from your current one" });

export const profileSchema = z.object({
  fullName,
  phone: z
    .string()
    .trim()
    .max(20, "That phone number is too long")
    .transform((v, ctx) => {
      if (v === "") return null;
      const normalised = normalizeKenyanPhone(v);
      if (!normalised) {
        ctx.addIssue({ code: "custom", message: "Enter a valid Kenyan mobile number, e.g. 0712 345 678" });
        return z.NEVER;
      }
      return normalised;
    }),
});

export type FieldErrors = Record<string, string[]>;

/** Flattens a ZodError into { field: [messages] } using the first path segment. */
export function fieldErrorsFrom(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
