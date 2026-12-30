import "server-only";
import { db } from "./db";

export async function getSettings(userId: string) {
  const { allowDownloads, _count } = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { allowDownloads: true, _count: { select: { projects: true } } },
  });
  return { allowDownloads, projectCount: _count.projects };
}
