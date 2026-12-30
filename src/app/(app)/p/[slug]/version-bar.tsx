"use client";

import { Plus, Trash2 } from "lucide-react";
import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import { FileButton } from "@/components/upload/file-button";
import { UploadProgress } from "@/components/upload/upload-progress";
import { useAudioUpload, type UploadTarget } from "@/components/upload/use-audio-upload";
import { cn } from "@/lib/utils";
import { addVersion, deleteVersion } from "@/server/actions";
import type { VersionView } from "./project-room";

/** Switch between versions, newest first. Owners can also add and delete them. */
export function VersionBar({
  slug,
  versions,
  current,
  uploadTarget,
  onSelect,
}: {
  slug: string;
  versions: VersionView[];
  current: VersionView;
  uploadTarget: UploadTarget | null;
  onSelect: (number: number) => void;
}) {
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Versions" className="flex flex-wrap gap-2">
          {versions.map((version) => {
            const selected = version.id === current.id;
            const comments = version.threads.filter(({ resolved }) => !resolved).length;
            return (
              <button
                key={version.id}
                type="button"
                aria-pressed={selected}
                aria-label={`Version ${version.number}, ${comments} ${comments === 1 ? "open comment" : "open comments"}`}
                title={version.fileName}
                onClick={() => onSelect(version.number)}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold transition-colors hover:bg-accent",
                  selected && "bg-primary text-primary-foreground hover:bg-primary",
                )}
              >
                v{version.number}
                {comments > 0 && (
                  <span className="font-normal opacity-75">{comments}</span>
                )}
              </button>
            );
          })}
        </div>
        {uploadTarget && (
          <AddVersion slug={slug} target={uploadTarget} onAdded={onSelect} />
        )}
      </div>
      <div className="mt-2 flex h-9 items-center gap-1 text-sm text-muted-foreground">
        <p className="truncate">{current.fileName}</p>
        {uploadTarget && versions.length > 1 && (
          <DeleteDialog
            title={`Delete version ${current.number}?`}
            description="Its audio and comments are removed. Other versions stay as they are. This can’t be undone."
            confirmLabel="Delete version"
            onConfirm={() => deleteVersion(slug, current.id)}
          >
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete version ${current.number}`}
            >
              <Trash2 />
            </Button>
          </DeleteDialog>
        )}
      </div>
    </div>
  );
}

function AddVersion({
  slug,
  target,
  onAdded,
}: {
  slug: string;
  target: UploadTarget;
  onAdded: (number: number) => void;
}) {
  const { state, upload } = useAudioUpload(target, (audio) => addVersion(slug, audio));

  if (state.step !== "idle") {
    return (
      <div className="w-full rounded-2xl bg-card p-5">
        <UploadProgress state={state} />
      </div>
    );
  }
  return (
    <>
      <FileButton
        variant="outline"
        onPick={async (file) => {
          const added = await upload(file);
          if (added) onAdded(added.number);
        }}
      >
        <Plus /> Add version
      </FileButton>
      {state.error && (
        <p role="alert" className="w-full text-sm font-medium text-danger-text">
          {state.error}
        </p>
      )}
    </>
  );
}
