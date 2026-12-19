"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminSetUserStatus } from "@/lib/actions";

export default function UserReviewButtons({ userId }: { userId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(status: "verified" | "rejected") {
    setBusy(true);
    const res = await adminSetUserStatus(userId, status);
    setBusy(false);
    if (res?.error) return alert(res.error);
    router.refresh();
  }
  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => act("verified")}
        className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
      >
        Verify
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (window.confirm("Reject this student?")) act("rejected");
        }}
        className="rounded-lg border px-3 py-1.5 text-sm font-medium text-muted transition hover:border-danger/50 hover:text-danger disabled:opacity-50"
      >
        Reject
      </button>
    </div>
  );
}
