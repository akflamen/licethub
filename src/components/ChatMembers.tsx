import { Avatar, UserTags } from "@/components/Tags";

export type ChatMember = {
  id: string;
  username: string;
  branch: string | null;
  batch: string | null;
  role: string;
};

export default function ChatMembers({ members, meId }: { members: ChatMember[]; meId: string }) {
  const rank: Record<string, number> = { admin: 0, moderator: 1, student: 2 };
  const sorted = [...members].sort(
    (a, b) =>
      (rank[a.role] ?? 3) - (rank[b.role] ?? 3) || a.username.localeCompare(b.username),
  );

  if (sorted.length === 0) {
    return <p className="px-2 py-4 text-sm text-muted">No members yet.</p>;
  }

  return (
    <ul className="space-y-1">
      {sorted.map((m) => (
        <li
          key={m.id}
          className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-hover"
        >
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
      ))}
    </ul>
  );
}
