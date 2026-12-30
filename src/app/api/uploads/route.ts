import { issueSignedToken } from "@vercel/blob";
import {
  handleUploadPresigned,
  type HandleUploadPresignedBody,
} from "@vercel/blob/client";
import {
  MAX_UPLOAD_BYTES,
  contentTypeFor,
  isOwnUploadPath,
} from "@/lib/audio-file";
import { storageDriver } from "@/server/storage";
import { getViewer } from "@/server/viewer";

/**
 * Hands the browser a short-lived URL to upload straight to Vercel Blob, since
 * audio files are far bigger than a serverless request body may be.
 */
export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return Response.json({ error: "Signed out" }, { status: 401 });
  if (storageDriver() !== "vercel-blob") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const result = await handleUploadPresigned({
      request,
      body: (await request.json()) as HandleUploadPresignedBody,
      getSignedToken: async (pathname) => {
        const contentType = contentTypeFor(pathname);
        if (!contentType || !isOwnUploadPath(pathname, viewer.id)) {
          throw new Error("Upload not allowed");
        }
        const constraints = {
          allowedContentTypes: [contentType],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
        };
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          ...constraints,
        });
        return { token, urlOptions: { ...constraints, allowOverwrite: false } };
      },
    });
    return Response.json(result);
  } catch (error) {
    console.error("Could not authorize upload", error);
    return Response.json({ error: "Upload not allowed" }, { status: 400 });
  }
}
