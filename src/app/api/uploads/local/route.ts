import { isOwnUploadPath } from "@/lib/audio-file";
import { storageDriver, storedSize, writeLocal } from "@/server/storage";
import { getViewer } from "@/server/viewer";

/** Development stand-in for Vercel Blob. Doesn't exist once Blob is set up. */
export async function PUT(request: Request) {
  if (storageDriver() !== "local") return new Response(null, { status: 404 });

  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });

  const pathname = new URL(request.url).searchParams.get("pathname") ?? "";
  if (!request.body || !isOwnUploadPath(pathname, viewer.id)) {
    return new Response(null, { status: 400 });
  }
  if ((await storedSize(pathname)) !== null) {
    return new Response(null, { status: 409 });
  }

  await writeLocal(pathname, request.body);
  return new Response(null, { status: 201 });
}
