"use client";

import { useActionState } from "react";
import { confirmPaymentManually } from "@/lib/admin/payment-actions";
import { initialActionState } from "@/lib/action-state";

export function ManualConfirmForm({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(confirmPaymentManually, initialActionState);
  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="paymentId" value={paymentId} />
      <label className="sr-only" htmlFor={`rc-${paymentId}`}>M-Pesa receipt code</label>
      <input id={`rc-${paymentId}`} name="receipt" required maxLength={12} placeholder="Receipt, e.g. SLK1A2B3C4" className="input max-w-52 uppercase" autoComplete="off" />
      <button type="submit" disabled={pending} className="btn btn-outline btn-sm">{pending ? "Confirming…" : "Confirm payment"}</button>
      {state.error && <p className="w-full text-sm text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="w-full text-sm text-success" role="status">{state.message}</p>}
    </form>
  );
}
