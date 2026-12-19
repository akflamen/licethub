"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { createAnnouncement } from "@/lib/actions";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { MAX_IMAGE_BYTES } from "@/lib/constants";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function AnnouncementForm({ canPin = false, meId }: { canPin?: boolean; meId: string }) {
  const router = useRouter();
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Use a JPG, PNG, WEBP or GIF image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    let imagePath: string | null = null;
    if (imageFile) {
      const ext = (imageFile.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${meId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("images")
        .upload(path, imageFile, { contentType: imageFile.type });
      if (upErr) {
        setBusy(false);
        setError("Image upload failed. Try again.");
        return;
      }
      imagePath = path;
    }

    const res = await createAnnouncement({ title, body, pinned, imagePath });
    setBusy(false);
    if (res?.error) {
      if (imagePath) await supabase.storage.from("images").remove([imagePath]);
      return setError(res.error);
    }
    setTitle("");
    setBody("");
    setPinned(false);
    clearImage();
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
      {imagePreview && (
        <div className="relative mt-3 w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagePreview} alt="Selected image" className="max-h-56 rounded-lg border object-cover" />
          <button
            type="button"
            onClick={clearImage}
            aria-label="Remove image"
            className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-1.5 text-xs leading-5 text-white hover:bg-black/80"
          >
            ✕
          </button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          id="announcement-image-input"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={pickImage}
          className="hidden"
        />
        <label
          htmlFor="announcement-image-input"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm text-muted transition hover:bg-hover hover:text-text"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="m21 15-4.5-4.5L7 20" />
          </svg>
          Add photo
        </label>
        {canPin && (
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Pin to top
          </label>
        )}
      </div>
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
