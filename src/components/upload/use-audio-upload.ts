"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import { analyzeAudio } from "@/lib/analyze-audio";
import { MAX_UPLOAD_BYTES, audioExtension } from "@/lib/audio-file";
import type { UploadedAudio } from "@/server/actions";
import type { StorageDriver } from "@/server/storage";
import { uploadFile } from "./upload-file";

export type UploadState =
  | { step: "idle"; error?: string }
  | { step: "reading" | "saving"; fileName: string }
  | { step: "uploading"; fileName: string; percent: number };

export type UploadTarget = { userId: string; driver: StorageDriver };

/**
 * Check, analyze and store an audio file, then hand it to `save`. Resolves to
 * the saved result, or null with the reason in `state.error`.
 */
export function useAudioUpload<T extends object>(
  { userId, driver }: UploadTarget,
  save: (
    audio: UploadedAudio,
  ) => Promise<({ ok: true } & T) | { ok: false; error: string }>,
) {
  const [state, setState] = useState<UploadState>({ step: "idle" });

  async function upload(file: File) {
    const fail = (error: string) => {
      setState({ step: "idle", error });
      return null;
    };
    const fileName = file.name.slice(-255);

    const extension = audioExtension(fileName);
    if (!extension) return fail("Choose an MP3, WAV, AAC or M4A file.");
    if (file.size > MAX_UPLOAD_BYTES) {
      return fail("That file is over 300 MB. Try a smaller bounce or an MP3.");
    }

    setState({ step: "reading", fileName });
    let audio: Awaited<ReturnType<typeof analyzeAudio>>;
    try {
      audio = await analyzeAudio(file);
    } catch {
      return fail(
        "Your browser couldn't read that file. Check that it plays, or export it as MP3 or WAV.",
      );
    }

    try {
      setState({ step: "uploading", fileName, percent: 0 });
      const pathname = `tracks/${userId}/${nanoid(24)}.${extension}`;
      await uploadFile(driver, pathname, file, (percent) =>
        setState({ step: "uploading", fileName, percent }),
      );

      setState({ step: "saving", fileName });
      const result = await save({ pathname, fileName, ...audio });
      if (!result.ok) return fail(result.error);
      setState({ step: "idle" });
      return result;
    } catch {
      return fail("The upload was interrupted. Check your connection and try again.");
    }
  }

  return { state, upload };
}
