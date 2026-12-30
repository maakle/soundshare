import { attachment } from "@/lib/attachment";
import { db } from "@/server/db";
import { serveLocal } from "@/server/local-audio";
import { playbackUrl, storageDriver } from "@/server/storage";
import { getViewer } from "@/server/viewer";

/** Large files on slow connections take a while. */
export const maxDuration = 300;

const KEPT_HEADERS = ["accept-ranges", "content-length", "content-range", "content-type"];

/** The original file, for its owner and, if they allow it, for listeners. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params;
  const version = await db.version.findFirst({
    where: { id, project: { slug } },
    select: {
      pathname: true,
      fileName: true,
      project: {
        select: { ownerId: true, owner: { select: { allowDownloads: true } } },
      },
    },
  });
  if (!version) return new Response(null, { status: 404 });
  const { ownerId, owner } = version.project;
  if (!owner.allowDownloads && (await getViewer())?.id !== ownerId) {
    return new Response("Downloads are turned off for this project.", { status: 403 });
  }

  const file =
    storageDriver() === "local"
      ? await serveLocal(request, version.pathname)
      : await fetchBlob(request, version.pathname);
  if (file.ok) {
    file.headers.set("Content-Disposition", attachment(version.fileName));
    file.headers.set("Cache-Control", "private, no-store");
  }
  return file;
}

/** Passed through rather than redirected to, so it keeps its original name. */
async function fetchBlob(request: Request, pathname: string) {
  const range = request.headers.get("range");
  const blob = await fetch(await playbackUrl(pathname), {
    headers: range ? { range } : {},
    signal: request.signal,
    cache: "no-store",
  });
  const headers = new Headers();
  for (const name of KEPT_HEADERS) {
    const value = blob.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(blob.body, { status: blob.status, headers });
}
