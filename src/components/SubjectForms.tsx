"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addSubject, deleteSubject } from "@/lib/actions";

export function AddSubjectForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    const res = await addSubject({ code, name });
    setBusy(false);
    if (res?.error) return setMsg({ ok: false, text: res.error });
    setCode("");
    setName("");
    setMsg({ ok: true, text: "Subject added." });
    router.refresh();
  }

  const input =
    "rounded-lg border bg-panel2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";

  return (
    <form onSubmit={submit} className="rounded-xl border bg-panel p-4">
      <h3 className="text-sm font-semibold">Add a subject</h3>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code, for example MA24101"
          maxLength={12}
          required
          className={`${input} sm:w-52`}
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name, for example Maths"
          maxLength={80}
          required
          className={`${input} flex-1`}
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? "Adding…" : "Add subject"}
        </button>
      </div>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
    </form>
  );
}

export function DeleteSubjectButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(`Delete ${label} and all its files?`)) return;
        setBusy(true);
        const res = await deleteSubject(id);
        setBusy(false);
        if (res?.error) alert(res.error);
        router.refresh();
      }}
      className="rounded-lg border px-2.5 py-1 text-xs font-medium text-muted transition hover:border-danger/50 hover:text-danger disabled:opacity-50"
    >
      Delete
    </button>
  );
}
