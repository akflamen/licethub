import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import OnboardingForm from "@/components/OnboardingForm";
import SignOutButton from "@/components/SignOutButton";
import Logo from "@/components/Logo";

export default async function OnboardingPage() {
  const { profile } = await requireUser();
  if (profile.onboarded) redirect("/");

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-panel p-7 shadow-sm">
        <div className="mb-5 flex items-center gap-2 text-lg font-bold tracking-tight">
          <Logo size={30} />
          <span className="tracking-tight">
            licet<span className="text-accent">hub</span>
          </span>
        </div>
        <h1 className="text-xl font-semibold">Set up your profile</h1>
        <p className="mt-1 text-sm text-muted">
          These details go to the admin for verification. It usually takes a day.
        </p>
        <OnboardingForm defaultUsername={profile.username} />
        <div className="mt-6 border-t pt-4">
          <SignOutButton className="text-sm text-muted hover:text-danger" />
        </div>
      </div>
    </div>
  );
}
