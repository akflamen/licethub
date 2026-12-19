import { cache } from "react";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

export type Session = { user: User; profile: Profile };

// Cached per request so layout and page share one auth + profile lookup.
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return null;
  return { user, profile: profile as Profile };
});

export async function requireUser(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireVerified(): Promise<Session> {
  const session = await requireUser();
  const p = session.profile;
  if (!p.onboarded) redirect("/onboarding");
  if (p.blocked) redirect("/blocked");
  if (p.status === "rejected") redirect("/rejected");
  if (p.status !== "verified") redirect("/pending");
  return session;
}

export async function requireStaff(): Promise<Session> {
  const session = await requireVerified();
  if (session.profile.role !== "admin" && session.profile.role !== "moderator") {
    redirect("/home");
  }
  return session;
}

export async function requireAdmin(): Promise<Session> {
  const session = await requireVerified();
  if (session.profile.role !== "admin") redirect("/home");
  return session;
}
