"use client";

import { useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileButton } from "@/components/upload/file-button";
import { UploadProgress } from "@/components/upload/upload-progress";
import { useAudioUpload, type UploadTarget } from "@/components/upload/use-audio-upload";
import { cn } from "@/lib/utils";
import { createProject } from "@/server/actions";

export function NewProject({ target }: { target: UploadTarget }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [dragging, setDragging] = useState(false);
  const { state, upload } = useAudioUpload(target, (audio) =>
    createProject(title, audio),
  );

  async function start(file: File) {
    const project = await upload(file);
    if (!project) return;
    // This page stays mounted while hidden, so the name would still be here.
    setTitle("");
    router.push(`/p/${project.slug}`);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && state.step === "idle") void start(file);
  }

  return (
    <section
      aria-label="New project"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={drop}
      className={cn(
        "mt-8 rounded-2xl border border-dashed border-input p-6 transition-colors",
        dragging && "border-ring bg-card",
      )}
    >
      {state.step !== "idle" ? (
        <UploadProgress state={state} />
      ) : (
        <>
          <Label htmlFor="project-name">New project</Label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Input
              id="project-name"
              value={title}
              maxLength={200}
              placeholder="Name (uses the file name if empty)"
              onChange={(event) => setTitle(event.target.value)}
              className="h-11"
            />
            <FileButton className="h-11 px-5" onPick={(file) => void start(file)}>
              <Plus /> Add audio file
            </FileButton>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Or drop a file here. MP3, WAV, AAC or M4A, up to 300 MB.
          </p>
          {state.error && (
            <p role="alert" className="mt-3 font-medium text-danger-text">
              {state.error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
