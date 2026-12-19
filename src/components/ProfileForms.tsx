"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { changeUsername, updateBranchBatch } from "@/lib/actions";
import { BATCHES, BRANCHES } from "@/lib/constants";

const input =
  "w-full rounded-lg border bg-panel2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_CHANGES = 3;

export default function ProfileForms({
  username,
  usernameChanges,
  branch,
  batch,
}: {
  username: string;
  usernameChanges: string[];
  branch: string;
  batch: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(username);
  const [nameMsg, setNameMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const [nameBusy, setNameBusy] = useState(false);

  const [br, setBr] = useState(branch);
  const [ba, setBa] = useState(batch);
  const [detailMsg, setDetailMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);

  const now = Date.now();
  const recent = usernameChanges
    .map((s) => new Date(s).getTime())
    .filter((t) => t > now - WINDOW_MS)
    .sort((a, b) => a - b);
  const used = recent.length;
  const left = Math.max(0, MAX_CHANGES - used);
  const canChange = left > 0;
  const nextChange = !canChange && recent.length ? new Date(recent[0] + WINDOW_MS) : null;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setNameMsg(null);
    if (name.trim() === username) return setNameMsg({ ok: false, text: "That is your current username." });
    setNameBusy(true);
    const res = await changeUsername(name);
    setNameBusy(false);
    if (res?.error) return setNameMsg({ ok: false, text: res.error });
    setNameMsg({ ok: true, text: "Username changed." });
    router.refresh();
  }

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setDetailMsg(null);
    setDetailBusy(true);
    const res = await updateBranchBatch(br, ba);
    setDetailBusy(false);
    if (res?.error) return setDetailMsg({ ok: false, text: res.error });
    setDetailMsg({ ok: true, text: "Details saved." });
    router.refresh();
  }

  return (
    <>
      <div className="rounded-2xl border bg-panel p-6">
        <h2 className="text-sm font-semibold">Username</h2>
        <p className="mt-1 text-xs text-muted">
          Shown to other students. You can change it {MAX_CHANGES} times in 30 days.{" "}
          {canChange
            ? `${left} ${left === 1 ? "change" : "changes"} left.`
            : `Limit reached. Next change is on ${nextChange?.toLocaleDateString()}.`}
        </p>
        <form onSubmit={saveName} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            disabled={!canChange}
            className={`${input} disabled:opacity-60`}
          />
          <button
            type="submit"
            disabled={!canChange || nameBusy}
            className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
          >
            {nameBusy ? "Saving…" : "Change username"}
          </button>
        </form>
        {nameMsg && (
          <p className={`mt-2 text-sm ${nameMsg.ok ? "text-success" : "text-danger"}`}>{nameMsg.text}</p>
        )}
      </div>

      <div className="rounded-2xl border bg-panel p-6">
        <h2 className="text-sm font-semibold">Branch and batch</h2>
        <p className="mt-1 text-xs text-muted">Your tag in chat is branch + batch, for example CSE30.</p>
        <form onSubmit={saveDetails} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select value={br} onChange={(e) => setBr(e.target.value)} className={input} aria-label="Branch">
            {BRANCHES.map((b) => (
              <option key={b.value} value={b.value}>
                {b.value} — {b.label}
              </option>
            ))}
          </select>
          <select value={ba} onChange={(e) => setBa(e.target.value)} className={input} aria-label="Batch">
            {BATCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={detailBusy}
              className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-hover disabled:opacity-60"
            >
              {detailBusy ? "Saving…" : "Save details"}
            </button>
          </div>
        </form>
        {detailMsg && (
          <p className={`mt-2 text-sm ${detailMsg.ok ? "text-success" : "text-danger"}`}>
            {detailMsg.text}
          </p>
        )}
      </div>
    </>
  );
}
