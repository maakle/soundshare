"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { z } from "zod";
import { MAX_UPLOAD_BYTES, isOwnUploadPath, titleFrom } from "@/lib/audio-file";
import { auth } from "./auth";
import { db } from "./db";
import { deleteAllStored, deleteStored, storedSize } from "./storage";
import { getViewer } from "./viewer";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });
const SIGNED_OUT = "You're signed out. Sign in and try again.";

const nameSchema = z.string().trim().min(1).max(60);

export async function saveName(input: string): Promise<Result> {
  if (!(await getViewer())) return fail(SIGNED_OUT);
  const name = nameSchema.safeParse(input);
  if (!name.success) return fail("Enter a name of up to 60 characters.");
  await auth.api.updateUser({
    body: { name: name.data },
    headers: await headers(),
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setAllowDownloads(allowed: boolean): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  await db.user.update({
    where: { id: viewer.id },
    data: { allowDownloads: allowed === true },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAllProjects(): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  // Files first: if this throws, the projects are still there to try again.
  await deleteAllStored(viewer.id);
  await db.project.deleteMany({ where: { ownerId: viewer.id } });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Projects, comments, sessions and linked logins go with the user. */
export async function deleteAccount(): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  await deleteAllStored(viewer.id);
  await db.user.delete({ where: { id: viewer.id } });
  // Only the cookie is left to clear.
  await auth.api.signOut({ headers: await headers() });
  return { ok: true };
}

const uploadSchema = z.object({
  pathname: z.string().max(300),
  fileName: z.string().min(1).max(255),
  durationMs: z.number().int().positive().max(24 * 60 * 60 * 1000),
  peaks: z.array(z.number().int().min(0).max(100)).max(1000),
});

/** What the browser knows about a file it has just finished uploading. */
export type UploadedAudio = z.infer<typeof uploadSchema>;

async function checkUpload(
  input: UploadedAudio,
  userId: string,
): Promise<Result<{ data: UploadedAudio & { sizeBytes: number } }>> {
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success || !isOwnUploadPath(parsed.data.pathname, userId)) {
    return fail("That upload isn't valid. Try uploading the file again.");
  }
  const sizeBytes = await storedSize(parsed.data.pathname);
  if (!sizeBytes || sizeBytes > MAX_UPLOAD_BYTES) {
    return fail("The file didn't arrive. Try uploading it again.");
  }
  return { ok: true, data: { ...parsed.data, sizeBytes } };
}

const titleSchema = z.string().trim().max(200);

/** Start a project from its first upload, named after the file by default. */
export async function createProject(
  title: string,
  input: UploadedAudio,
): Promise<Result<{ slug: string }>> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  const parsedTitle = titleSchema.safeParse(title);
  if (!parsedTitle.success) return fail("Use a name of up to 200 characters.");
  const upload = await checkUpload(input, viewer.id);
  if (!upload.ok) return upload;

  const { slug } = await db.project.create({
    data: {
      slug: nanoid(16),
      title: parsedTitle.data || titleFrom(upload.data.fileName),
      ownerId: viewer.id,
      versions: { create: { ...upload.data, number: 1 } },
    },
    select: { slug: true },
  });
  revalidatePath("/projects");
  return { ok: true, slug };
}

/** Find a project only if the signed-in user owns it. */
async function findOwnProject(slug: string) {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  const project = await db.project.findFirst({
    where: { slug: String(slug), ownerId: viewer.id },
    select: {
      id: true,
      versions: {
        orderBy: { number: "desc" },
        select: { id: true, number: true, pathname: true },
      },
    },
  });
  if (!project) return fail("That project doesn't exist anymore.");
  return { ok: true as const, viewer, project };
}

export async function addVersion(
  slug: string,
  input: UploadedAudio,
): Promise<Result<{ number: number }>> {
  const found = await findOwnProject(slug);
  if (!found.ok) return found;
  const upload = await checkUpload(input, found.viewer.id);
  if (!upload.ok) return upload;

  const number = (found.project.versions[0]?.number ?? 0) + 1;
  // Going through the project also moves it to the top of the list.
  await db.project.update({
    where: { id: found.project.id },
    data: {
      updatedAt: new Date(),
      versions: { create: { ...upload.data, number } },
    },
  });
  revalidatePath("/projects");
  revalidatePath(`/p/${slug}`);
  return { ok: true, number };
}

export async function renameProject(slug: string, title: string): Promise<Result> {
  const found = await findOwnProject(slug);
  if (!found.ok) return found;
  const parsed = titleSchema.min(1).safeParse(title);
  if (!parsed.success) return fail("Use a name of 1 to 200 characters.");

  await db.project.update({
    where: { id: found.project.id },
    data: { title: parsed.data },
  });
  revalidatePath("/projects");
  revalidatePath(`/p/${slug}`);
  return { ok: true };
}

export async function deleteVersion(slug: string, id: string): Promise<Result> {
  const found = await findOwnProject(slug);
  if (!found.ok) return found;
  const { versions } = found.project;
  const version = versions.find((candidate) => candidate.id === id);
  if (!version) return fail("That version doesn't exist anymore.");
  if (versions.length === 1) {
    return fail("This is the only version. Delete the project instead.");
  }

  // File first: if this throws, the version is still listed and can be retried.
  await deleteStored(version.pathname);
  await db.version.delete({ where: { id: version.id } });
  revalidatePath("/projects");
  revalidatePath(`/p/${slug}`);
  return { ok: true };
}

export async function deleteProject(slug: string): Promise<Result> {
  const found = await findOwnProject(slug);
  if (!found.ok) return found;

  await Promise.all(
    found.project.versions.map(({ pathname }) => deleteStored(pathname)),
  );
  await db.project.delete({ where: { id: found.project.id } });
  revalidatePath("/", "layout");
  return { ok: true };
}

const authorOrOwner = (userId: string) => ({
  OR: [{ authorId: userId }, { version: { project: { ownerId: userId } } }],
});
const projectSlug = {
  version: { select: { project: { select: { slug: true } } } },
} as const;

const bodySchema = z.string().trim().min(1).max(2000);

const targetSchema = z.object({
  slug: z.string(),
  versionId: z.string(),
  body: bodySchema,
});

const commentSchema = z.union([
  targetSchema.extend({ timestampMs: z.number().int().min(0) }),
  targetSchema.extend({ parentId: z.string() }),
]);

export async function addComment(
  input: z.input<typeof commentSchema>,
): Promise<Result<{ id: string }>> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  if (!viewer.name) return fail("Add your name before commenting.");

  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Comments need between 1 and 2,000 characters.");
  }
  const { slug, versionId, body } = parsed.data;

  // The slug is what grants access, so it has to match too.
  const version = await db.version.findFirst({
    where: { id: versionId, project: { slug } },
    select: { id: true, durationMs: true },
  });
  if (!version) return fail("That version was deleted.");

  let placement: { parentId: string } | { timestampMs: number };
  if ("parentId" in parsed.data) {
    // Threads are one level deep, and must belong to this version.
    const parent = await db.comment.findFirst({
      where: { id: parsed.data.parentId, versionId: version.id, parentId: null },
      select: { id: true },
    });
    if (!parent) return fail("That comment was deleted.");
    placement = { parentId: parent.id };
  } else {
    placement = {
      timestampMs: Math.min(parsed.data.timestampMs, version.durationMs),
    };
  }

  const comment = await db.comment.create({
    data: { body, versionId: version.id, authorId: viewer.id, ...placement },
    select: { id: true },
  });
  revalidatePath(`/p/${slug}`);
  return { ok: true, id: comment.id };
}

export async function editComment(id: string, input: string): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);
  const body = bodySchema.safeParse(input);
  if (!body.success) return fail("Comments need between 1 and 2,000 characters.");

  const comment = await db.comment.findFirst({
    where: { id: String(id), authorId: viewer.id },
    select: { id: true, ...projectSlug },
  });
  if (!comment) return fail("You can't edit that comment.");

  await db.comment.update({
    where: { id: comment.id },
    data: { body: body.data, editedAt: new Date() },
  });
  revalidatePath(`/p/${comment.version.project.slug}`);
  return { ok: true };
}

/** Mark a thread as done, or reopen it. For its author and the project owner. */
export async function setResolved(id: string, resolved: boolean): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);

  const comment = await db.comment.findFirst({
    where: { id: String(id), parentId: null, ...authorOrOwner(viewer.id) },
    select: { id: true, ...projectSlug },
  });
  if (!comment) return fail("You can't change that comment.");

  await db.comment.update({
    where: { id: comment.id },
    data: { resolvedAt: resolved === true ? new Date() : null },
  });
  revalidatePath(`/p/${comment.version.project.slug}`);
  return { ok: true };
}

/** Authors can delete their own comments; project owners can delete any. */
export async function deleteComment(id: string): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGNED_OUT);

  const comment = await db.comment.findFirst({
    where: { id: String(id), ...authorOrOwner(viewer.id) },
    select: { id: true, ...projectSlug },
  });
  if (!comment) return fail("You can't delete that comment.");

  await db.comment.delete({ where: { id: comment.id } });
  revalidatePath(`/p/${comment.version.project.slug}`);
  return { ok: true };
}
