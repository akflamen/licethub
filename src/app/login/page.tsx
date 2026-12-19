import { redirect } from "next/navigation";
import { getSession } from "@/lib/guard";
import GoogleButton from "@/components/GoogleButton";
import Logo from "@/components/Logo";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/");

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-panel p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-2 text-xl font-bold tracking-tight">
          <Logo size={36} />
          <span className="text-2xl tracking-tight">
            licet<span className="text-accent">hub</span>
          </span>
        </div>
        <h1 className="text-lg font-semibold">Sign in to licethub</h1>
        <p className="mt-1 text-sm text-muted">
          Your college ecosystem. Materials, announcements and chat in one place.
        </p>
        <div className="mt-6">
          <GoogleButton />
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">
          Sign in with your personal Google account. After that, add your college email for
          verification.
        </p>
      </div>
    </div>
  );
}
