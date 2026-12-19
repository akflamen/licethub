"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Avatar, BranchTag, RoleTag } from "@/components/Tags";
import { deleteMessage } from "@/lib/actions";
import ReportButton from "@/components/ReportButton";
import type { Message, Room } from "@/lib/types";

type Props = {
  room: Room;
  initialMessages: Message[];
  me: { id: string; username: string; branch: string | null; batch: string | null; role: string };
};

export default function ChatRoom({ room, initialMessages, me }: Props) {
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const staff = me.role === "admin" || me.role === "moderator";

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    const channel = supabase
      .channel(`room-${room}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `room=eq.${room}` },
        async (payload) => {
          const row = payload.new as Message;
          const { data: author } = await supabase
            .from("profiles")
            .select("username, branch, batch, role")
            .eq("id", row.user_id)
            .maybeSingle();
          setMessages((prev) =>
            prev.some((m) => m.id === row.id)
              ? prev
              : [...prev, { ...row, author: author ?? null }],
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        (payload) => {
          const old = payload.old as { id?: string };
          if (old?.id) setMessages((prev) => prev.filter((m) => m.id !== old.id));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room, supabase]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setError("");
    setSending(true);
    const { data, error } = await supabase
      .from("messages")
      .insert({ room, user_id: me.id, body })
      .select("*")
      .single();
    setSending(false);
    if (error) {
      setError(error.message);
      return;
    }
    setText("");
    if (data) {
      setMessages((prev) =>
        prev.some((m) => m.id === data.id)
          ? prev
          : [
              ...prev,
              {
                ...(data as Message),
                author: {
                  username: me.username,
                  branch: me.branch,
                  batch: me.batch,
                  role: me.role as NonNullable<Message["author"]>["role"],
                },
              },
            ],
      );
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this message?")) return;
    const res = await deleteMessage(id);
    if (res?.error) return alert(res.error);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col md:h-[calc(100dvh-4rem)]">
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border bg-panel p-4">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">No messages yet. Say hi.</p>
        ) : (
          <ul className="space-y-4">
            {messages.map((m) => (
              <li key={m.id} className="group flex gap-3">
                <Avatar name={m.author?.username ?? "?"} size={8} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold">{m.author?.username ?? "Student"}</span>
                    <RoleTag role={m.author?.role} />
                    <BranchTag branch={m.author?.branch} batch={m.author?.batch} />
                    <span className="text-[11px] text-muted">
                      {new Date(m.created_at).toLocaleString([], {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {staff && (
                      <button
                        type="button"
                        onClick={() => remove(m.id)}
                        title="Delete message"
                        aria-label="Delete message"
                        className="ml-auto rounded px-1.5 py-0.5 text-muted opacity-0 transition hover:text-danger group-hover:opacity-100 max-md:opacity-100"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                          <path d="M4 7h16" />
                          <path d="M9 7V4h6v3" />
                          <path d="M6 7l1 13h10l1-13" />
                        </svg>
                      </button>
                    )}
                    {!staff && (
                      <span className="ml-auto opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
                        <ReportButton targetType="message" targetId={m.id} />
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-6">{m.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Message"
          className="min-w-0 flex-1 rounded-lg border bg-panel px-3 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
