"use client";

import { useMemo, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import ReactionBar from "@/components/ReactionBar";
import type { Reaction } from "@/lib/types";

export default function AnnouncementReactions({
  targetId,
  meId,
  initialReactions,
}: {
  targetId: string;
  meId: string;
  initialReactions: Reaction[];
}) {
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const [reactions, setReactions] = useState<Reaction[]>(initialReactions);

  async function toggle(emoji: string) {
    const mine = reactions.find((r) => r.user_id === meId && r.emoji === emoji);
    if (mine) {
      setReactions((prev) => prev.filter((r) => r.id !== mine.id));
      const { error } = await supabase.from("reactions").delete().eq("id", mine.id);
      if (error) setReactions((prev) => (prev.some((r) => r.id === mine.id) ? prev : [...prev, mine]));
      return;
    }
    const tempId = `temp-${crypto.randomUUID()}`;
    const temp: Reaction = {
      id: tempId,
      target_type: "announcement",
      target_id: targetId,
      user_id: meId,
      emoji,
      created_at: new Date().toISOString(),
    };
    setReactions((prev) => [...prev, temp]);
    const { data, error } = await supabase
      .from("reactions")
      .insert({ target_type: "announcement", target_id: targetId, user_id: meId, emoji })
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

  return <ReactionBar reactions={reactions} meId={meId} onToggle={toggle} />;
}
