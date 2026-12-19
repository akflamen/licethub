"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminSetBlocked, adminSetRole } from "@/lib/actions";

export default function StudentRowActions({
  userId,
  role,
  blocked,
  isSelf,
}: {
  userId: string;
  role: string;
  blocked: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function changeRole(newRole: string) {
    if (newRole === role) return;
    if (!window.confirm(`Change role to ${newRole}?`)) {
      router.refresh();
      return;
    }
    setBusy(true);
    const res = await adminSetRole(userId, newRole as "student" | "moderator" | "admin");
    setBusy(false);
    if (res?.error) alert(res.error);
    router.refresh();
  }

  async function toggleBlock() {
    if (blocked) {
      if (!window.confirm("Unblock this student?")) return;
      setBusy(true);
      const res = await adminSetBlocked(userId, false, "");
      setBusy(false);
      if (res?.error) alert(res.error);
      router.refresh();
      return;
    }
    const reason = window.prompt("Block this student. Reason:", "");
    if (reason === null) return;
    setBusy(true);
    const res = await adminSetBlocked(userId, true, reason);
    setBusy(false);
    if (res?.error) alert(res.error);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Role"
        value={role}
        disabled={busy || isSelf}
        onChange={(e) => changeRole(e.target.value)}
        title={isSelf ? "You cannot change your own role" : "Change role"}
        className="rounded-lg border bg-panel2 px-2 py-1 text-xs outline-none focus:border-accent disabled:opacity-60"
      >
        <option value="student">Student</option>
        <option value="moderator">Moderator</option>
        <option value="admin">Admin</option>
      </select>
      <button
        type="button"
        disabled={busy || isSelf}
        onClick={toggleBlock}
        title={isSelf ? "You cannot block yourself" : undefined}
        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
          blocked
            ? "border-success/50 text-success hover:bg-success/10"
            : "text-muted hover:border-danger/50 hover:text-danger"
        }`}
      >
        {blocked ? "Unblock" : "Block"}
      </button>
    </div>
  );
}
