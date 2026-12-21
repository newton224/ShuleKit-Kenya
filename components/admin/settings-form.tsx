"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { saveSettings } from "@/lib/admin/settings-actions";
import { initialActionState } from "@/lib/action-state";

export function SettingsForm({ downloadLimit, urlTtl }: { downloadLimit: number; urlTtl: number }) {
  const [state, action, pending] = useActionState(saveSettings, initialActionState);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="card max-w-xl space-y-5 p-4 sm:p-6" noValidate>
      <div>
        <label htmlFor="downloadLimit" className="mb-1.5 block text-sm font-semibold">Downloads allowed per purchase</label>
        <input id="downloadLimit" name="downloadLimit" inputMode="numeric" defaultValue={downloadLimit} className="input max-w-40" aria-invalid={fe.downloadLimit ? true : undefined} />
        <p className="mt-1 text-sm text-muted">Stops a purchased file being shared widely. Enter 0 for unlimited.</p>
        {fe.downloadLimit && <p className="mt-1 text-sm text-danger">{fe.downloadLimit[0]}</p>}
      </div>
      <div>
        <label htmlFor="urlTtl" className="mb-1.5 block text-sm font-semibold">Download link lifetime (seconds)</label>
        <input id="urlTtl" name="urlTtl" inputMode="numeric" defaultValue={urlTtl} className="input max-w-40" aria-invalid={fe.urlTtl ? true : undefined} />
        <p className="mt-1 text-sm text-muted">How long a download link works after the customer clicks Download.</p>
        {fe.urlTtl && <p className="mt-1 text-sm text-danger">{fe.urlTtl[0]}</p>}
      </div>
      {state.error && <p className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm" role="alert">{state.error}</p>}
      {state.ok && <p className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm" role="status">{state.message}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}Save settings
      </button>
    </form>
  );
}
