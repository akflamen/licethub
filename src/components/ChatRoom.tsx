"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Avatar, UserTags } from "@/components/Tags";
import { deleteMessage } from "@/lib/actions";
import ReportButton from "@/components/ReportButton";
import ReactionBar from "@/components/ReactionBar";
import { imageUrl, MAX_IMAGE_BYTES } from "@/lib/constants";
import type { Message, Reaction, Room } from "@/lib/types";

type Props = {
  room: Room;
  initialMessages: Message[];
  initialReactions: Reaction[];
  me: { id: string; username: string; branch: string | null; batch: string | null; role: string };
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function ChatRoom({ room, initialMessages, initialReactions, me }: Props) {
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [reactions, setReactions] = useState<Reaction[]>(initialReactions);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const staff = me.role === "admin" || me.role === "moderator";

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    setReactions(initialReactions);
  }, [initialReactions]);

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
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "reactions" },
        (payload) => {
          const row = payload.new as Reaction;
          setReactions((prev) => (prev.some((r) => r.id === row.id) ? prev : [...prev, row]));
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "reactions" },
        (payload) => {
          const old = payload.old as { id?: string };
          if (old?.id) setReactions((prev) => prev.filter((r) => r.id !== old.id));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room, supabase]);

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Use a JPG, PNG, WEBP or GIF image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body && !imageFile) return;
    setError("");
    setSending(true);

    let imagePath: string | null = null;
    if (imageFile) {
      const ext = (imageFile.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${me.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("images")
        .upload(path, imageFile, { contentType: imageFile.type });
      if (upErr) {
        setSending(false);
        setError("Image upload failed. Try again.");
        return;
      }
      imagePath = path;
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({ room, user_id: me.id, body, image_path: imagePath })
      .select("*")
      .single();
    setSending(false);
    if (error) {
      if (imagePath) await supabase.storage.from("images").remove([imagePath]);
      setError(error.message);
      return;
    }
    setText("");
    clearImage();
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

  async function toggleReaction(messageId: string, emoji: string) {
    const mine = reactions.find(
      (r) => r.target_id === messageId && r.user_id === me.id && r.emoji === emoji,
    );
    if (mine) {
      setReactions((prev) => prev.filter((r) => r.id !== mine.id));
      const { error } = await supabase.from("reactions").delete().eq("id", mine.id);
      if (error) {
        setReactions((prev) => (prev.some((r) => r.id === mine.id) ? prev : [...prev, mine]));
        setError(error.message);
      }
      return;
    }
    const tempId = `temp-${crypto.randomUUID()}`;
    const temp: Reaction = {
      id: tempId,
      target_type: "message",
      target_id: messageId,
      user_id: me.id,
      emoji,
      created_at: new Date().toISOString(),
    };
    setReactions((prev) => [...prev, temp]);
    const { data, error } = await supabase
      .from("reactions")
      .insert({ target_type: "message", target_id: messageId, user_id: me.id, emoji })
      .select("*")
      .single();
    if (error) {
      setReactions((prev) => prev.filter((r) => r.id !== tempId));
      return;
    }
    if (data) {
      setReactions((prev) =>
        prev.some((r) => r.id === data.id)
          ? prev.filter((r) => r.id !== tempId)
          : prev.map((r) => (r.id === tempId ? (data as Reaction) : r)),
      );
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this message?")) return;
    const res = await deleteMessage(id);
    if (res?.error) return alert(res.error);
    setMessages((prev) => prev.filter((m) => m.id !== id));
    setReactions((prev) => prev.filter((r) => r.target_id !== id));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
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
                    <UserTags role={m.author?.role} branch={m.author?.branch} batch={m.author?.batch} />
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
                  {m.body && (
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-6">{m.body}</p>
                  )}
                  {m.image_path && (
                    <a href={imageUrl(m.image_path)} target="_blank" rel="noreferrer" className="mt-2 block w-fit">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl(m.image_path)}
                        alt="Shared image"
                        loading="lazy"
                        className="max-h-72 max-w-full rounded-lg border object-cover"
                      />
                    </a>
                  )}
                  <ReactionBar
                    reactions={reactions.filter((r) => r.target_id === m.id)}
                    meId={me.id}
                    onToggle={(emoji) => toggleReaction(m.id, emoji)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      <form onSubmit={send} className="mt-3 flex shrink-0 flex-col gap-2">
        {imagePreview && (
          <div className="relative w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imagePreview} alt="Selected image" className="max-h-40 rounded-lg border object-cover" />
            <button
              type="button"
              onClick={clearImage}
              aria-label="Remove image"
              className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-1.5 text-xs leading-5 text-white hover:bg-black/80"
            >
              ✕
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={pickImage}
            className="hidden"
            id="chat-image-input"
          />
          <label
            htmlFor="chat-image-input"
            title="Send a photo"
            className="inline-flex cursor-pointer items-center justify-center rounded-lg border px-3 text-muted transition hover:bg-hover hover:text-text"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="8.5" cy="9.5" r="1.5" />
              <path d="m21 15-4.5-4.5L7 20" />
            </svg>
          </label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder="Message"
            className="min-w-0 flex-1 rounded-lg border bg-panel px-3 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
          />
          <button
            type="submit"
            disabled={sending || (!text.trim() && !imageFile)}
            className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
