"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminReviewMaterial } from "@/lib/actions";

export default function MaterialReviewButtons({ materialId }: { materialId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(decision: "approved" | "rejected") {
    setBusy(true);
    const res = await adminReviewMaterial(materialId, decision);
    setBusy(false);
    if (res?.error) return alert(res.error);
    router.refresh();
  }
  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => act("approved")}
        className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => act("rejected")}
        className="rounded-lg border px-3 py-1.5 text-sm font-medium text-muted transition hover:border-danger/50 hover:text-danger disabled:opacity-50"
      >
        Reject
      </button>
    </div>
  );
}
