import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import SignOutButton from "@/components/SignOutButton";

export default async function RejectedPage() {
  const { profile } = await requireUser();
  if (profile.status !== "rejected") redirect("/");

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-panel p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold">Verification was not approved</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          The admin could not verify your college email. Talk to the admin to fix this.
        </p>
        <div className="mt-6">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
