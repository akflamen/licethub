import Link from "next/link";
import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import type { Subject } from "@/lib/types";

export default async function MaterialsPage() {
  const { profile } = await requireVerified();
  const isAdmin = profile.role === "admin";
  const supabase = await getSupabase();
  const [{ data: subjData }, { data: matData }] = await Promise.all([
    supabase.from("subjects").select("*").order("code"),
    supabase.from("materials").select("subject_id").eq("status", "approved"),
  ]);
  const subjects = (subjData ?? []) as Subject[];
  const counts = new Map<string, number>();
  for (const row of matData ?? []) {
    counts.set(row.subject_id, (counts.get(row.subject_id) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Materials</h1>
          <p className="mt-1 text-sm text-muted">Pick a subject folder to see papers, notes and books.</p>
        </div>
        {isAdmin && (
          <Link
            href="/admin/subjects"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
          >
            + New subject folder
          </Link>
        )}
      </div>

      {subjects.length === 0 ? (
        <p className="mt-6 rounded-xl border bg-panel p-6 text-sm text-muted">
          No subject folders yet. Go to Admin panel, then Subjects, and add a subject.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/materials/${s.slug}`}
              className="rounded-xl border bg-panel p-5 transition hover:border-accent/60 hover:bg-hover"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/12 text-accent">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                </svg>
              </span>
              <p className="mt-3 text-lg font-bold tracking-tight">{s.code}</p>
              <p className="mt-0.5 text-sm text-muted">{s.name}</p>
              <p className="mt-4 text-xs text-muted">{counts.get(s.id) ?? 0} files</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
