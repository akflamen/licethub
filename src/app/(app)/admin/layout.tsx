import { requireAdmin } from "@/lib/guard";
import AdminNav from "@/components/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight">Admin panel</h1>
      <p className="mt-1 text-sm text-muted">You have full control of licethub here.</p>
      <div className="mt-5">
        <AdminNav />
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}
