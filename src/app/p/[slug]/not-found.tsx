import { SiteHeader } from "@/components/site-header";

export default function ProjectNotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-24 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">
        This project isn’t here
      </h1>
      <p className="mt-3 text-muted-foreground">
        It may have been deleted, or the link got cut off. Ask whoever sent it
        for a fresh one.
      </p>
      </main>
    </>
  );
}
