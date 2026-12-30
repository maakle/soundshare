import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { LayoutGrid, Settings } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { SidebarLink } from "@/components/sidebar-link";
import { SidebarToggle } from "@/components/sidebar-toggle";
import { projectHue } from "@/lib/utils";
import { listProjectTitles } from "@/server/projects";
import { getViewer } from "@/server/viewer";

/** Projects and settings, for whoever is signed in. */
export async function Sidebar() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const projects = await listProjectTitles(viewer.id);

  return (
    <Frame state="ready">
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-1">
        <SidebarLink href="/projects" label="Your projects" icon={<LayoutGrid />} />
        <ul className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1 py-1 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]">
          {projects.map(({ slug, title }) => (
            <li key={slug}>
              <SidebarLink
                href={`/p/${slug}`}
                label={title}
                icon={
                  <span
                    className="project-accent grid size-6 place-items-center rounded-lg bg-wave text-xs font-bold text-primary-foreground uppercase"
                    style={{ "--hue": projectHue(slug) } as CSSProperties}
                  >
                    {[...title][0]}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
        <SidebarLink href="/settings" label="Settings" icon={<Settings />} />
      </nav>
      <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3 pl-3 collapsed:hidden">
        <span className="truncate text-sm text-muted-foreground">
          {viewer.name || viewer.email}
        </span>
        <SignOutButton />
      </div>
    </Frame>
  );
}

export function SidebarSkeleton() {
  return (
    <Frame state="loading">
      <div aria-hidden className="space-y-6 px-3 pt-3 collapsed:hidden motion-safe:animate-pulse">
        {["w-28", "w-36", "w-24", "w-32"].map((width) => (
          <div key={width} className={`h-4 rounded-full bg-muted ${width}`} />
        ))}
      </div>
    </Frame>
  );
}

function Frame({ state, children }: { state: "ready" | "loading"; children: ReactNode }) {
  return (
    <aside
      data-sidebar={state}
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-x-clip border-r px-3 pb-3 whitespace-nowrap transition-[width] duration-200 collapsed:w-16 lg:flex"
    >
      <div className="flex h-16 shrink-0 items-center justify-between collapsed:h-auto collapsed:flex-col collapsed:gap-2 collapsed:pt-5 collapsed:pb-2">
        <Link
          href="/projects"
          aria-label="soundshare"
          className="flex items-center gap-2.5 pl-3 text-xl font-bold tracking-tight collapsed:pl-0"
        >
          <LogoMark className="h-6 w-auto" />
          <span className="collapsed:hidden">soundshare</span>
        </Link>
        <SidebarToggle />
      </div>
      {children}
    </aside>
  );
}
