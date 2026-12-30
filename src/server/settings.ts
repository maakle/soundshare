import "server-only";
import { db } from "./db";

export async function getSettings(userId: string) {
  const [{ allowDownloads, _count }, storage] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { allowDownloads: true, _count: { select: { projects: true } } },
    }),
    getStorageUsed(userId),
  ]);
  return { allowDownloads, projectCount: _count.projects, storage };
}

/** What someone's files take up right now, across all versions of their projects. */
export async function getStorageUsed(ownerId: string) {
  const { _sum, _count } = await db.version.aggregate({
    where: { project: { ownerId } },
    _sum: { sizeBytes: true },
    _count: true,
  });
  return { bytes: _sum.sizeBytes ?? 0, files: _count };
}
