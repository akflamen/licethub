import Link from "next/link";
import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { Avatar, UserTags } from "@/components/Tags";
import type { Announcement, Subject } from "@/lib/types";
import { imageUrl } from "@/lib/constants";

export default async function HomePage() {
  const { profile } = await requireVerified();
  const supabase = await getSupabase();

  const [{ data: annData }, { data: subjData }, { data: matData }] = await Promise.all([
    supabase
      .from("announcements")
      .select("*, author:profiles(username, branch, batch, role)")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(2),
    supabase.from("subjects").select("*").order("code"),
    supabase.from("materials").select("subject_id").eq("status", "approved"),
  ]);

  const announcements = (annData ?? []) as Announcement[];
  const subjects = (subjData ?? []) as Subject[];
  const counts = new Map<string, number>();
  for (const row of matData ?? []) {
    counts.set(row.subject_id, (counts.get(row.subject_id) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome back, {profile.username}</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-muted">
          <UserTags role={profile.role} branch={profile.branch} batch={profile.batch} />
        </p>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Announcements</h2>
          <Link href="/announcements" className="text-sm font-medium text-accent hover:underline">
            View all
          </Link>
        </div>
        {announcements.length === 0 ? (
          <p className="rounded-xl border bg-panel p-4 text-sm text-muted">No announcements yet.</p>
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="rounded-xl border bg-panel p-4">
                <div className="flex items-center gap-2">
                  {a.pinned && (
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                      Pinned
                    </span>
                  )}
                  <h3 className="font-semibold">{a.title}</h3>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-muted">{a.body}</p>
                {a.image_path && (
                  <a href={imageUrl(a.image_path)} target="_blank" rel="noreferrer" className="mt-2 block w-fit">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl(a.image_path)}
                      alt="Announcement image"
                      loading="lazy"
                      className="max-h-56 max-w-full rounded-lg border object-cover"
                    />
                  </a>
                )}
                <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                  <Avatar name={a.author?.username ?? "?"} />
                  <span className="font-medium text-text">{a.author?.username}</span>
                  <UserTags role={a.author?.role} branch={a.author?.branch} batch={a.author?.batch} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Subjects</h2>
          <Link href="/materials" className="text-sm font-medium text-accent hover:underline">
            All subjects
          </Link>
        </div>
        {subjects.length === 0 ? (
          <p className="rounded-xl border bg-panel p-4 text-sm text-muted">
            No subjects added yet. The admin can add subjects from the admin panel.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                href={`/materials/${s.slug}`}
                className="rounded-xl border bg-panel p-4 transition hover:border-accent/60 hover:bg-hover"
              >
                <p className="text-base font-bold tracking-tight">{s.code}</p>
                <p className="mt-0.5 text-sm text-muted">{s.name}</p>
                <p className="mt-3 text-xs text-muted">{counts.get(s.id) ?? 0} files</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
