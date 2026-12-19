import Link from "next/link";
import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import type { Subject } from "@/lib/types";

export default async function MaterialsPage() {
  await requireVerified();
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
      <h1 className="text-2xl font-bold tracking-tight">Materials</h1>
      <p className="mt-1 text-sm text-muted">Pick a subject to see papers, notes and books.</p>

      {subjects.length === 0 ? (
        <p className="mt-6 rounded-xl border bg-panel p-6 text-sm text-muted">
          No subjects yet. The admin can add subjects from the admin panel.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/materials/${s.slug}`}
              className="rounded-xl border bg-panel p-5 transition hover:border-accent/60 hover:bg-hover"
            >
              <p className="text-lg font-bold tracking-tight">{s.code}</p>
              <p className="mt-0.5 text-sm text-muted">{s.name}</p>
              <p className="mt-4 text-xs text-muted">{counts.get(s.id) ?? 0} files</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
