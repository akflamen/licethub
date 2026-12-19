"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, BranchTag, RoleTag } from "@/components/Tags";
import Logo from "@/components/Logo";

type ProfileLite = {
  username: string;
  branch: string | null;
  batch: string | null;
  role: string;
};

const NAV = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/materials", label: "Materials", icon: "folder" },
  { href: "/announcements", label: "Announcements", icon: "megaphone" },
  { href: "/chat", label: "Chat", icon: "chat" },
] as const;

function Icon({ name }: { name: string }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
        </svg>
      );
    case "folder":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      );
    case "megaphone":
      return (
        <svg {...common}>
          <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
          <path d="M15 9a4 4 0 0 1 0 6" />
          <path d="M18 6a8 8 0 0 1 0 12" />
        </svg>
      );
    case "chat":
      return (
        <svg {...common}>
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z" />
        </svg>
      );
    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z" />
        </svg>
      );
    default:
      return null;
  }
}

export default function AppShell({
  profile,
  children,
}: {
  profile: ProfileLite;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const isAdmin = profile.role === "admin";

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:border-r md:bg-panel2">
        <Link href="/home" className="flex items-center gap-2 px-5 py-5 text-lg font-bold tracking-tight">
          <Logo size={30} />
          <span className="tracking-tight">
            licet<span className="text-accent">hub</span>
          </span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive(item.href) ? "bg-accent/12 text-accent" : "text-muted hover:bg-hover hover:text-text"
              }`}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive("/admin") ? "bg-accent/12 text-accent" : "text-muted hover:bg-hover hover:text-text"
              }`}
            >
              <Icon name="shield" />
              Admin panel
            </Link>
          )}
        </nav>
        <Link
          href="/profile"
          className={`m-3 flex items-center gap-3 rounded-lg border bg-panel p-3 transition hover:bg-hover ${
            isActive("/profile") ? "ring-1 ring-accent" : ""
          }`}
        >
          <Avatar name={profile.username} size={10} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{profile.username}</span>
            <span className="mt-0.5 flex items-center gap-1.5">
              <RoleTag role={profile.role} />
              <BranchTag branch={profile.branch} batch={profile.batch} />
            </span>
          </span>
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="flex items-center justify-between border-b bg-panel2 px-4 py-3 md:hidden">
          <Link href="/home" className="flex items-center gap-2 text-base font-bold tracking-tight">
            <Logo size={26} />
            <span className="tracking-tight">
              licet<span className="text-accent">hub</span>
            </span>
          </Link>
          <Link href="/profile" aria-label="Profile">
            <Avatar name={profile.username} size={8} />
          </Link>
        </header>

        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>

        {/* Mobile bottom bar */}
        <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-panel2 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
                isActive(item.href) ? "text-accent" : "text-muted"
              }`}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
                isActive("/admin") ? "text-accent" : "text-muted"
              }`}
            >
              <Icon name="shield" />
              Admin
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
