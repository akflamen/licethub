"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/users", label: "Pending users" },
  { href: "/admin/materials", label: "Pending materials" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/subjects", label: "Subjects" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/storage", label: "Storage" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <div className="flex gap-1 overflow-x-auto border-b pb-0">
      {TABS.map((t) => {
        const active = pathname === t.href || pathname.startsWith(t.href + "/");
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`whitespace-nowrap border-b-2 px-3.5 py-2 text-sm font-medium transition ${
              active ? "border-accent text-accent" : "border-transparent text-muted hover:text-text"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
