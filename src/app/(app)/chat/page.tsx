import Link from "next/link";
import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { ROOMS } from "@/lib/constants";
import type { Message, Room } from "@/lib/types";
import ChatRoom from "@/components/ChatRoom";

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { profile, user } = await requireVerified();
  const sp = await searchParams;
  const room: Room = ROOMS.some((r) => r.value === sp.room) ? (sp.room as Room) : "normal";

  const supabase = await getSupabase();
  const { data } = await supabase
    .from("messages")
    .select("*, author:profiles(username, branch, batch, role)")
    .eq("room", room)
    .order("created_at", { ascending: false })
    .limit(100);
  const messages = ((data ?? []) as Message[]).reverse();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-bold tracking-tight">Chat</h1>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {ROOMS.map((r) => (
          <Link
            key={r.value}
            href={`/chat?room=${r.value}`}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              room === r.value
                ? "bg-accent text-on-accent"
                : "border bg-panel text-muted hover:bg-hover hover:text-text"
            }`}
            title={r.hint}
          >
            {r.label}
          </Link>
        ))}
      </div>
      <div className="mt-4">
        <ChatRoom
          key={room}
          room={room}
          initialMessages={messages}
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
