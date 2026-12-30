"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { activeThreadId } from "@/components/stage/active-thread";
import { ThreadRail } from "@/components/stage/thread-rail";
import { Timeline } from "@/components/stage/timeline";
import type { ThreadView } from "@/components/stage/types";
import type { UploadTarget } from "@/components/upload/use-audio-upload";
import { formatTime } from "@/lib/time";
import { Composer, type ViewerState } from "./composer";
import { ProjectTitle } from "./project-title";
import { ReplyForm } from "./reply-form";
import { usePlayer } from "./use-player";
import { VersionBar } from "./version-bar";

export type VersionView = {
  id: string;
  number: number;
  fileName: string;
  durationMs: number;
  peaks: number[];
  threads: ThreadView[];
};

export function ProjectRoom({
  viewer,
  uploadTarget,
  project,
  versions,
}: {
  viewer: ViewerState;
  /** Set for the owner, who can add versions. */
  uploadTarget: UploadTarget | null;
  project: { slug: string; title: string; artist: string };
  /** Newest first, and never empty. */
  versions: VersionView[];
}) {
  const { slug } = project;
  // The version lives in the URL so a link can point at one. Without it, the
  // newest is shown. All of them are already here, so switching is instant.
  const wanted = Number(useSearchParams().get("v"));
  const version = versions.find(({ number }) => number === wanted) ?? versions[0];
  const { id: versionId, durationMs, threads } = version;

  const { audioProps, positionMs, playing, failed, toggle, seek } = usePlayer(
    `/api/projects/${slug}/versions/${versionId}/audio`,
    durationMs,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeId = activeThreadId(threads, positionMs, selectedId);

  const openThread = useCallback(
    (thread: ThreadView) => {
      seek(thread.timestampMs);
      setSelectedId(thread.id);
    },
    [seek],
  );

  function selectVersion(number: number) {
    setSelectedId(null);
    window.history.replaceState(null, "", `/p/${slug}?v=${number}`);
  }

  function seekFreely(ms: number) {
    setSelectedId(null);
    seek(ms);
  }

  const togglePlayback = useCallback(() => {
    setSelectedId(null);
    toggle();
  }, [toggle]);

  const renderReply = useCallback(
    (thread: ThreadView) => (
      <ReplyForm
        slug={slug}
        versionId={versionId}
        parentId={thread.id}
        author={thread.author.name}
      />
    ),
    [slug, versionId],
  );

  // Space plays and pauses, unless it already means something where focus is.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat) return;
      if ((event.target as HTMLElement).closest("input, textarea, button, a")) return;
      event.preventDefault();
      togglePlayback();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlayback]);

  return (
    <>
      <audio {...audioProps} preload="metadata" />

      <div className="mx-auto w-full max-w-[88rem] flex-1 px-4 pt-6 pb-10 sm:px-6 sm:pt-10">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={playing ? "Pause" : "Play"}
            className="grid size-16 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-offset-4 transition-transform hover:scale-105 focus-visible:outline-2 active:scale-95 sm:size-20"
          >
            {playing ? (
              <Pause className="size-7 fill-current sm:size-8" />
            ) : (
              <Play className="ml-1 size-7 fill-current sm:size-8" />
            )}
          </button>
          <div className="min-w-0 flex-1 basis-[calc(100%-6rem)] sm:basis-0">
            <ProjectTitle
              slug={slug}
              title={project.title}
              canRename={uploadTarget !== null}
            />
            <p className="mt-1 text-muted-foreground">{project.artist}</p>
          </div>
          <CopyLinkButton slug={slug} />
        </div>

        <VersionBar
          slug={slug}
          versions={versions}
          current={version}
          uploadTarget={uploadTarget}
          onSelect={selectVersion}
        />

        <div className="mt-10 mb-3 flex items-baseline justify-between text-sm">
          <span className="text-lg font-bold">{formatTime(positionMs)}</span>
          {failed && (
            <span role="alert" className="font-medium text-danger-text">
              The audio didn’t load. Press play to try again.
            </span>
          )}
          <span className="text-muted-foreground">{formatTime(durationMs)}</span>
        </div>

        <Timeline
          peaks={version.peaks}
          durationMs={durationMs}
          threads={threads}
          positionMs={positionMs}
          activeId={activeId}
          onSeek={seekFreely}
          onOpen={openThread}
        />
        {threads.length > 0 ? (
          <ThreadRail
            threads={threads}
            durationMs={durationMs}
            activeId={activeId}
            onOpen={openThread}
            renderReply={viewer === "ready" ? renderReply : undefined}
          />
        ) : (
          <p className="mt-6 text-center text-muted-foreground">
            No comments on v{version.number} yet. Press play and say something when you hear it.
          </p>
        )}
      </div>

      <Composer
        viewer={viewer}
        slug={slug}
        versionId={versionId}
        positionMs={positionMs}
        onPosted={setSelectedId}
      />
    </>
  );
}
