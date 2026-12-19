"use client";

import { useState } from "react";
import { REACTIONS } from "@/lib/constants";
import type { Reaction } from "@/lib/types";

export default function ReactionBar({
  reactions,
  meId,
  onToggle,
}: {
  reactions: Reaction[];
  meId: string;
  onToggle: (emoji: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const groups: { emoji: string; count: number; mine: boolean }[] = [];
  for (const r of reactions) {
    const g = groups.find((x) => x.emoji === r.emoji);
    if (g) {
      g.count += 1;
      if (r.user_id === meId) g.mine = true;
    } else {
      groups.push({ emoji: r.emoji, count: 1, mine: r.user_id === meId });
    }
  }

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1">
      {groups.map((g) => (
        <button
          key={g.emoji}
          type="button"
          onClick={() => onToggle(g.emoji)}
          aria-label={`React ${g.emoji}`}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-5 transition ${
            g.mine
              ? "border-accent bg-accent/12 text-accent"
              : "bg-panel2 text-muted hover:bg-hover"
          }`}
        >
          <span>{g.emoji}</span>
          {g.count > 1 && <span className="font-medium">{g.count}</span>}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Add reaction"
        title="Add reaction"
        className="rounded-full border px-2 py-0.5 text-xs leading-5 text-muted transition hover:bg-hover hover:text-text"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="inline-block align-[-2px]"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 14a4 4 0 0 0 7 0" />
          <path d="M9 9.5h.01M15 9.5h.01" />
        </svg>
      </button>
      {open && (
        <div className="flex items-center gap-0.5 rounded-full border bg-panel px-1 py-0.5 shadow-sm">
          {REACTIONS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                onToggle(e);
                setOpen(false);
              }}
              className="rounded-full px-1.5 py-0.5 text-base leading-none transition hover:bg-hover"
            >
              {e}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
