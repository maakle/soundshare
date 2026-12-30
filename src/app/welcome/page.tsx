import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth-card";
import { SiteHeader } from "@/components/site-header";
import { safeNext } from "@/lib/safe-next";
import { getViewer } from "@/server/viewer";
import { NameForm } from "./name-form";

export const metadata: Metadata = { title: "Your name" };

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <>
      <SiteHeader />
      <Suspense>
        <Welcome searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Welcome({
  searchParams,
}: Pick<PageProps<"/welcome">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  const viewer = await getViewer();
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  if (viewer.name) redirect(next);

  return (
    <AuthCard title="What should we call you?">
      <NameForm next={next} />
    </AuthCard>
  );
}
