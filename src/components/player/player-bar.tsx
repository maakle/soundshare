"use client";

import { useMemo, type CSSProperties } from "react";
import Link from "next/link";
import { FastForward, Pause, Play, Rewind, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Waveform } from "@/components/waveform";
import { formatTime } from "@/lib/time";
import { projectHue } from "@/lib/utils";
import { resample } from "@/lib/waveform";
import { PlaybackToggles } from "./playback-toggles";
import { usePlayer, usePlayerPosition, type Track } from "./player-provider";
import { SeekSlider } from "./seek-slider";

const SKIP_MS = 10_000;

/**
 * Keeps the current track in reach on every page but its own. Layouts place it
 * at the end of their content column. Its height is mirrored in
 * --player-height, so other docked elements can sit above it.
 */
export function DockedPlayer() {
  const { track, onPage } = usePlayer();
  return track && track.versionId !== onPage ? <PlayerBar track={track} /> : null;
}

function PlayerBar({ track }: { track: Track }) {
  const { playing, failed, toggle, seek, skip, close } = usePlayer();

  return (
    <section
      aria-label="Player"
      data-player-bar
      className="project-accent sticky bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)]"
      style={{ "--hue": projectHue(track.slug) } as CSSProperties}
    >
      <div className="relative flex h-19.75 items-center gap-3 px-4 sm:gap-5 sm:px-6">
        <Link
          href={`/p/${track.slug}?v=${track.number}`}
          className="min-w-0 flex-1 rounded-md outline-offset-4 hover:underline md:max-w-60"
        >
          <span className="block truncate font-semibold">{track.title}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {failed ? (
              <span role="alert" className="text-danger-text">
                Didn’t load. Press play to retry.
              </span>
            ) : (
              `${track.artist}, v${track.number}`
            )}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to start"
            onClick={() => seek(0)}
            className="hidden md:inline-flex"
          >
            <RotateCcw />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back 10 seconds"
            onClick={() => skip(-SKIP_MS)}
            className="hidden sm:inline-flex"
          >
            <Rewind className="fill-current" />
          </Button>
          <Button
            size="icon"
            aria-label={playing ? "Pause" : "Play"}
            onClick={toggle}
            className="size-11"
          >
            {playing ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="ml-0.5 size-5 fill-current" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Forward 10 seconds"
            onClick={() => skip(SKIP_MS)}
            className="hidden sm:inline-flex"
          >
            <FastForward className="fill-current" />
          </Button>
        </div>

        <Progress track={track} />

        <div className="flex shrink-0 items-center gap-1">
          <div className="hidden gap-1 sm:flex">
            <PlaybackToggles />
          </div>
          <Button variant="ghost" size="icon" aria-label="Close player" onClick={close}>
            <X />
          </Button>
        </div>
      </div>
    </section>
  );
}

/** On its own because it re-renders every frame while playing. */
function Progress({ track }: { track: Track }) {
  const { seek } = usePlayer();
  const positionMs = usePlayerPosition();
  const progress = Math.min(1, positionMs / track.durationMs) * 100;
  // The same elements every frame, so React skips both waveforms.
  const { rest, played } = useMemo(() => {
    const peaks = resample(track.peaks, 160);
    return {
      rest: <Waveform peaks={peaks} className="h-full text-wave" />,
      played: <Waveform peaks={peaks} className="h-full" />,
    };
  }, [track.peaks]);

  return (
    <>
      {/* Phones have no room for the waveform, so a line shows progress. */}
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-1 bg-foreground md:hidden"
        style={{ width: `${progress}%` }}
      />
      <div className="hidden min-w-0 flex-[2] items-center gap-3 text-sm text-muted-foreground md:flex">
        {/* Fixed width, so the waveform doesn't shift as digits change. */}
        <span className="min-w-10 text-right">{formatTime(positionMs)}</span>
        <SeekSlider
          positionMs={positionMs}
          durationMs={track.durationMs}
          onSeek={seek}
          className="h-12 min-w-0 flex-1 outline-offset-4"
        >
          {rest}
          <div
            className="absolute inset-0 text-foreground"
            style={{ clipPath: `inset(0 ${100 - progress}% 0 0)` }}
          >
            {played}
          </div>
          <span
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
            style={{ left: `${progress}%` }}
          />
        </SeekSlider>
        {formatTime(track.durationMs)}
      </div>
    </>
  );
}
