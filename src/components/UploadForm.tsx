"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { CATEGORIES, MAX_UPLOAD_BYTES } from "@/lib/constants";

async function sha256Hex(buffer: ArrayBuffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function UploadForm({
  subjectId,
  defaultCategory,
}: {
  subjectId: string;
  defaultCategory: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(defaultCategory);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ status: string; note: string } | null>(null);

  function reset() {
    setTitle("");
    setCategory(defaultCategory);
    setError("");
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Pick a PDF file.");
    if (!/\.pdf$/i.test(file.name)) return setError("Only PDF files are allowed.");
    if (file.size > MAX_UPLOAD_BYTES) return setError("File is larger than 20 MB.");
    if (title.trim().length < 3) return setError("Add a clear title.");

    setBusy(true);
    try {
      const supabase = getBrowserSupabase();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You are not signed in.");

      const buffer = await file.arrayBuffer();
      const hash = await sha256Hex(buffer);
      const path = `${subjectId}/${crypto.randomUUID()}.pdf`;

      const { error: upErr } = await supabase.storage
        .from("materials")
        .upload(path, file, { contentType: "application/pdf", upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { data: row, error: insErr } = await supabase
        .from("materials")
        .insert({
          subject_id: subjectId,
          category,
          title: title.trim(),
          file_path: path,
          file_name: file.name,
          file_size: file.size,
          file_hash: hash,
          uploader_id: user.id,
          status: "pending",
        })
        .select("id")
        .single();
      if (insErr || !row) throw new Error(insErr?.message ?? "Could not save the file.");

      const res = await fetch("/api/materials/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Check failed.");
      setResult({ status: data.status, note: data.note ?? "" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full rounded-lg border bg-panel2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
      >
        + Upload PDF
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl border bg-panel p-6 shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Upload material</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-muted hover:bg-hover hover:text-text"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {result ? (
              <div className="mt-5">
                {result.status === "approved" && (
                  <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400">
                    Uploaded and approved. It is live now.
                  </p>
                )}
                {result.status === "fishy" && (
                  <p className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                    Uploaded. It needs admin approval before it shows up.
                  </p>
                )}
                {result.status === "rejected" && (
                  <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
                    Upload rejected. It was not added.
                  </p>
                )}
                {result.note && <p className="mt-2 text-xs text-muted">Reason: {result.note}</p>}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-5 w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium" htmlFor="mat-title">
                    Title
                  </label>
                  <input
                    id="mat-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    maxLength={120}
                    placeholder="For example: Maths mid-sem 2025 question paper"
                    className={input}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium" htmlFor="mat-cat">
                    Category
                  </label>
                  <select
                    id="mat-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={input}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium" htmlFor="mat-file">
                    PDF file
                  </label>
                  <input
                    id="mat-file"
                    ref={fileRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                    className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent/12 file:px-3 file:py-2 file:text-sm file:font-medium file:text-accent"
                  />
                  <p className="mt-1 text-xs text-muted">
                    PDF only, up to 20 MB. AI checks it. If it looks fine, it goes live at once.
                  </p>
                </div>
                {error && <p className="text-sm text-danger">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-60"
                >
                  {busy ? "Uploading and checking…" : "Upload"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
