import Link from "next/link";
import { requireAdmin } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { BranchTag, RoleTag } from "@/components/Tags";
import { BATCHES, BRANCHES } from "@/lib/constants";
import StudentRowActions from "@/components/StudentRowActions";

type Row = {
  id: string;
  username: string;
  branch: string | null;
  batch: string | null;
  role: string;
  status: string;
  blocked: boolean;
  blocked_reason: string | null;
  created_at: string;
  student_private: { college_email: string } | { college_email: string }[] | null;
};

function emailOf(row: Row) {
  const sp = row.student_private;
  if (!sp) return "—";
  return Array.isArray(sp) ? (sp[0]?.college_email ?? "—") : sp.college_email;
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { user } = await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const branch = sp.branch ?? "";
  const batch = sp.batch ?? "";
  const role = sp.role ?? "";
  const status = sp.status ?? "";
  const sort = sp.sort ?? "newest";

  const supabase = await getSupabase();
  let query = supabase
    .from("profiles")
    .select("id, username, branch, batch, role, status, blocked, blocked_reason, created_at, student_private(college_email)");

  if (q) query = query.ilike("username", `%${q.replace(/[%_]/g, "")}%`);
  if (branch) query = query.eq("branch", branch);
  if (batch) query = query.eq("batch", batch);
  if (role) query = query.eq("role", role);
  if (status === "blocked") query = query.eq("blocked", true);
  else if (status) query = query.eq("status", status);

  if (sort === "name") query = query.order("username", { ascending: true });
  else if (sort === "oldest") query = query.order("created_at", { ascending: true });
  else query = query.order("created_at", { ascending: false });

  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  const selectCls = "rounded-lg border bg-panel px-2.5 py-1.5 text-sm outline-none focus:border-accent";

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Students ({rows.length})
      </h2>

      <form method="get" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search username"
          className={`${selectCls} col-span-2`}
        />
        <select name="branch" defaultValue={branch} className={selectCls} aria-label="Filter by branch">
          <option value="">All branches</option>
          {BRANCHES.map((b) => (
            <option key={b.value} value={b.value}>
              {b.value}
            </option>
          ))}
        </select>
        <select name="batch" defaultValue={batch} className={selectCls} aria-label="Filter by batch">
          <option value="">All batches</option>
          {BATCHES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select name="role" defaultValue={role} className={selectCls} aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="student">Student</option>
          <option value="moderator">Moderator</option>
          <option value="admin">Admin</option>
        </select>
        <select name="status" defaultValue={status} className={selectCls} aria-label="Filter by status">
          <option value="">All status</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
          <option value="blocked">Blocked</option>
        </select>
        <select name="sort" defaultValue={sort} className={selectCls} aria-label="Sort">
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
        <div className="col-span-2 flex gap-2 sm:col-span-1">
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover"
          >
            Apply
          </button>
          <Link
            href="/admin/students"
            className="rounded-lg border px-3 py-1.5 text-sm text-muted hover:bg-hover"
          >
            Clear
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-xl border bg-panel p-6 text-sm text-muted">No students match.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl border bg-panel p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{r.username}</p>
                    {r.id === user.id && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                        You
                      </span>
                    )}
                    <RoleTag role={r.role} />
                    <BranchTag branch={r.branch} batch={r.batch} />
                    {!r.blocked && r.status === "verified" && (
                      <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-[11px] font-semibold text-green-700 dark:text-green-400">
                        Verified
                      </span>
                    )}
                    {r.status === "pending" && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                        Pending
                      </span>
                    )}
                    {r.status === "rejected" && (
                      <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                        Rejected
                      </span>
                    )}
                    {r.blocked && (
                      <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                        Blocked
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted">College email: {emailOf(r)}</p>
                  {r.blocked && r.blocked_reason && (
                    <p className="mt-0.5 text-xs text-danger">Block reason: {r.blocked_reason}</p>
                  )}
                  <p className="mt-0.5 text-xs text-muted">
                    Batch {r.batch ?? "—"} · Joined {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
                <StudentRowActions
                  userId={r.id}
                  role={r.role}
                  blocked={r.blocked}
                  isSelf={r.id === user.id}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
