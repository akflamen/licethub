import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { data: material } = await supabase
    .from("materials")
    .select("file_path, status, uploader_id")
    .eq("id", id)
    .maybeSingle();
  if (!material) return NextResponse.json({ error: "File not found." }, { status: 404 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, blocked, onboarded")
    .eq("id", user.id)
    .maybeSingle();
  const staff = profile?.role === "admin" || profile?.role === "moderator";
  if (material.status !== "approved" && material.uploader_id !== user.id && !staff) {
    return NextResponse.json({ error: "This file is not approved yet." }, { status: 403 });
  }

  const { data: signed, error } = await supabase.storage
    .from("materials")
    .createSignedUrl(material.file_path, 60, { download: true });
  if (error || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not create download link." }, { status: 500 });
  }
  return NextResponse.redirect(signed.signedUrl);
}
