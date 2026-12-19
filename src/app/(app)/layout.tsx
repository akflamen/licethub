import AppShell from "@/components/AppShell";
import { requireVerified } from "@/lib/guard";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireVerified();
  return (
    <AppShell
      profile={{
        username: profile.username,
        branch: profile.branch,
        batch: profile.batch,
        role: profile.role,
      }}
    >
      {children}
    </AppShell>
  );
}
