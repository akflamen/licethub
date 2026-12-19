"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminResolveReport } from "@/lib/actions";

export default function ReportActions({
  reportId,
  targetType,
}: {
  reportId: string;
  targetType: "message" | "material";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: "delete" | "dismiss") {
    if (
      action === "delete" &&
      !window.confirm(`Delete this ${targetType} and close the report?`)
    ) {
      return;
    }
    setBusy(true);
    const res = await adminResolveReport(reportId, action);
    setBusy(false);
    if (res?.error) return alert(res.error);
    router.refresh();
  }

  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => act("delete")}
        className="rounded-lg border border-danger/40 px-3 py-1.5 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:opacity-50"
      >
        Delete {targetType}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => act("dismiss")}
        className="rounded-lg border px-3 py-1.5 text-sm font-medium text-muted transition hover:bg-hover disabled:opacity-50"
      >
        Dismiss
      </button>
    </div>
  );
}
