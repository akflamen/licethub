import { requireAdmin } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { BranchTag } from "@/components/Tags";
import UserReviewButtons from "@/components/UserReviewButtons";

type PendingRow = {
  id: string;
  username: string;
  branch: string | null;
  batch: string | null;
  created_at: string;
  student_private: { college_email: string } | { college_email: string }[] | null;
};

function emailOf(row: PendingRow) {
  const sp = row.student_private;
  if (!sp) return "—";
  return Array.isArray(sp) ? (sp[0]?.college_email ?? "—") : sp.college_email;
}

export default async function PendingUsersPage() {
  await requireAdmin();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("profiles")
    .select("id, username, branch, batch, created_at, student_private(college_email)")
    .eq("status", "pending")
    .eq("onboarded", true)
    .order("created_at", { ascending: true });
  const rows = (data ?? []) as unknown as PendingRow[];

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Pending users ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="rounded-xl border bg-panel p-6 text-sm text-muted">
          No pending users. Everything is checked.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-panel p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{r.username}</p>
                <p className="mt-0.5 text-sm text-muted">College email: {emailOf(r)}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <BranchTag branch={r.branch} batch={r.batch} />
                  <span>·</span>
                  <span>{new Date(r.created_at).toLocaleString()}</span>
                </div>
              </div>
              <UserReviewButtons userId={r.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
