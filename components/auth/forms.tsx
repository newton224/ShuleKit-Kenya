"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/lib/action-state";
import {
  changePasswordAction,
  requestPasswordResetAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  updateProfileAction,
} from "@/lib/auth-actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/fields";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signInAction, initialActionState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage error={state.error} />
      <Field name="email" label="Email address" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} errors={state.fieldErrors?.email} />
      <div>
        <Field name="password" label="Password" type="password" autoComplete="current-password" errors={state.fieldErrors?.password} />
        <p className="mt-2 text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
            Forgot your password?
          </Link>
        </p>
      </div>
      <SubmitButton pendingLabel="Logging in…">Log in</SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(signUpAction, initialActionState);

  if (state.ok) {
    return (
      <div className="space-y-4">
        <FormMessage message={state.message} />
        <p className="text-sm text-muted">Didn&apos;t get it? Check your spam folder, or wait a few minutes and try again.</p>
        <Link href="/login" className="btn btn-outline w-full">
          Go to log in
        </Link>
      </div>
    );
  }

  const fe = state.fieldErrors;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage error={state.error} />
      <Field name="fullName" label="Full name" autoComplete="name" defaultValue={state.values?.fullName} errors={fe?.fullName} maxLength={120} />
      <Field name="email" label="Email address" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} errors={fe?.email} />
      <Field name="password" label="Password" type="password" autoComplete="new-password" errors={fe?.password} hint="At least 8 characters, with a letter and a number." />
      <Field name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" errors={fe?.confirmPassword} />
      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" aria-invalid={fe?.acceptTerms ? true : undefined} />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="font-semibold text-primary underline" target="_blank">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold text-primary underline" target="_blank">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {fe?.acceptTerms && <p className="mt-1.5 text-sm font-medium text-danger">{fe.acceptTerms[0]}</p>}
      </div>
      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordResetAction, initialActionState);
  if (state.ok) return <FormMessage message={state.message} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage error={state.error} />
      <Field name="email" label="Email address" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} errors={state.fieldErrors?.email} />
      <SubmitButton pendingLabel="Sending…">Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, initialActionState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage error={state.error} />
      <Field name="password" label="New password" type="password" autoComplete="new-password" errors={state.fieldErrors?.password} hint="At least 8 characters, with a letter and a number." />
      <Field name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" errors={state.fieldErrors?.confirmPassword} />
      <SubmitButton pendingLabel="Saving…">Set new password</SubmitButton>
    </form>
  );
}

export function ProfileForm({ fullName, email, phone }: { fullName: string; email: string; phone: string }) {
  const [state, action] = useActionState(updateProfileAction, initialActionState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage error={state.error} message={state.ok ? state.message : undefined} />
      <Field name="fullName" label="Full name" autoComplete="name" defaultValue={state.values?.fullName ?? fullName} errors={state.fieldErrors?.fullName} maxLength={120} />
      <Field name="email" label="Email address" type="email" defaultValue={email} readOnly required={false} hint="Your email is used to log in and can't be changed here." />
      <Field
        name="phone"
        label="M-Pesa phone number"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        defaultValue={state.values?.phone ?? phone}
        errors={state.fieldErrors?.phone}
        required={false}
        maxLength={20}
        placeholder="0712 345 678"
        hint="Used to pre-fill checkout. You can use a different number when you pay."
      />
      <SubmitButton className="btn btn-primary" pendingLabel="Saving…">
        Save changes
      </SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initialActionState);
  return (
    <form key={state.ok ? "done" : "form"} action={action} className="space-y-4" noValidate>
      <FormMessage error={state.error} message={state.ok ? state.message : undefined} />
      <Field name="currentPassword" label="Current password" type="password" autoComplete="current-password" errors={state.fieldErrors?.currentPassword} />
      <Field name="password" label="New password" type="password" autoComplete="new-password" errors={state.fieldErrors?.password} hint="At least 8 characters, with a letter and a number." />
      <Field name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" errors={state.fieldErrors?.confirmPassword} />
      <SubmitButton className="btn btn-primary" pendingLabel="Updating…">
        Update password
      </SubmitButton>
    </form>
  );
}
