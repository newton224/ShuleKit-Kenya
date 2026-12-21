"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

export function DownloadButton({ resourceId, title }: { resourceId: string; title: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/download/${resourceId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = (await res.json()) as { ok: boolean; url?: string; message?: string; remaining?: number | null };
      if (!res.ok || !data.ok || !data.url) {
        setMessage(data.message ?? "We could not prepare your download. Please try again.");
        return;
      }
      window.location.assign(data.url);
      if (typeof data.remaining === "number") setMessage(`Download started. ${data.remaining} download${data.remaining === 1 ? "" : "s"} left for this resource.`);
    } catch {
      setMessage("We could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shrink-0 sm:text-right">
      <button type="button" onClick={() => void start()} disabled={busy} className="btn btn-primary btn-sm" aria-label={`Download ${title}`}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
        Download
      </button>
      {message && (
        <p className="mt-2 max-w-64 text-sm text-muted" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
