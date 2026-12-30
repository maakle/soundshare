import { Suspense } from "react";
import { DockedPlayer } from "@/components/player/player-bar";
import { Sidebar, SidebarSkeleton } from "@/components/sidebar";
import { SiteHeader } from "@/components/site-header";

/**
 * Everything around a project. Signed-in people get a sidebar on wide screens;
 * guests, and everyone on a phone, get the header. globals.css picks between
 * the two, so nothing jumps once we know who is looking.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="app-frame flex flex-1">
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="app-header">
          <SiteHeader />
        </div>
        {children}
        <DockedPlayer />
      </div>
    </div>
  );
}
