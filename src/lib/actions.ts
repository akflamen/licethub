"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import { BATCHES, BRANCHES } from "@/lib/constants";
import { requireAdmin, requireStaff, requireUser, requireVerified } from "@/lib/guard";

export type ActionResult = { error?: string; ok?: boolean };

const BRANCH_VALUES: string[] = BRANCHES.map((b) => b.value);
const BATCH_VALUES: string[] = [...BATCHES];

function cleanText(value: unknown, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

// ---------- Auth / onboarding ----------

export async function completeOnboarding(input: {
  username: string;
  collegeEmail: string;
  branch: string;
  batch: string;
}): Promise<ActionResult> {
  const { user, profile } = await requireUser();
  const username = cleanText(input.username, 24);
  const collegeEmail = cleanText(input.collegeEmail, 120).toLowerCase();
  const branch = cleanText(input.branch, 10);
  const batch = cleanText(input.batch, 10);

  if (!/^[A-Za-z0-9_.]{3,24}$/.test(username)) {
    return { error: "Username must be 3 to 24 characters. Use letters, numbers, dot or underscore." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(collegeEmail)) {
    return { error: "Enter a valid college email." };
  }
  if (!BRANCH_VALUES.includes(branch)) return { error: "Pick a branch." };
  if (!BATCH_VALUES.includes(batch)) return { error: "Pick a batch." };

  const supabase = await getSupabase();
  const { error } = await supabase
    .from("profiles")
    .update({ username, branch, batch, onboarded: true })
    .eq("id", user.id);
  if (error) return { error: error.message };

  const { error: privErr } = await supabase
    .from("student_private")
    .upsert({ user_id: user.id, college_email: collegeEmail, updated_at: new Date().toISOString() });
  if (privErr) return { error: privErr.message };

  revalidatePath("/", "layout");
  if (profile.role === "admin") redirect("/home");
  redirect("/pending");
}

export async function changeUsername(usernameInput: string): Promise<ActionResult> {
  const { user } = await requireVerified();
  const username = cleanText(usernameInput, 24);
  if (!/^[A-Za-z0-9_.]{3,24}$/.test(username)) {
    return { error: "Username must be 3 to 24 characters. Use letters, numbers, dot or underscore." };
  }
  const supabase = await getSupabase();
  const { error } = await supabase.from("profiles").update({ username }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateBranchBatch(branchInput: string, batchInput: string): Promise<ActionResult> {
  const { user } = await requireVerified();
  const branch = cleanText(branchInput, 10);
  const batch = cleanText(batchInput, 10);
  if (!BRANCH_VALUES.includes(branch)) return { error: "Pick a branch." };
  if (!BATCH_VALUES.includes(batch)) return { error: "Pick a batch." };
  const supabase = await getSupabase();
  const { error } = await supabase.from("profiles").update({ branch, batch }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOut() {
  const supabase = await getSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------- Announcements ----------

export async function createAnnouncement(input: {
  title: string;
  body: string;
  pinned: boolean;
  imagePath?: string | null;
}): Promise<ActionResult> {
  const { user, profile } = await requireVerified();
  const staff = profile.role === "admin" || profile.role === "moderator";
  const title = cleanText(input.title, 120);
  const body = cleanText(input.body, 4000);
  const imagePath = input.imagePath ? cleanText(input.imagePath, 300) : null;
  if (title.length < 3) return { error: "Title is too short." };
  if (body.length < 3) return { error: "Body is too short." };
  if (imagePath && !imagePath.startsWith(`${user.id}/`)) return { error: "Bad image." };
  const supabase = await getSupabase();
  const { error } = await supabase
    .from("announcements")
    .insert({ title, body, pinned: staff && !!input.pinned, author_id: user.id, image_path: imagePath });
  if (error) return { error: error.message };
  revalidatePath("/announcements");
  revalidatePath("/home");
  return { ok: true };
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await getSupabase();
  const { data: ann } = await supabase
    .from("announcements")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  if (ann?.image_path) await supabase.storage.from("images").remove([ann.image_path]);
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/announcements");
  revalidatePath("/home");
  return { ok: true };
}

// ---------- Chat ----------

export async function deleteMessage(id: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await getSupabase();
  const { data: msg } = await supabase
    .from("messages")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  if (msg?.image_path) await supabase.storage.from("images").remove([msg.image_path]);
  const { error } = await supabase.from("messages").delete().eq("id", id);
  if (error) return { error: error.message };
  return { ok: true };
}

// ---------- Materials ----------

export async function deleteMaterial(id: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await getSupabase();
  const { data: material } = await supabase
    .from("materials")
    .select("id, file_path, subject:subjects(slug)")
    .eq("id", id)
    .maybeSingle();
  if (!material) return { error: "File not found." };
  if (material.file_path) {
    await supabase.storage.from("materials").remove([material.file_path]);
  }
  const { error } = await supabase.from("materials").delete().eq("id", id);
  if (error) return { error: error.message };
  const slug = (material.subject as { slug?: string } | null)?.slug;
  revalidatePath("/materials");
  if (slug) revalidatePath(`/materials/${slug}`);
  revalidatePath("/admin/materials");
  revalidatePath("/admin/storage");
  return { ok: true };
}

export async function reportContent(input: {
  targetType: "message" | "material";
  targetId: string;
  reason: string;
}): Promise<ActionResult> {
  const { user } = await requireVerified();
  const supabase = await getSupabase();
  const { error } = await supabase.from("reports").insert({
    target_type: input.targetType,
    target_id: input.targetId,
    reporter_id: user.id,
    reason: cleanText(input.reason, 300) || "Reported for review",
  });
  if (error) return { error: error.message };
  return { ok: true };
}

// ---------- Subjects (admin) ----------

export async function addSubject(input: { code: string; name: string }): Promise<ActionResult> {
  await requireAdmin();
  const code = cleanText(input.code, 20).toUpperCase().replace(/\s+/g, "");
  const name = cleanText(input.name, 80);
  if (!/^[A-Z0-9]{3,12}$/.test(code)) return { error: "Code must be 3 to 12 letters or numbers, for example MA24101." };
  if (name.length < 2) return { error: "Subject name is too short." };
  const supabase = await getSupabase();
  const { error } = await supabase.from("subjects").insert({ code, name, slug: code.toLowerCase() });
  if (error) return { error: error.code === "23505" ? "That subject code already exists." : error.message };
  revalidatePath("/materials");
  revalidatePath("/home");
  revalidatePath("/admin/subjects");
  return { ok: true };
}

export async function deleteSubject(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await getSupabase();
  const { data: files } = await supabase.from("materials").select("file_path").eq("subject_id", id);
  const paths = (files ?? []).map((f) => f.file_path).filter(Boolean);
  if (paths.length) await supabase.storage.from("materials").remove(paths);
  const { error } = await supabase.from("subjects").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/materials");
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/storage");
  return { ok: true };
}

// ---------- Admin: users & materials ----------

export async function adminSetUserStatus(userId: string, status: "verified" | "rejected"): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await getSupabase();
  const { error } = await supabase.from("profiles").update({ status }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/admin/users");
  revalidatePath("/admin/students");
  return { ok: true };
}

export async function adminSetBlocked(
  userId: string,
  blocked: boolean,
  reason: string,
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await getSupabase();
  const { error } = await supabase
    .from("profiles")
    .update({ blocked, blocked_reason: blocked ? cleanText(reason, 200) || "Blocked by admin" : null })
    .eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  return { ok: true };
}

export async function adminSetRole(userId: string, role: "student" | "moderator" | "admin"): Promise<ActionResult> {
  await requireAdmin();
  if (!["student", "moderator", "admin"].includes(role)) return { error: "Bad role." };
  const supabase = await getSupabase();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  return { ok: true };
}

export async function adminReviewMaterial(
  materialId: string,
  decision: "approved" | "rejected",
): Promise<ActionResult> {
  const { user } = await requireAdmin();
  const supabase = await getSupabase();
  const { error } = await supabase
    .from("materials")
    .update({ status: decision, reviewed_by: user.id })
    .eq("id", materialId)
    .in("status", ["pending", "fishy"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/materials");
  revalidatePath("/materials");
  return { ok: true };
}

export async function adminResolveReport(
  reportId: string,
  action: "dismiss" | "delete",
): Promise<ActionResult> {
  await requireStaff();
  const supabase = await getSupabase();
  const { data: report } = await supabase
    .from("reports")
    .select("*")
    .eq("id", reportId)
    .maybeSingle();
  if (!report) return { error: "Report not found." };

  if (action === "delete") {
    if (report.target_type === "message") {
      await supabase.from("messages").delete().eq("id", report.target_id);
    } else {
      const res = await deleteMaterial(report.target_id);
      if (res.error) return res;
    }
  }

  const { error } = await supabase
    .from("reports")
    .update({ status: action === "delete" ? "resolved" : "dismissed" })
    .eq("id", reportId);
  if (error) return { error: error.message };
  revalidatePath("/admin/reports");
  return { ok: true };
}
