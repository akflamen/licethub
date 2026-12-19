"use client";

import { useState } from "react";
import { Avatar, UserTags } from "@/components/Tags";

export type ChatMember = {
  id: string;
  username: string;
  branch: string | null;
  batch: string | null;
  role: string;
};

const RANK: Record<string, number> = { admin: 0, moderator: 1, student: 2 };

function Row({ m, meId }: { m: ChatMember; meId: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-hover">
      <Avatar name={m.username} size={8} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {m.username}
          {m.id === meId && <span className="ml-1 text-xs text-muted">(you)</span>}
        </p>
        <span className="mt-0.5 flex items-center gap-1.5">
          <UserTags role={m.role} branch={m.branch} batch={m.batch} />
        </span>
      </div>
    </li>
  );
}

export default function ChatMembers({
  members,
  meId,
  myBranch,
}: {
  members: ChatMember[];
  meId: string;
  myBranch: string | null;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const sortFn = (a: ChatMember, b: ChatMember) =>
    (RANK[a.role] ?? 3) - (RANK[b.role] ?? 3) || a.username.localeCompare(b.username);

  const sameDept = members
    .filter((m) => myBranch && m.branch === myBranch)
    .sort(sortFn);
  const others = members
    .filter((m) => !myBranch || m.branch !== myBranch)
    .sort(sortFn);

  const matches = (m: ChatMember) =>
    [m.username, m.branch ?? "", m.batch ?? "", m.role].some((v) =>
      v.toLowerCase().includes(q),
    );

  const searchResults = q ? members.filter(matches).sort(sortFn) : [];

  const list =
    members.length === 0 ? (
      <p className="px-2 py-4 text-sm text-muted">No members yet.</p>
    ) : q ? (
      searchResults.length === 0 ? (
        <p className="px-2 py-4 text-sm text-muted">No member found.</p>
      ) : (
        <>
          <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Results ({searchResults.length})
          </p>
          <ul className="space-y-1">
            {searchResults.map((m) => (
              <Row key={m.id} m={m} meId={meId} />
            ))}
          </ul>
        </>
      )
    ) : (
      <>
        {sameDept.length > 0 && (
          <>
            <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {myBranch} ({sameDept.length})
            </p>
            <ul className="space-y-1">
              {sameDept.map((m) => (
                <Row key={m.id} m={m} meId={meId} />
              ))}
            </ul>
          </>
        )}
        {others.length > 0 && (
          <>
            <p className="px-2 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {sameDept.length > 0 ? "Other departments" : "Members"} ({others.length})
            </p>
            <ul className="space-y-1">
              {others.map((m) => (
                <Row key={m.id} m={m} meId={meId} />
              ))}
            </ul>
          </>
        )}
      </>
    );

  return (
    <div>
      <div className="px-2 pb-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search members"
          aria-label="Search members"
          className="w-full rounded-lg border bg-panel2 px-3 py-1.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
      </div>
      {list}
    </div>
  );
}
