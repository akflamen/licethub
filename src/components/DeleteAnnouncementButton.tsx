"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteAnnouncement } from "@/lib/actions";

export default function DeleteAnnouncementButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      title="Delete announcement"
      aria-label="Delete announcement"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm("Delete this announcement?")) return;
        setBusy(true);
        const res = await deleteAnnouncement(id);
        setBusy(false);
        if (res?.error) alert(res.error);
        router.refresh();
      }}
      className="shrink-0 rounded-lg px-2 py-1.5 text-muted transition hover:text-danger disabled:opacity-50"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M4 7h16" />
        <path d="M9 7V4h6v3" />
        <path d="M6 7l1 13h10l1-13" />
      </svg>
    </button>
  );
}
