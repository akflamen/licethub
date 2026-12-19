import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { Avatar, BranchTag, RoleTag } from "@/components/Tags";
import type { Announcement } from "@/lib/types";
import AnnouncementForm from "@/components/AnnouncementForm";
import DeleteAnnouncementButton from "@/components/DeleteAnnouncementButton";

export default async function AnnouncementsPage() {
  const { profile } = await requireVerified();
  const staff = profile.role === "admin" || profile.role === "moderator";
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("announcements")
    .select("*, author:profiles(username, branch, batch, role)")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });
  const announcements = (data ?? []) as Announcement[];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">Announcements</h1>
      <p className="mt-1 text-sm text-muted">News from the admin and moderators.</p>

      {staff && (
        <div className="mt-5">
          <AnnouncementForm />
        </div>
      )}

      <div className="mt-6 space-y-3">
        {announcements.length === 0 && (
          <p className="rounded-xl border bg-panel p-6 text-sm text-muted">No announcements yet.</p>
        )}
        {announcements.map((a) => (
          <article key={a.id} className="rounded-xl border bg-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {a.pinned && (
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                      Pinned
                    </span>
                  )}
                  <h2 className="text-base font-semibold">{a.title}</h2>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{a.body}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Avatar name={a.author?.username ?? "?"} />
                  <span className="font-medium text-text">{a.author?.username}</span>
                  <RoleTag role={a.author?.role} />
                  <BranchTag branch={a.author?.branch} batch={a.author?.batch} />
                  <span>·</span>
                  <span>{new Date(a.created_at).toLocaleString()}</span>
                </div>
              </div>
              {staff && <DeleteAnnouncementButton id={a.id} />}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
