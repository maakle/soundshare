import { uploadPresigned } from "@vercel/blob/client";
import { contentTypeFor } from "@/lib/audio-file";
import type { StorageDriver } from "@/server/storage";

const MULTIPART_FROM = 50 * 1024 * 1024;

/** Send a file to wherever this deployment keeps its audio. */
export async function uploadFile(
  driver: StorageDriver,
  pathname: string,
  file: File,
  onProgress: (percent: number) => void,
) {
  if (driver === "vercel-blob") {
    await uploadPresigned(pathname, file, {
      access: "private",
      handleUploadUrl: "/api/uploads",
      contentType: contentTypeFor(pathname) ?? undefined,
      multipart: file.size > MULTIPART_FROM,
      onUploadProgress: ({ percentage }) => onProgress(percentage),
    });
    return;
  }

  const query = new URLSearchParams({ pathname });
  const response = await fetch(`/api/uploads/local?${query}`, {
    method: "PUT",
    body: file,
  });
  if (!response.ok) throw new Error(`Upload failed with ${response.status}`);
  onProgress(100);
}
