import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import type { Message, Reaction } from "@/lib/types";
import ChatRoom from "@/components/ChatRoom";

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

  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] max-w-4xl flex-col md:h-[calc(100dvh-5.5rem)]">
      <h1 className="shrink-0 text-2xl font-bold tracking-tight">Chat</h1>
      <div className="mt-4 flex min-h-0 flex-1 flex-col">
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
    </div>
  );
}
