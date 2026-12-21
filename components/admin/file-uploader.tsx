"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, Loader2, XCircle } from "lucide-react";
import { createUploadTicket, finalizeUpload } from "@/lib/admin/resource-actions";
import { getBrowserSupabase } from "@/lib/supabase/client";

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type Props = { resourceId: string; kind: "file" | "cover"; label: string; accept: string; current?: string | null; help: string };

export function FileUploader({ resourceId, kind, label, accept, current, help }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setResult(null);
    try {
      const supabase = getBrowserSupabase();
      if (!supabase) throw new Error("Storage is not configured.");

      setStep("Checking file…");
      const ticket = await createUploadTicket({ resourceId, kind, filename: file.name, size: file.size, contentType: file.type });
      if (!ticket.ok) throw new Error(ticket.error);

      const hash = kind === "file" ? await sha256Hex(file) : undefined;

      setStep("Uploading…");
      const { error } = await supabase.storage.from(ticket.bucket).uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: ticket.contentType });
      if (error) throw new Error("Upload failed. Check your connection and try again.");

      setStep("Verifying…");
      const done = await finalizeUpload({ resourceId, kind, path: ticket.path, sha256: hash });
      if (!done.ok) throw new Error(done.error);

      setResult({ ok: true, message: done.message });
      router.refresh();
    } catch (err) {
      setResult({ ok: false, message: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setBusy(false);
      setStep("");
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="card p-4 sm:p-5">
      <h3 className="text-lg">{label}</h3>
      <p className="mt-1 text-sm text-muted">{current ? `Current: ${current}` : "Nothing uploaded yet."}</p>
      <p className="mt-1 text-sm text-muted">{help}</p>
      <input ref={input} type="file" accept={accept} onChange={onPick} disabled={busy} className="sr-only" id={`upload-${kind}`} />
      <label htmlFor={`upload-${kind}`} className={`btn btn-outline mt-3 cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileUp className="size-4" aria-hidden="true" />}
        {busy ? step : current ? "Replace" : "Choose file"}
      </label>
      {result && (
        <p className={`mt-3 flex items-start gap-2 text-sm ${result.ok ? "text-success" : "text-danger"}`} role={result.ok ? "status" : "alert"}>
          {result.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
          {result.message}
        </p>
      )}
    </div>
  );
}
