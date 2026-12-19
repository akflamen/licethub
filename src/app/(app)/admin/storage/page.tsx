import { requireAdmin } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { STORAGE_LIMIT_BYTES } from "@/lib/constants";

function mb(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

export default async function AdminStoragePage() {
  await requireAdmin();
  const supabase = await getSupabase();
  const { data } = await supabase.from("materials").select("file_size, status");
  const rows = (data ?? []) as { file_size: number | null; status: string }[];

  const used = rows.reduce((sum, r) => sum + (r.file_size ?? 0), 0);
  const pct = Math.min(100, Math.round((used / STORAGE_LIMIT_BYTES) * 100));
  const byStatus = new Map<string, { count: number; size: number }>();
  for (const r of rows) {
    const cur = byStatus.get(r.status) ?? { count: 0, size: 0 };
    cur.count += 1;
    cur.size += r.file_size ?? 0;
    byStatus.set(r.status, cur);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-panel p-5">
        <p className="text-sm font-semibold">Supabase Storage</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">
          {mb(used)} MB <span className="text-base font-medium text-muted">/ {mb(STORAGE_LIMIT_BYTES)} MB</span>
        </p>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-panel2">
          <div
            className={`h-full rounded-full ${pct > 85 ? "bg-danger" : pct > 60 ? "bg-amber-500" : "bg-accent"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          {pct}% used. {rows.length} files in total. When it is close to full, move files to
          Backblaze B2 or delete old files.
        </p>
        {pct > 85 && (
          <p className="mt-2 rounded-lg bg-red-500/10 p-2.5 text-sm text-danger">
            Storage is almost full. New uploads may fail after the limit.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["approved", "Approved"],
          ["fishy", "Needs check"],
          ["pending", "Pending check"],
          ["rejected", "Rejected"],
        ].map(([key, label]) => {
          const s = byStatus.get(key) ?? { count: 0, size: 0 };
          return (
            <div key={key} className="rounded-xl border bg-panel p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
              <p className="mt-1 text-xl font-bold">{s.count}</p>
              <p className="text-xs text-muted">{mb(s.size)} MB</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
