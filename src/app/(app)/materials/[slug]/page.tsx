import Link from "next/link";
import { notFound } from "next/navigation";
import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { BranchTag, RoleTag } from "@/components/Tags";
import { CATEGORIES } from "@/lib/constants";
import type { Material, Subject } from "@/lib/types";
import UploadForm from "@/components/UploadForm";
import DeleteMaterialButton from "@/components/DeleteMaterialButton";
import ReportButton from "@/components/ReportButton";

function prettySize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function SubjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cat?: string }>;
}) {
  const { profile } = await requireVerified();
  const { slug } = await params;
  const { cat } = await searchParams;
  const activeCat = CATEGORIES.some((c) => c.value === cat) ? (cat as string) : "paper";
  const staff = profile.role === "admin" || profile.role === "moderator";

  const supabase = await getSupabase();
  const { data: subjectData } = await supabase.from("subjects").select("*").eq("slug", slug).maybeSingle();
  if (!subjectData) notFound();
  const subject = subjectData as Subject;

  const { data: matData } = await supabase
    .from("materials")
    .select("*, uploader:profiles(username, branch, batch, role)")
    .eq("subject_id", subject.id)
    .eq("category", activeCat)
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  const materials = (matData ?? []) as Material[];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/materials" className="text-sm text-muted hover:text-text">
        ← All subjects
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{subject.code}</h1>
          <p className="mt-0.5 text-sm text-muted">{subject.name}</p>
        </div>
        <UploadForm subjectId={subject.id} defaultCategory={activeCat} />
      </div>

      <div className="mt-5 flex gap-1 overflow-x-auto border-b">
        {CATEGORIES.map((c) => (
          <Link
            key={c.value}
            href={`/materials/${subject.slug}?cat=${c.value}`}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition ${
              activeCat === c.value
                ? "border-accent text-accent"
                : "border-transparent text-muted hover:text-text"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>

      {materials.length === 0 ? (
        <p className="mt-6 rounded-xl border bg-panel p-6 text-sm text-muted">
          No files here yet. Upload one and help your batch.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {materials.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-xl border bg-panel p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-xs font-bold text-accent">
                PDF
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.title}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <span>{m.uploader?.username}</span>
                  <RoleTag role={m.uploader?.role} />
                  <BranchTag branch={m.uploader?.branch} batch={m.uploader?.batch} />
                  <span>·</span>
                  <span>{prettySize(m.file_size)}</span>
                  <span>·</span>
                  <span>{new Date(m.created_at).toLocaleDateString()}</span>
                </p>
              </div>
              <a
                href={`/api/materials/${m.id}/download`}
                className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-on-accent transition hover:bg-accent-hover"
              >
                Download
              </a>
              {staff ? (
                <DeleteMaterialButton materialId={m.id} />
              ) : (
                <ReportButton targetType="material" targetId={m.id} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
