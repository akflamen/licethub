import { requireAdmin } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { UserTags } from "@/components/Tags";
import { CATEGORIES } from "@/lib/constants";
import MaterialReviewButtons from "@/components/MaterialReviewButtons";

type Row = {
  id: string;
  title: string;
  category: string;
  status: string;
  ai_note: string | null;
  created_at: string;
  file_size: number | null;
  subject: { code: string; name: string } | { code: string; name: string }[] | null;
  uploader: { username: string; role: string | null; branch: string | null; batch: string | null } | { username: string; role: string | null; branch: string | null; batch: string | null }[] | null;
};

function one<T>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

export default async function PendingMaterialsPage() {
  await requireAdmin();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("materials")
    .select(
      "id, title, category, status, ai_note, created_at, file_size, subject:subjects(code, name), uploader:profiles(username, role, branch, batch)",
    )
    .in("status", ["pending", "fishy"])
    .order("created_at", { ascending: true });
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Waiting for your approval ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="rounded-xl border bg-panel p-6 text-sm text-muted">
          Nothing to review. Valid uploads are approved automatically.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const subject = one(r.subject);
            const uploader = one(r.uploader);
            const cat = CATEGORIES.find((c) => c.value === r.category)?.label ?? r.category;
            return (
              <li key={r.id} className="rounded-xl border bg-panel p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {r.status === "fishy" && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                          Needs check
                        </span>
                      )}
                      {r.status === "pending" && (
                        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] font-semibold text-muted ring-1 ring-border">
                          Check did not run
                        </span>
                      )}
                      <p className="font-semibold">{r.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {subject ? `${subject.code} · ${subject.name}` : "Unknown subject"} · {cat} ·{" "}
                      {r.file_size ? `${(r.file_size / (1024 * 1024)).toFixed(2)} MB` : "—"}
                    </p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <span>{uploader?.username}</span>
                      <UserTags role={uploader?.role} branch={uploader?.branch} batch={uploader?.batch} />
                      <span>·</span>
                      <span>{new Date(r.created_at).toLocaleString()}</span>
                    </p>
                    {r.ai_note && (
                      <p className="mt-2 rounded-lg bg-panel2 p-2.5 text-xs leading-5 text-muted">
                        Check result: {r.ai_note}
                      </p>
                    )}
                    <a
                      href={`/api/materials/${r.id}/download`}
                      className="mt-2 inline-block text-xs font-medium text-accent hover:underline"
                    >
                      Open the PDF →
                    </a>
                  </div>
                  <MaterialReviewButtons materialId={r.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
