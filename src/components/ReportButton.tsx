"use client";

import { useState } from "react";
import { reportContent } from "@/lib/actions";

export default function ReportButton({
  targetType,
  targetId,
}: {
  targetType: "message" | "material";
  targetId: string;
}) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function report() {
    const reason = window.prompt("Why are you reporting this?", "");
    if (reason === null) return;
    setBusy(true);
    const res = await reportContent({ targetType, targetId, reason });
    setBusy(false);
    if (res?.error) return alert(res.error);
    setDone(true);
  }

  if (done) return <span className="shrink-0 text-xs text-muted">Reported</span>;

  return (
    <button
      type="button"
      title="Report"
      aria-label="Report"
      disabled={busy}
      onClick={report}
      className="shrink-0 rounded-lg px-2 py-1.5 text-muted transition hover:text-danger disabled:opacity-50"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" />
      </svg>
    </button>
  );
}
