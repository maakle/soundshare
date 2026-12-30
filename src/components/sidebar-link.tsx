"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SidebarLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  return (
    <Link
      href={href}
      title={label}
      aria-current={usePathname() === href ? "page" : undefined}
      className="flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-2 text-sm font-medium transition-colors hover:bg-card aria-[current=page]:bg-accent"
    >
      <span aria-hidden className="grid size-6 shrink-0 place-items-center [&>svg]:size-4.5">
        {icon}
      </span>
      <span className="truncate collapsed:sr-only">{label}</span>
    </Link>
  );
}
