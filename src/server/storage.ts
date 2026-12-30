import "server-only";
import { createWriteStream } from "node:fs";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  BlobNotFoundError,
  del,
  head,
  issueSignedToken,
  list,
  presignUrl,
} from "@vercel/blob";
import { MAX_UPLOAD_BYTES } from "@/lib/audio-file";
import type { ByteRange } from "@/lib/range";

/**
 * Audio lives in a private Vercel Blob store. Without one configured, local
 * development falls back to files in ./.data.
 */
export type StorageDriver = "vercel-blob" | "local";

export function storageDriver(): StorageDriver {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    return "vercel-blob";
  }
  if (process.env.VERCEL) {
    throw new Error("Connect a private Vercel Blob store to this project");
  }
  return "local";
}

const LOCAL_ROOT = path.join(process.cwd(), ".data");

function localPath(pathname: string) {
  const resolved = path.resolve(/* turbopackIgnore: true */ LOCAL_ROOT, pathname);
  if (!resolved.startsWith(LOCAL_ROOT + path.sep)) {
    throw new Error("Path is outside the storage folder");
  }
  return resolved;
}

/** Size of a stored file, or null if it was never uploaded. */
export async function storedSize(pathname: string): Promise<number | null> {
  if (storageDriver() === "vercel-blob") {
    try {
      return (await head(pathname)).size;
    } catch (error) {
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }
  }
  const info = await stat(localPath(pathname)).catch(() => null);
  return info?.size ?? null;
}

export async function deleteStored(pathname: string) {
  if (storageDriver() === "vercel-blob") await del(pathname);
  else await rm(localPath(pathname), { force: true });
}

/** Everything a user has uploaded, including uploads that never got used. */
export async function deleteAllStored(userId: string) {
  const folder = `tracks/${userId}/`;
  if (storageDriver() === "local") {
    await rm(localPath(folder), { recursive: true, force: true });
    return;
  }
  const pathnames: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: folder, cursor });
    pathnames.push(...page.blobs.map((blob) => blob.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  for (let i = 0; i < pathnames.length; i += 100) {
    await del(pathnames.slice(i, i + 100));
  }
}

/** A temporary URL the browser can stream a private blob from. */
export async function playbackUrl(pathname: string) {
  const validUntil = Date.now() + 6 * 60 * 60 * 1000;
  const token = await issueSignedToken({
    pathname,
    operations: ["get"],
    validUntil,
  });
  const { presignedUrl } = await presignUrl(token, {
    operation: "get",
    access: "private",
    pathname,
    validUntil,
  });
  return presignedUrl;
}

export async function writeLocal(
  pathname: string,
  body: ReadableStream<Uint8Array>,
) {
  const target = localPath(pathname);
  const partial = `${target}.part`;
  await mkdir(path.dirname(target), { recursive: true });

  let received = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      received += chunk.length;
      done(received > MAX_UPLOAD_BYTES ? new Error("File is too large") : null, chunk);
    },
  });
  try {
    await pipeline(
      Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]),
      limit,
      createWriteStream(partial),
    );
    await rename(partial, target);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
}

/** Streams on demand, so a browser hanging up mid-file (every seek) is fine. */
export async function readLocal(pathname: string, { start, end }: ByteRange) {
  const file = await open(localPath(pathname));
  let position = start;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const length = Math.min(64 * 1024, end - position + 1);
      const { bytesRead, buffer } = await file.read(
        new Uint8Array(length),
        0,
        length,
        position,
      );
      position += bytesRead;
      if (bytesRead > 0) controller.enqueue(buffer.subarray(0, bytesRead));
      if (bytesRead === 0 || position > end) {
        await file.close();
        controller.close();
      }
    },
    cancel: () => file.close(),
  });
}
