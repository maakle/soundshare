import { Suspense } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/server/viewer";

export function SiteHeader() {
  return (
    <header>
      <div className="mx-auto flex h-16 w-full max-w-[88rem] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <LogoMark className="h-6 w-auto" />
          soundshare
        </Link>
        <nav className="flex items-center gap-1">
          <Suspense>
            <ViewerNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

async function ViewerNav() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <Button asChild variant="ghost">
        <Link href="/sign-in">Sign in</Link>
      </Button>
    );
  }
  return (
    <>
      <Button asChild variant="ghost">
        <Link href="/projects">Your projects</Link>
      </Button>
      <Button asChild variant="ghost">
        <Link href="/settings">Settings</Link>
      </Button>
    </>
  );
}
