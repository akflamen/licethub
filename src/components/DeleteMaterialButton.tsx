"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteMaterial } from "@/lib/actions";

export default function DeleteMaterialButton({ materialId }: { materialId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      title="Delete file"
      aria-label="Delete file"
      disabled={busy}
      onClick={async () => {
        const reason = window.prompt("Delete this file? Type a reason (optional).", "");
        if (reason === null) return;
        setBusy(true);
        const res = await deleteMaterial(materialId);
        setBusy(false);
        if (res?.error) alert(res.error);
        router.refresh();
      }}
      className="shrink-0 rounded-lg border px-2.5 py-1.5 text-sm text-muted transition hover:border-danger/50 hover:text-danger disabled:opacity-50"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M4 7h16" />
        <path d="M9 7V4h6v3" />
        <path d="M6 7l1 13h10l1-13" />
      </svg>
    </button>
  );
}
