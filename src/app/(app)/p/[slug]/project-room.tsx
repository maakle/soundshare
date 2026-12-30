"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Pause, Play, Trash2 } from "lucide-react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { PlaybackToggles } from "@/components/player/playback-toggles";
import { usePlayer, usePlayerPosition } from "@/components/player/player-provider";
import { activeThreadId } from "@/components/stage/active-thread";
import { ThreadRail } from "@/components/stage/thread-rail";
import { Timeline } from "@/components/stage/timeline";
import type { ThreadView } from "@/components/stage/types";
import { DeleteProjectButton } from "@/components/delete-project-button";
import { Button } from "@/components/ui/button";
import type { UploadTarget } from "@/components/upload/use-audio-upload";
import { formatTime } from "@/lib/time";
import { Composer, type ViewerState } from "./composer";
import { ProjectTitle } from "./project-title";
import { ReplyForm } from "./reply-form";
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
  canDownload,
  project,
  versions,
}: {
  viewer: ViewerState;
  /** Set for the owner, who can add versions. */
  uploadTarget: UploadTarget | null;
  canDownload: boolean;
  project: { slug: string; title: string; artist: string };
  /** Newest first, and never empty. */
  versions: VersionView[];
}) {
  const { slug, title, artist } = project;
  const player = usePlayer();
  // The version lives in the URL so a link can point at one. Without it, the
  // one that's playing or else the newest is shown. All of them are already
  // here, so switching is instant.
  const inUrl = useSearchParams().get("v");
  const wanted = inUrl
    ? Number(inUrl)
    : player.track?.slug === slug && player.track.number;
  const version = versions.find(({ number }) => number === wanted) ?? versions[0];
  const { id: versionId, number, durationMs, peaks } = version;

  // Threads that are done stay out of the way until asked for.
  const [showDone, setShowDone] = useState(false);
  const doneCount = version.threads.filter(({ resolved }) => resolved).length;
  const threads = useMemo(
    () => version.threads.filter(({ resolved }) => showDone || !resolved),
    [version.threads, showDone],
  );

  const track = useMemo(
    () => ({ slug, versionId, number, title, artist, durationMs, peaks }),
    [slug, versionId, number, title, artist, durationMs, peaks],
  );

  // The player may be busy with another track, or with none yet. Until this
  // one is played, the page keeps its own position to comment and start from.
  const loaded = player.track?.versionId === versionId;
  const playing = loaded && player.playing;
  const failed = loaded && player.failed;
  const [idleMs, setIdleMs] = useState(0);
  const playerMs = usePlayerPosition(loaded);
  const startMs = idleMs <= durationMs ? idleMs : 0;
  const positionMs = loaded ? playerMs : startMs;

  const seek = useCallback(
    (ms: number) => {
      if (loaded) player.seek(ms);
      else setIdleMs(Math.min(Math.max(0, ms), durationMs));
    },
    [loaded, player, durationMs],
  );

  // This page has its own controls, so the bar isn't needed for this version.
  const { setOnPage, swap, describe } = player;
  useLayoutEffect(() => {
    setOnPage(versionId);
    return () => setOnPage(null);
  }, [setOnPage, versionId]);

  useLayoutEffect(() => {
    if (loaded) describe(track);
  }, [loaded, describe, track]);

  // Picking another version, or deleting this one, moves playback along with
  // it. Coming back to the page doesn't: it is hidden meanwhile, which runs
  // the cleanup below and forgets what was shown.
  const shownId = useRef<string | null>(null);
  const playerVersionId = player.track?.versionId;
  useLayoutEffect(() => {
    const previous = shownId.current;
    shownId.current = versionId;
    if (previous && previous !== versionId && previous === playerVersionId) swap(track);
  }, [versionId, playerVersionId, swap, track]);
  useLayoutEffect(() => () => void (shownId.current = null), []);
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
    if (loaded) player.toggle();
    else player.play(track, startMs);
  }, [loaded, player, track, startMs]);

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
          <div className="flex flex-wrap gap-2">
            {canDownload && (
              <Button asChild variant="outline">
                <a href={`/api/projects/${slug}/versions/${versionId}/download`} download>
                  <Download /> Download
                </a>
              </Button>
            )}
            <CopyLinkButton slug={slug} />
            {uploadTarget && (
              <DeleteProjectButton slug={slug} title={project.title} leavePage>
                <Button
                  variant="outline"
                  size="icon"
                  title="Delete project"
                  aria-label="Delete project"
                >
                  <Trash2 />
                </Button>
              </DeleteProjectButton>
            )}
          </div>
        </div>

        <VersionBar
          slug={slug}
          versions={versions}
          current={version}
          uploadTarget={uploadTarget}
          onSelect={selectVersion}
        />

        <div className="mt-10 mb-3 flex items-center gap-2 text-sm">
          <span className="mr-auto text-lg font-bold">
            {formatTime(positionMs)}
          </span>
          {failed && (
            <span role="alert" className="font-medium text-danger-text">
              The audio didn’t load. Press play to try again.
            </span>
          )}
          {doneCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={showDone}
              onClick={() => setShowDone(!showDone)}
            >
              {showDone ? "Hide" : "Show"} {doneCount} done
            </Button>
          )}
          <PlaybackToggles />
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
            {doneCount > 0
              ? `Every comment on v${number} is done.`
              : `No comments on v${number} yet. Press play and say something when you hear it.`}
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
