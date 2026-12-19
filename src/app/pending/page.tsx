import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import SignOutButton from "@/components/SignOutButton";
import RefreshButton from "@/components/RefreshButton";

export default async function PendingPage() {
  const { profile } = await requireUser();
  if (!profile.onboarded) redirect("/onboarding");
  if (profile.blocked) redirect("/blocked");
  if (profile.status === "rejected") redirect("/rejected");
  if (profile.status === "verified") redirect("/");

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-panel p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </div>
        <h1 className="text-lg font-semibold">Waiting for verification</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Hi {profile.username}. Your details are with the admin. This usually takes a day. Come
          back after that.
        </p>
        <div className="mt-6">
          <RefreshButton />
        </div>
        <div className="mt-4">
          <SignOutButton className="text-xs text-muted underline hover:text-danger" />
        </div>
      </div>
    </div>
  );
}
