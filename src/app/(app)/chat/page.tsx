import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import type { Message, Reaction } from "@/lib/types";
import ChatRoom from "@/components/ChatRoom";
import ChatMembers, { type ChatMember } from "@/components/ChatMembers";

export default async function ChatPage() {
  const { profile, user } = await requireVerified();

  const supabase = await getSupabase();
  const { data } = await supabase
    .from("messages")
    .select("*, author:profiles(username, branch, batch, role)")
    .eq("room", "normal")
    .order("created_at", { ascending: false })
    .limit(100);
  const messages = ((data ?? []) as Message[]).reverse();

  const ids = messages.map((m) => m.id);
  let reactions: Reaction[] = [];
  if (ids.length) {
    const { data: rdata } = await supabase
      .from("reactions")
      .select("*")
      .eq("target_type", "message")
      .in("target_id", ids);
    reactions = (rdata ?? []) as Reaction[];
  }

  const { data: memberData } = await supabase
    .from("profiles")
    .select("id, username, branch, batch, role")
    .eq("status", "verified")
    .eq("blocked", false);
  const members = (memberData ?? []) as ChatMember[];

  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] max-w-6xl flex-col md:h-[calc(100dvh-5.5rem)]">
      <h1 className="shrink-0 text-2xl font-bold tracking-tight">Chat</h1>

      <details className="mt-3 shrink-0 rounded-xl border bg-panel lg:hidden">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">
          Members ({members.length})
        </summary>
        <div className="max-h-56 overflow-y-auto border-t p-2">
          <ChatMembers members={members} meId={user.id} myBranch={profile.branch} />
        </div>
      </details>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <ChatRoom
            key="normal"
            room="normal"
            initialMessages={messages}
            initialReactions={reactions}
            me={{
              id: user.id,
              username: profile.username,
              branch: profile.branch,
              batch: profile.batch,
              role: profile.role,
            }}
          />
        </div>

        <aside className="hidden w-64 shrink-0 flex-col rounded-xl border bg-panel lg:flex">
          <div className="shrink-0 border-b px-4 py-3 text-sm font-semibold">
            Members ({members.length})
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <ChatMembers members={members} meId={user.id} myBranch={profile.branch} />
          </div>
        </aside>
      </div>
    </div>
  );
}
