import { Suspense, type CSSProperties, type ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { personColor, type MessageView } from "@/components/stage/types";
import { cn, projectHue } from "@/lib/utils";
import { findProject } from "@/server/projects";
import { storageDriver } from "@/server/storage";
import { getViewer } from "@/server/viewer";
import { ProjectRoom } from "./project-room";

export const metadata: Metadata = {
  title: "Listen",
  // Share links are private: keep them out of search results and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ProjectPage({ params }: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<Shell>{null}</Shell>}>
      <Project params={params} />
    </Suspense>
  );
}

function Shell({ hue, children }: { hue?: number; children: ReactNode }) {
  return (
    <div
      data-share-page
      className={cn(
        "flex flex-1 flex-col bg-background text-foreground",
        hue !== undefined && "project-accent",
      )}
      style={hue === undefined ? undefined : ({ "--hue": hue } as CSSProperties)}
    >
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}

async function Project({ params }: Pick<PageProps<"/p/[slug]">, "params">) {
  const { slug } = await params;
  const [viewer, project] = await Promise.all([getViewer(), findProject(slug)]);
  if (!project) notFound();
  const isOwner = viewer?.id === project.ownerId;

  // Colours go out in order of appearance across all versions, so people stay
  // distinct and keep their colour from one version to the next.
  const people = [
    ...new Set([
      project.ownerId,
      ...project.versions
        .flatMap((version) => version.comments)
        .flatMap((comment) => [comment, ...comment.replies])
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((message) => message.authorId),
    ]),
  ];

  const toView = (message: {
    id: string;
    body: string;
    createdAt: Date;
    editedAt: Date | null;
    authorId: string;
    author: { name: string; image: string | null };
  }): MessageView => ({
    id: message.id,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
    author: {
      ...message.author,
      color: personColor(people.indexOf(message.authorId)),
      isViewer: viewer?.id === message.authorId,
    },
    edited: message.editedAt !== null,
    canEdit: viewer?.id === message.authorId,
    canDelete: isOwner || viewer?.id === message.authorId,
  });

  return (
    <Shell hue={projectHue(project.slug)}>
      <ProjectRoom
        viewer={viewer ? (viewer.name ? "ready" : "unnamed") : "signed-out"}
        uploadTarget={
          isOwner ? { userId: project.ownerId, driver: storageDriver() } : null
        }
        canDownload={isOwner || project.owner.allowDownloads}
        project={{
          slug: project.slug,
          title: project.title,
          artist: project.owner.name,
        }}
        versions={project.versions.map(({ comments, ...version }) => ({
          ...version,
          threads: comments.map((comment) => ({
            ...toView(comment),
            timestampMs: comment.timestampMs ?? 0,
            resolved: comment.resolvedAt !== null,
            canResolve: isOwner || viewer?.id === comment.authorId,
            replies: comment.replies.map(toView),
          })),
        }))}
      />
    </Shell>
  );
}
