import { redirect } from "next/navigation";
import { getSession } from "@/lib/guard";

export default async function RootPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const p = session.profile;
  if (!p.onboarded) redirect("/onboarding");
  if (p.blocked) redirect("/blocked");
  if (p.status === "rejected") redirect("/rejected");
  if (p.status !== "verified") redirect("/pending");
  redirect("/home");
}
