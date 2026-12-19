"use client";

import { useState } from "react";
import { completeOnboarding } from "@/lib/actions";
import { BATCHES, BRANCHES } from "@/lib/constants";

export default function OnboardingForm({ defaultUsername }: { defaultUsername: string }) {
  const [username, setUsername] = useState(defaultUsername);
  const [collegeEmail, setCollegeEmail] = useState("");
  const [branch, setBranch] = useState("");
  const [batch, setBatch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!branch) return setError("Pick your branch.");
    if (!batch) return setError("Pick your batch.");
    setLoading(true);
    const res = await completeOnboarding({ username, collegeEmail, branch, batch });
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  }

  const input =
    "w-full rounded-lg border bg-panel2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="username">
          Username
        </label>
        <input
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={24}
          required
          placeholder="For example: rahul_24"
          className={input}
        />
        <p className="mt-1 text-xs text-muted">
          This is shown to other students. You can change it only once a month later.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="collegeEmail">
          College email
        </label>
        <input
          id="collegeEmail"
          type="email"
          value={collegeEmail}
          onChange={(e) => setCollegeEmail(e.target.value)}
          required
          placeholder="name@college.edu"
          className={input}
        />
        <p className="mt-1 text-xs text-muted">Only the admin can see this. Other students cannot.</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="branch">
          Branch
        </label>
        <select
          id="branch"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          required
          className={input}
        >
          <option value="" disabled>
            Select your branch
          </option>
          {BRANCHES.map((b) => (
            <option key={b.value} value={b.value}>
              {b.value} — {b.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="batch">
          Batch
        </label>
        <select
          id="batch"
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          required
          className={input}
        >
          <option value="" disabled>
            Select your batch
          </option>
          {BATCHES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">
          Your tag shows as {branch ? branch + (batch ? batch.split("-")[1] : "..") : "CSE30"} in chat.
        </p>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-60"
      >
        {loading ? "Sending…" : "Send for verification"}
      </button>
    </form>
  );
}
