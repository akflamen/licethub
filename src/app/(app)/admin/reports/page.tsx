import { requireAdmin } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import ReportActions from "@/components/ReportActions";

type ReportRow = {
  id: string;
  target_type: "message" | "material";
  target_id: string;
  reason: string;
  created_at: string;
  reporter: { username: string } | { username: string }[] | null;
};

function one<T>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("reports")
    .select("id, target_type, target_id, reason, created_at, reporter:profiles(username)")
    .eq("status", "open")
    .order("created_at", { ascending: false });
  const reports = (data ?? []) as unknown as ReportRow[];

  const msgIds = reports.filter((r) => r.target_type === "message").map((r) => r.target_id);
  const matIds = reports.filter((r) => r.target_type === "material").map((r) => r.target_id);

  const msgMap = new Map<string, { body: string; username: string | null }>();
  const matMap = new Map<string, string>();

  if (msgIds.length) {
    const { data: msgs } = await supabase
      .from("messages")
      .select("id, body, author:profiles(username)")
      .in("id", msgIds);
    for (const m of msgs ?? []) {
      msgMap.set(m.id, { body: m.body, username: one(m.author as { username: string } | { username: string }[] | null)?.username ?? null });
    }
  }
  if (matIds.length) {
    const { data: mats } = await supabase.from("materials").select("id, title").in("id", matIds);
    for (const m of mats ?? []) matMap.set(m.id, m.title);
  }

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Open reports ({reports.length})
      </h2>
      {reports.length === 0 ? (
        <p className="rounded-xl border bg-panel p-6 text-sm text-muted">No open reports.</p>
      ) : (
        <ul className="space-y-2">
          {reports.map((r) => {
            const reporter = one(r.reporter)?.username ?? "Someone";
            const msg = msgMap.get(r.target_id);
            const matTitle = matMap.get(r.target_id);
            return (
              <li key={r.id} className="rounded-xl border bg-panel p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Reported {r.target_type}
                    </p>
                    {r.target_type === "message" ? (
                      msg ? (
                        <p className="mt-1 rounded-lg bg-panel2 p-2.5 text-sm">
                          <span className="font-medium">{msg.username ?? "Student"}:</span> {msg.body}
                        </p>
                      ) : (
                        <p className="mt-1 text-sm text-muted">Message was already deleted.</p>
                      )
                    ) : matTitle ? (
                      <p className="mt-1 rounded-lg bg-panel2 p-2.5 text-sm">{matTitle}</p>
                    ) : (
                      <p className="mt-1 text-sm text-muted">File was already deleted.</p>
                    )}
                    <p className="mt-2 text-sm text-muted">
                      Reason: {r.reason || "No reason given"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Reported by {reporter} · {new Date(r.created_at).toLocaleString()}
                    </p>
                  </div>
                  <ReportActions reportId={r.id} targetType={r.target_type} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
