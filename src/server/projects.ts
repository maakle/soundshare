import "server-only";
import { resample } from "@/lib/waveform";
import { db } from "./db";

export async function listProjects(ownerId: string) {
  const projects = await db.project.findMany({
    where: { ownerId },
    orderBy: { updatedAt: "desc" },
    select: {
      slug: true,
      title: true,
      updatedAt: true,
      versions: {
        orderBy: { number: "desc" },
        select: {
          number: true,
          durationMs: true,
          peaks: true,
          _count: { select: { comments: true } },
        },
      },
    },
  });
  return projects.map(({ versions, ...project }) => ({
    ...project,
    latest: versions[0].number,
    durationMs: versions[0].durationMs,
    peaks: resample(versions[0].peaks, 200),
    versionCount: versions.length,
    commentCount: versions.reduce((sum, { _count }) => sum + _count.comments, 0),
  }));
}

/** Just enough to link to each project, in the same order as the list. */
export function listProjectTitles(ownerId: string) {
  return db.project.findMany({
    where: { ownerId },
    orderBy: { updatedAt: "desc" },
    select: { slug: true, title: true },
  });
}

const commentFields = {
  id: true,
  body: true,
  createdAt: true,
  editedAt: true,
  authorId: true,
  author: { select: { name: true, image: true } },
} as const;

/** Everything the share page shows. Anyone holding the slug may see it. */
export function findProject(slug: string) {
  return db.project.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      ownerId: true,
      owner: { select: { name: true, allowDownloads: true } },
      versions: {
        orderBy: { number: "desc" },
        select: {
          id: true,
          number: true,
          fileName: true,
          durationMs: true,
          peaks: true,
          comments: {
            where: { parentId: null },
            orderBy: [{ timestampMs: "asc" }, { createdAt: "asc" }],
            select: {
              ...commentFields,
              timestampMs: true,
              resolvedAt: true,
              replies: { orderBy: { createdAt: "asc" }, select: commentFields },
            },
          },
        },
      },
    },
  });
}
