import "server-only";
import { contentTypeFor } from "@/lib/audio-file";
import { parseRange } from "@/lib/range";
import { readLocal, storedSize } from "./storage";

/** Serve a file from ./.data the way the blob store would. */
export async function serveLocal(request: Request, pathname: string) {
  const size = await storedSize(pathname);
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
    "Content-Type": contentTypeFor(pathname) ?? "application/octet-stream",
    "Content-Length": String(range ? range.end - range.start + 1 : size),
  });
  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
  }
  const body = await readLocal(pathname, range ?? { start: 0, end: size - 1 });
  return new Response(body, { status: range ? 206 : 200, headers });
}
