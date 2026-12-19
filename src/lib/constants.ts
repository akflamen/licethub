import type { Category, Room } from "./types";

export const BRANCHES = [
  { value: "CSE", label: "Computer Science and Engineering" },
  { value: "AIDS", label: "AI and Data Science" },
  { value: "MECH", label: "Mechanical Engineering" },
  { value: "ECE", label: "Electronics and Communication Engineering" },
  { value: "EEE", label: "Electrical and Electronics Engineering" },
] as const;

export const BATCHES = ["2026-30", "2025-29", "2024-28", "2023-27"] as const;

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "paper", label: "Papers" },
  { value: "notes", label: "Notes" },
  { value: "book", label: "Books" },
  { value: "other", label: "Other" },
];

export const ROOMS: { value: Room; label: string; hint: string }[] = [
  { value: "normal", label: "Normal", hint: "General talk" },
  { value: "promotion", label: "Promotion", hint: "Clubs, events, offers" },
  { value: "achievement", label: "Achievement", hint: "Wins, ranks, results" },
];

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
export const STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB free tier

export const ADMIN_EMAIL = "akflamen@gmail.com";

export function batchShort(batch: string | null | undefined) {
  if (!batch) return "";
  const end = batch.split("-")[1];
  return end ?? "";
}

export function branchTag(branch: string | null | undefined, batch: string | null | undefined) {
  if (!branch) return "";
  return `${branch}${batchShort(batch)}`;
}

export function roleLabel(role: string) {
  if (role === "admin") return "Admin";
  if (role === "moderator") return "Moderator";
  return "";
}
