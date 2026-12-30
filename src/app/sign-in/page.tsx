import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth-card";
import { SiteHeader } from "@/components/site-header";
import { safeNext } from "@/lib/safe-next";
import { googleEnabled } from "@/server/auth";
import { getViewer } from "@/server/viewer";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <SiteHeader />
      <AuthCard title="Sign in or sign up">
        <Suspense>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </AuthCard>
    </>
  );
}

async function SignIn({
  searchParams,
}: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNext(rawNext);
  if (await getViewer()) redirect(next);

  return (
    <SignInForm
      next={next}
      googleEnabled={googleEnabled}
      initialError={
        error
          ? "That sign-in didn't work. The link may have expired or been used already."
          : undefined
      }
    />
  );
}
