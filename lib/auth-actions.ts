"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/safe-redirect";
import { siteConfig } from "@/lib/site";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import {
  changePasswordSchema,
  fieldErrorsFrom,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";

const UNCONFIGURED: ActionState = { error: "Accounts are not available right now. Please try again later." };
const GENERIC_ERROR = "Something went wrong. Please try again.";

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

function tooMany(seconds: number): ActionState {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return { error: `Too many attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.` };
}

const str = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

// ---------------------------------------------------------------- sign up
export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return UNCONFIGURED;

  const limited = rateLimit(`signup:${await clientIp()}`, 5, 600);
  if (!limited.allowed) return tooMany(limited.retryAfterSeconds);

  const values = { fullName: str(formData, "fullName").slice(0, 120), email: str(formData, "email").slice(0, 254) };
  const parsed = registerSchema.safeParse({
    fullName: str(formData, "fullName"),
    email: str(formData, "email"),
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
    acceptTerms: str(formData, "acceptTerms"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteConfig.url}/auth/callback?next=${encodeURIComponent("/dashboard?notice=verified")}`,
    },
  });

  if (error) {
    console.error("[auth] sign-up failed:", error.code ?? error.message);
    if (error.code === "weak_password") {
      return { fieldErrors: { password: ["Choose a stronger password that is harder to guess"] }, values };
    }
    return { error: GENERIC_ERROR, values };
  }

  // If the project has email confirmation switched off, the user is already signed in.
  if (data.session) redirect("/dashboard");

  // Same message whether or not the email already existed (prevents account enumeration).
  return {
    ok: true,
    message: "Almost done! We've sent a verification link to your email address. Open it to activate your account, then log in.",
  };
}

// ---------------------------------------------------------------- sign in
export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return UNCONFIGURED;

  const ip = await clientIp();
  const parsed = loginSchema.safeParse({ email: str(formData, "email"), password: str(formData, "password") });
  const values = { email: str(formData, "email").slice(0, 254) };
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error), values };

  const byIp = rateLimit(`login-ip:${ip}`, 30, 600);
  const byAccount = rateLimit(`login:${ip}:${parsed.data.email}`, 8, 600);
  if (!byIp.allowed || !byAccount.allowed) return tooMany(Math.max(byIp.retryAfterSeconds, byAccount.retryAfterSeconds));

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return { error: "Please verify your email address first. Check your inbox for the verification link.", values };
    }
    // One message for "no such user" and "wrong password".
    return { error: "Incorrect email or password.", values };
  }

  const { data: profile } = await supabase.from("profiles").select("status").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.status === "suspended") {
    await supabase.auth.signOut();
    return {
      error: profile ? "This account has been suspended. Please contact support." : "We couldn't load your account. Please contact support.",
      values,
    };
  }

  redirect(safeNextPath(str(formData, "next")));
}

// ---------------------------------------------------------------- sign out
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  redirect("/");
}

// ---------------------------------------------------------------- forgot / reset password
export async function requestPasswordResetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return UNCONFIGURED;

  const parsed = forgotPasswordSchema.safeParse({ email: str(formData, "email") });
  const values = { email: str(formData, "email").slice(0, 254) };
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error), values };

  const ip = await clientIp();
  const limited = rateLimit(`reset:${ip}:${parsed.data.email}`, 3, 900);
  const byIp = rateLimit(`reset-ip:${ip}`, 10, 900);
  if (!limited.allowed || !byIp.allowed) return tooMany(Math.max(limited.retryAfterSeconds, byIp.retryAfterSeconds));

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteConfig.url}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });
  if (error) console.error("[auth] reset request failed:", error.code ?? error.message);

  // Identical response whether or not the account exists.
  return { ok: true, message: "If an account exists for that email, we've sent a link to reset your password. It expires soon, so use it promptly." };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return UNCONFIGURED;

  const parsed = resetPasswordSchema.safeParse({ password: str(formData, "password"), confirmPassword: str(formData, "confirmPassword") });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "This reset link has expired. Please request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[auth] password reset failed:", error.code ?? error.message);
    if (error.code === "same_password") return { fieldErrors: { password: ["Choose a different password from your current one"] } };
    if (error.code === "weak_password") return { fieldErrors: { password: ["Choose a stronger password that is harder to guess"] } };
    return { error: GENERIC_ERROR };
  }

  redirect("/dashboard?notice=password-updated");
}

// ---------------------------------------------------------------- signed-in account changes
export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireUser("/dashboard/settings");

  const limited = rateLimit(`chpw:${user.id}`, 5, 900);
  if (!limited.allowed) return tooMany(limited.retryAfterSeconds);

  const parsed = changePasswordSchema.safeParse({
    currentPassword: str(formData, "currentPassword"),
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  const supabase = await createServerSupabase();
  // Re-verify the current password so a hijacked session can't silently change it.
  const { error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email ?? "", password: parsed.data.currentPassword });
  if (verifyError) return { fieldErrors: { currentPassword: ["That password is incorrect"] } };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[auth] change password failed:", error.code ?? error.message);
    if (error.code === "weak_password") return { fieldErrors: { password: ["Choose a stronger password that is harder to guess"] } };
    return { error: GENERIC_ERROR };
  }
  return { ok: true, message: "Your password has been updated." };
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user } = await requireUser("/dashboard/profile");

  const values = { fullName: str(formData, "fullName").slice(0, 120), phone: str(formData, "phone").slice(0, 20) };
  const parsed = profileSchema.safeParse({ fullName: str(formData, "fullName"), phone: str(formData, "phone") });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createServerSupabase();
  // Row Level Security + column privileges guarantee users can only touch their own name/phone.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);
  if (error) {
    console.error("[profile] update failed:", error.message);
    return { error: "We couldn't save your changes. Please try again.", values };
  }

  await supabase.auth.updateUser({ data: { full_name: parsed.data.fullName } });
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Your profile has been saved.", values: { fullName: parsed.data.fullName, phone: parsed.data.phone ?? "" } };
}
