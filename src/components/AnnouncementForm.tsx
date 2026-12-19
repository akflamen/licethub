"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createAnnouncement } from "@/lib/actions";

export default function AnnouncementForm({ canPin = false }: { canPin?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await createAnnouncement({ title, body, pinned });
    setBusy(false);
    if (res?.error) return setError(res.error);
    setTitle("");
    setBody("");
    setPinned(false);
    setOpen(false);
    router.refresh();
  }

  const input =
    "w-full rounded-lg border bg-panel2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
      >
        + New announcement
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border bg-panel p-4">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        maxLength={120}
        required
        className={input}
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write the announcement…"
        rows={4}
        maxLength={4000}
        required
        className={`${input} mt-3 resize-y`}
      />
      {canPin && (
        <label className="mt-3 flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          Pin to top
        </label>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? "Posting…" : "Post"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border px-4 py-2 text-sm font-medium text-muted hover:bg-hover"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
