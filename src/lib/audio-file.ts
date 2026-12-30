export const MAX_UPLOAD_BYTES = 300 * 1024 * 1024;

const CONTENT_TYPES = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
  m4a: "audio/mp4",
} as const;

export type AudioExtension = keyof typeof CONTENT_TYPES;

export const ACCEPT = Object.keys(CONTENT_TYPES)
  .map((extension) => `.${extension}`)
  .join(",");

/** Browsers disagree on audio MIME types, so go by the extension instead. */
export function audioExtension(fileName: string): AudioExtension | null {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return Object.hasOwn(CONTENT_TYPES, extension)
    ? (extension as AudioExtension)
    : null;
}

export function contentTypeFor(fileName: string) {
  const extension = audioExtension(fileName);
  return extension && CONTENT_TYPES[extension];
}

export function titleFrom(fileName: string) {
  return fileName.replace(/\.[^.]+$/, "").trim().slice(0, 200) || "Untitled";
}

/** Uploads live under their owner's id, which is what authorizes writing them. */
export function isOwnUploadPath(pathname: string, userId: string) {
  const [root, owner, file, ...rest] = pathname.split("/");
  return (
    root === "tracks" &&
    owner === userId &&
    rest.length === 0 &&
    /^[A-Za-z0-9_-]{16,64}\.(mp3|wav|aac|m4a)$/.test(file ?? "")
  );
}
