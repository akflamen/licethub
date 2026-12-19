"use client";

import { signOut } from "@/lib/actions";

export default function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={
          className ??
          "rounded-lg border border-danger/40 px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/10"
        }
      >
        Sign out
      </button>
    </form>
  );
}
