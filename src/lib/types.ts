export type Role = "student" | "moderator" | "admin";
export type UserStatus = "pending" | "verified" | "rejected";

export type Profile = {
  id: string;
  username: string;
  username_changed_at: string | null;
  branch: string | null;
  batch: string | null;
  role: Role;
  status: UserStatus;
  blocked: boolean;
  blocked_reason: string | null;
  onboarded: boolean;
  created_at: string;
};

export type Subject = {
  id: string;
  code: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Category = "paper" | "notes" | "book" | "other";

export type Material = {
  id: string;
  subject_id: string;
  category: Category;
  title: string;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
  file_hash: string | null;
  uploader_id: string;
  status: "pending" | "approved" | "fishy" | "rejected";
  ai_note: string | null;
  reviewed_by: string | null;
  created_at: string;
  uploader?: Pick<Profile, "username" | "branch" | "batch" | "role"> | null;
  subject?: Pick<Subject, "code" | "name" | "slug"> | null;
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  author_id: string;
  pinned: boolean;
  image_path: string | null;
  created_at: string;
  author?: Pick<Profile, "username" | "branch" | "batch" | "role"> | null;
};

export type Room = "normal" | "promotion" | "achievement";

export type Message = {
  id: string;
  room: Room;
  user_id: string;
  body: string;
  image_path: string | null;
  created_at: string;
  author?: Pick<Profile, "username" | "branch" | "batch" | "role"> | null;
};

export type Reaction = {
  id: string;
  target_type: "message" | "announcement";
  target_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
};

export type Report = {
  id: string;
  target_type: "message" | "material";
  target_id: string;
  reporter_id: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
};
