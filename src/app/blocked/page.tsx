import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import SignOutButton from "@/components/SignOutButton";

export default async function BlockedPage() {
  const { profile } = await requireUser();
  if (!profile.blocked) redirect("/");

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-panel p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-danger">Your account is blocked</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          You cannot use chat, uploads or reports now.
        </p>
        {profile.blocked_reason && (
          <p className="mt-3 rounded-lg bg-panel2 p-3 text-sm">Reason: {profile.blocked_reason}</p>
        )}
        <p className="mt-3 text-xs text-muted">Talk to the admin if you think this is a mistake.</p>
        <div className="mt-6">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
