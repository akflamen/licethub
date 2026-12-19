import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { getSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";

type CheckResult = { status: "approved" | "fishy" | "rejected"; note: string };

const NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";

// Ask the NVIDIA Hosted NIM model to judge the first pages of the PDF.
async function aiCheckText(
  text: string,
  title: string,
  subject: string,
): Promise<{ verdict: string; reason: string } | null> {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) return null;
  const model = process.env.NVIDIA_MODEL || DEFAULT_MODEL;
  try {
    const res = await fetch(NVIDIA_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        top_p: 0.9,
        max_tokens: 200,
        chat_template_kwargs: { enable_thinking: false },
        messages: [
          {
            role: "system",
            content:
              "You check study material uploaded by college students. You answer only with JSON.",
          },
          {
            role: "user",
            content:
              `Title given by the uploader: "${title}"\n` +
              `Subject: ${subject}\n` +
              `Text from the first pages of the PDF:\n"""\n${text}\n"""\n\n` +
              `Answer only with JSON like {"verdict":"ok","reason":"one short sentence"} or {"verdict":"suspicious","reason":"one short sentence"}.\n` +
              `"ok" means it looks like real study material for a college subject: question paper, notes, lab manual, syllabus or textbook pages.\n` +
              `"suspicious" means spam, blank, unrelated, misleading title, or you cannot tell what it is.`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const content: string | undefined = data?.choices?.[0]?.message?.content;
    if (!content) return null;
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const verdict = parsed.verdict === "ok" ? "ok" : "suspicious";
    return { verdict, reason: String(parsed.reason ?? "").slice(0, 200) };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: { id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const id = body.id;
  if (!id) return NextResponse.json({ error: "Missing material id." }, { status: 400 });

  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { data: material } = await supabase
    .from("materials")
    .select("*, subject:subjects(code, name)")
    .eq("id", id)
    .maybeSingle();
  if (!material || material.uploader_id !== user.id) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
  if (material.status !== "pending") {
    return NextResponse.json({ status: material.status, note: material.ai_note });
  }

  const admin = getAdminSupabase();

  async function finish(result: CheckResult) {
    await admin
      .from("materials")
      .update({ status: result.status, ai_note: result.note })
      .eq("id", id);
    return NextResponse.json(result);
  }

  const title = String(material.title ?? "").trim();
  const fileName = String(material.file_name ?? "");
  const size = Number(material.file_size ?? 0);
  const subjectRow = material.subject as { code?: string; name?: string } | { code?: string; name?: string }[] | null;
  const subj = Array.isArray(subjectRow) ? subjectRow[0] : subjectRow;
  const subjectLabel = subj ? `${subj.code} ${subj.name}` : "Unknown subject";

  // Rule checks
  if (title.length < 3) return finish({ status: "fishy", note: "Title is too short to tell what the file is." });
  if (!/\.pdf$/i.test(fileName)) return finish({ status: "rejected", note: "Only PDF files are allowed." });
  if (size <= 0) return finish({ status: "rejected", note: "File is empty." });
  if (size > 20 * 1024 * 1024) return finish({ status: "rejected", note: "File is larger than 20 MB." });

  if (material.file_hash) {
    const { data: dup } = await admin
      .from("materials")
      .select("id")
      .eq("file_hash", material.file_hash)
      .neq("id", id)
      .in("status", ["approved", "fishy", "pending"])
      .limit(1);
    if (dup && dup.length > 0) {
      return finish({ status: "fishy", note: "This looks like a duplicate of a file already on licethub." });
    }
  }

  // Read the file and check it is a real PDF
  const { data: blob, error: dlErr } = await admin.storage.from("materials").download(material.file_path);
  if (dlErr || !blob) return finish({ status: "fishy", note: "Could not open the uploaded file. Check it by hand." });

  const buffer = Buffer.from(await blob.arrayBuffer());
  const head = buffer.subarray(0, 5).toString("latin1");
  if (!head.startsWith("%PDF-")) {
    return finish({ status: "rejected", note: "The file is not a real PDF." });
  }

  // Extract text from the PDF. A scanned PDF has no text.
  let excerpt = "";
  try {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    excerpt = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 6000);
  } catch {
    excerpt = "";
  }

  if (excerpt.length < 60) {
    return finish({
      status: "fishy",
      note: "No readable text in the PDF (scanned or image file). Check it by hand.",
    });
  }

  // AI check with NVIDIA NIM when a key is set
  if (process.env.NVIDIA_API_KEY) {
    const ai = await aiCheckText(excerpt, title, subjectLabel);
    if (ai) {
      if (ai.verdict === "ok") {
        return finish({ status: "approved", note: `Auto-approved. AI: ${ai.reason || "looks like study material"}` });
      }
      return finish({ status: "fishy", note: `AI: ${ai.reason || "looks suspicious"}` });
    }
  }

  return finish({
    status: "approved",
    note: "Auto-approved by rule check: valid PDF with readable text, within limits, no duplicate.",
  });
}
