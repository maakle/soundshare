import { contentTypeFor } from "@/lib/audio-file";
import { parseRange } from "@/lib/range";
import { db } from "@/server/db";
import {
  playbackUrl,
  readLocal,
  storageDriver,
  storedSize,
} from "@/server/storage";

/** Audio for anyone holding the share link, without exposing the blob itself. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params;
  const version = await db.version.findFirst({
    where: { id, project: { slug } },
    select: { pathname: true },
  });
  if (!version) return new Response(null, { status: 404 });

  if (storageDriver() === "vercel-blob") {
    return new Response(null, {
      status: 307,
      headers: {
        Location: await playbackUrl(version.pathname),
        "Cache-Control": "private, no-store",
      },
    });
  }

  const size = await storedSize(version.pathname);
  if (size === null) return new Response(null, { status: 404 });

  // Seeking (and Safari playback at all) depends on range requests.
  const range = parseRange(request.headers.get("range"), size);
  if (range === "unsatisfiable") {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Content-Type": contentTypeFor(version.pathname) ?? "application/octet-stream",
    "Content-Length": String(range ? range.end - range.start + 1 : size),
  });
  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
  }
  const body = await readLocal(version.pathname, range ?? { start: 0, end: size - 1 });
  return new Response(body, {
    status: range ? 206 : 200,
    headers,
  });
}
