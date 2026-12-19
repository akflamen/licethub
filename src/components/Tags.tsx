import { branchTag } from "@/lib/constants";

export function RoleTag({ role }: { role?: string | null }) {
  if (role === "admin") {
    return (
      <span className="inline-flex items-center rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold leading-4 text-red-600 dark:text-red-400">
        Admin
      </span>
    );
  }
  if (role === "moderator") {
    return (
      <span className="inline-flex items-center rounded-full bg-green-500/15 px-2 py-0.5 text-[11px] font-semibold leading-4 text-green-700 dark:text-green-400">
        Moderator
      </span>
    );
  }
  return null;
}

export function BranchTag({ branch, batch }: { branch?: string | null; batch?: string | null }) {
  const tag = branchTag(branch, batch);
  if (!tag) return null;
  return (
    <span className="inline-flex items-center rounded-full bg-panel2 px-2 py-0.5 text-[11px] font-medium leading-4 text-muted ring-1 ring-border">
      {tag}
    </span>
  );
}

export function UserTags({
  role,
  branch,
  batch,
}: {
  role?: string | null;
  branch?: string | null;
  batch?: string | null;
}) {
  const isStaff = role === "admin" || role === "moderator";
  return (
    <>
      <RoleTag role={role} />
      {!isStaff && <BranchTag branch={branch} batch={batch} />}
    </>
  );
}

export function Avatar({ name, size = 8 }: { name: string; size?: 8 | 10 | 16 }) {
  const letter = (name || "?").trim().charAt(0).toUpperCase() || "?";
  const cls =
    size === 16 ? "h-16 w-16 text-2xl" : size === 10 ? "h-10 w-10 text-base" : "h-8 w-8 text-sm";
  return (
    <span
      className={`${cls} inline-flex shrink-0 items-center justify-center rounded-full bg-accent/15 font-semibold text-accent`}
    >
      {letter}
    </span>
  );
}
