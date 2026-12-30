import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteProjectButton } from "@/components/delete-project-button";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Waveform } from "@/components/waveform";
import { formatTime } from "@/lib/time";
import { projectHue } from "@/lib/utils";
import { storageDriver } from "@/server/storage";
import { listProjects } from "@/server/projects";
import { getViewer } from "@/server/viewer";
import { NewProject } from "./new-project";
import { ProjectsSkeleton } from "./projects-skeleton";

export const metadata: Metadata = { title: "Your projects" };

export default function ProjectsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">Your projects</h1>
      <Suspense fallback={<ProjectsSkeleton />}>
        <Projects />
      </Suspense>
    </main>
  );
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

async function Projects() {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in?next=/projects");
  if (!viewer.name) redirect("/welcome?next=/projects");
  const projects = await listProjects(viewer.id);

  return (
    <>
      <NewProject target={{ userId: viewer.id, driver: storageDriver() }} />
      {projects.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          Nothing here yet. Add an audio file to get a link you can share.
        </p>
      ) : (
        <ul className="mt-10 space-y-3">
          {projects.map((project) => (
            <li
              key={project.slug}
              className="project-row flex flex-col gap-x-6 gap-y-4 rounded-2xl bg-card p-5 text-foreground sm:flex-row sm:items-center"
              style={{ "--hue": projectHue(project.slug) } as CSSProperties}
            >
              <Link
                href={`/p/${project.slug}`}
                className="group grid min-w-0 flex-1 items-center gap-x-6 gap-y-3 rounded-lg outline-offset-4 sm:grid-cols-[1fr_1.2fr]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold group-hover:underline">
                    {project.title}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {count(project.versionCount, "version")},{" "}
                    {count(project.commentCount, "comment")}, updated{" "}
                    {project.updatedAt.toLocaleDateString("en", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </span>
                <span className="flex items-center gap-4">
                  <Waveform
                    peaks={project.peaks}
                    className="h-12 min-w-0 text-wave transition-colors group-hover:text-foreground"
                  />
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {formatTime(project.durationMs)}
                  </span>
                </span>
              </Link>
              <div className="flex shrink-0 gap-1">
                <CopyLinkButton slug={project.slug} />
                <DeleteProjectButton slug={project.slug} title={project.title}>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Delete"
                    aria-label={`Delete ${project.title}`}
                  >
                    <Trash2 />
                  </Button>
                </DeleteProjectButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
