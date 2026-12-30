import { db } from "@/server/db";
import { serveLocal } from "@/server/local-audio";
import { playbackUrl, storageDriver } from "@/server/storage";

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
  if (storageDriver() === "local") return serveLocal(request, version.pathname);

  return new Response(null, {
    status: 307,
    headers: {
      Location: await playbackUrl(version.pathname),
      "Cache-Control": "private, no-store",
    },
  });
}
