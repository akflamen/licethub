import { requireVerified } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase/server";
import { Avatar, UserTags } from "@/components/Tags";
import SignOutButton from "@/components/SignOutButton";
import ProfileForms from "@/components/ProfileForms";
import { BATCHES, BRANCHES } from "@/lib/constants";

export default async function ProfilePage() {
  const { user, profile } = await requireVerified();
  const supabase = await getSupabase();
  const { data: priv } = await supabase
    .from("student_private")
    .select("college_email")
    .eq("user_id", user.id)
    .maybeSingle();

  const windowStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: changes } = await supabase
    .from("username_changes")
    .select("changed_at")
    .eq("user_id", user.id)
    .gt("changed_at", windowStart)
    .order("changed_at", { ascending: true });
  const usernameChanges = (changes ?? []).map((c) => c.changed_at as string);

  const branchName = BRANCHES.find((b) => b.value === profile.branch)?.label ?? "";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border bg-panel p-6">
        <div className="flex items-center gap-4">
          <Avatar name={profile.username} size={16} />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight">{profile.username}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <UserTags role={profile.role} branch={profile.branch} batch={profile.batch} />
              <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-[11px] font-semibold text-green-700 dark:text-green-400">
                Verified
              </span>
            </div>
            <p className="mt-2 text-xs text-muted">
              {branchName} · Batch {profile.batch} · {priv?.college_email ?? "—"}
            </p>
            <p className="mt-0.5 text-xs text-muted">Signed in with {user.email}</p>
          </div>
        </div>
      </div>

      <ProfileForms
        username={profile.username}
        usernameChanges={usernameChanges}
        branch={profile.branch ?? ""}
        batch={profile.batch ?? ""}
      />

      <div className="rounded-2xl border bg-panel p-6">
        <h2 className="text-sm font-semibold">Account</h2>
        <p className="mt-1 text-xs text-muted">
          {profile.role === "admin"
            ? "You are an admin. "
            : "Need to change your college email or batch? Ask the admin. "}
          Signing out removes this device from your account.
        </p>
        <div className="mt-4">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
