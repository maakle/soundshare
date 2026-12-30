import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { formatBytes } from "@/lib/file-size";
import { getSettings } from "@/server/settings";
import { getViewer } from "@/server/viewer";
import { DeleteAccountButton, DeleteProjectsButton } from "./delete-buttons";
import { DownloadsSwitch } from "./downloads-switch";
import { NameField } from "./name-field";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">Settings</h1>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in?next=/settings");
  if (!viewer.name) redirect("/welcome?next=/settings");
  const { allowDownloads, projectCount, storage } = await getSettings(viewer.id);

  return (
    <div className="mt-8 space-y-4">
      <Section title="Account">
        <NameField name={viewer.name} />
        <Row title="Email" description={viewer.email}>
          <SignOutButton />
        </Row>
      </Section>
      <Section title="Sharing">
        <DownloadsSwitch allowed={allowDownloads} />
      </Section>
      <Section title="Storage">
        <Row
          title={storage.files === 1 ? "1 audio file" : `${storage.files} audio files`}
          description="Every version in your projects counts. Deleting one frees up its space."
        >
          <p className="text-2xl font-bold tracking-tight tabular-nums">
            {formatBytes(storage.bytes)}
          </p>
        </Row>
      </Section>
      <Section title="Delete">
        <Row
          title="All projects"
          description="Removes every audio file, version and comment in your projects. Your account stays."
        >
          <DeleteProjectsButton count={projectCount} />
        </Row>
        <Row
          title="Account"
          description="Removes your account, all your projects and files, and every comment you wrote."
        >
          <DeleteAccountButton />
        </Row>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-card px-5 sm:px-6">
      <h2 className="pt-5 text-lg font-semibold">{title}</h2>
      <div className="divide-y">{children}</div>
    </section>
  );
}

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0 flex-1 basis-64">
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm break-words text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div role="status" className="mt-8">
      <span className="sr-only">Loading your settings</span>
      <div aria-hidden className="space-y-4 motion-safe:animate-pulse">
        {["h-52", "h-32", "h-32", "h-52"].map((height, index) => (
          <div key={index} className={`rounded-2xl bg-card ${height}`} />
        ))}
      </div>
    </div>
  );
}
