import { requireAdmin } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { AddSubjectForm, DeleteSubjectButton } from "@/components/SubjectForms";
import type { Subject } from "@/lib/types";

export default async function AdminSubjectsPage() {
  await requireAdmin();
  const supabase = await getSupabase();
  const { data } = await supabase.from("subjects").select("*").order("code");
  const subjects = (data ?? []) as Subject[];

  return (
    <div className="space-y-4">
      <p className="rounded-xl border bg-panel px-4 py-3 text-sm text-muted">
        Each subject you add here becomes a folder on the Materials page.
      </p>
      <AddSubjectForm />
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Subjects ({subjects.length})
        </h2>
        {subjects.length === 0 ? (
          <p className="rounded-xl border bg-panel p-6 text-sm text-muted">No subjects yet.</p>
        ) : (
          <ul className="space-y-2">
            {subjects.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl border bg-panel p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.code}</p>
                  <p className="text-sm text-muted">{s.name}</p>
                </div>
                <DeleteSubjectButton id={s.id} label={`${s.code} ${s.name}`} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
