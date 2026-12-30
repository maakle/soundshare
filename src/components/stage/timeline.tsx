"use client";

import {
  memo,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { resample } from "@/lib/waveform";
import { Avatar } from "./avatar";
import { layoutPins } from "./layout";
import type { ThreadView } from "./types";
import { useWidth } from "./use-width";

const BAR = 3;
const PITCH = 5;
const HEIGHT = 168;
/** Share of the height above the centre line; the rest is the reflection. */
const TOP = 0.64;
const STEP_MS = 5000;

export function Timeline({
  peaks,
  durationMs,
  threads,
  positionMs,
  activeId,
  onSeek,
  onOpen,
}: {
  peaks: number[];
  durationMs: number;
  threads: ThreadView[];
  positionMs: number;
  activeId: string | null;
  onSeek: (ms: number) => void;
  onOpen: (thread: ThreadView) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hoverMs, setHoverMs] = useState<number | null>(null);
  const progress = Math.min(1, positionMs / durationMs);
  const pins = useMemo(
    () => layoutPins(threads.map((thread) => thread.timestampMs / durationMs), width),
    [threads, durationMs, width],
  );

  function msAt(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    return Math.min(1, Math.max(0, ratio)) * durationMs;
  }

  function onKeyDown(event: KeyboardEvent) {
    const target = {
      ArrowLeft: positionMs - STEP_MS,
      ArrowDown: positionMs - STEP_MS,
      ArrowRight: positionMs + STEP_MS,
      ArrowUp: positionMs + STEP_MS,
      Home: 0,
      End: durationMs,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onSeek(target);
  }

  return (
    <div ref={ref} className="relative">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Playback position"
        aria-valuemin={0}
        aria-valuemax={Math.round(durationMs / 1000)}
        aria-valuenow={Math.round(positionMs / 1000)}
        aria-valuetext={formatTime(positionMs)}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          onSeek(msAt(event));
        }}
        onPointerMove={(event) => {
          const ms = msAt(event);
          if (event.pointerType === "mouse") setHoverMs(ms);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) onSeek(ms);
        }}
        onPointerLeave={() => setHoverMs(null)}
        className="relative cursor-pointer touch-pan-y rounded-lg outline-offset-8 focus-visible:outline-2"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <Bars
            peaks={peaks}
            width={width}
            durationMs={durationMs}
            threads={threads}
            progress={progress}
          />
        )}
        {hoverMs !== null && (
          <Marker ratio={hoverMs / durationMs} className="bg-foreground/40">
            {formatTime(hoverMs)}
          </Marker>
        )}
        <Marker ratio={progress} className="bg-foreground" />
      </div>

      <div className="relative mt-2 h-9">
        {width > 0 && threads.map((thread, index) => {
          const active = thread.id === activeId;
          return (
            <button
              key={thread.id}
              type="button"
              onClick={() => onOpen(thread)}
              aria-label={`Comment by ${thread.author.name} at ${formatTime(thread.timestampMs)}`}
              className={cn(
                "absolute top-0 -translate-x-1/2 rounded-full ring-2 ring-background transition-transform hover:z-10 hover:scale-115",
                active && "z-10 scale-115 ring-foreground",
              )}
              style={{ left: pins[index] }}
            >
              <Avatar person={thread.author} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Marker({
  ratio,
  className,
  children,
}: {
  ratio: number;
  className?: string;
  children?: string;
}) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full",
        className,
      )}
      style={{ left: `${ratio * 100}%` }}
    >
      {children && (
        <span className="absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
          {children}
        </span>
      )}
    </span>
  );
}

function Bars({
  peaks,
  width,
  durationMs,
  threads,
  progress,
}: {
  peaks: number[];
  width: number;
  durationMs: number;
  threads: ThreadView[];
  progress: number;
}) {
  const clipId = useId();
  const count = Math.max(1, Math.floor((width + PITCH - BAR) / PITCH));
  const scale = width / (count * PITCH - (PITCH - BAR));

  // The bars around each comment take on its author's colour.
  const { levels, tints } = useMemo(() => {
    const tints = new Map<number, string>();
    for (const { timestampMs, author } of threads) {
      const center = Math.min(count - 1, Math.floor((timestampMs / durationMs) * count));
      for (let bar = center - 1; bar <= center + 1; bar++) tints.set(bar, author.color);
    }
    return { levels: resample(peaks, count), tints };
  }, [peaks, count, threads, durationMs]);

  return (
    <svg aria-hidden width={width} height={HEIGHT} className="block">
      <clipPath id={clipId}>
        <rect width={width * progress} height={HEIGHT} />
      </clipPath>
      <g transform={`scale(${scale} 1)`}>
        <BarSet levels={levels} tints={tints} fill="var(--wave)" />
      </g>
      <g clipPath={`url(#${clipId})`}>
        <g transform={`scale(${scale} 1)`}>
          <BarSet levels={levels} tints={tints} fill="var(--foreground)" />
        </g>
      </g>
    </svg>
  );
}

/** Memoized: only the clip in front of it moves during playback. */
const BarSet = memo(function BarSet({
  levels,
  tints,
  fill,
}: {
  levels: number[];
  tints: Map<number, string>;
  fill: string;
}) {
  const middle = HEIGHT * TOP;
  return levels.map((level, index) => {
    const up = Math.max(BAR, (level / 100) * (middle - 2));
    const down = Math.max(BAR, (level / 100) * (HEIGHT - middle - 4));
    const x = index * PITCH;
    return (
      <g key={index} fill={tints.get(index) ?? fill}>
        <rect x={x} y={middle - up} width={BAR} height={up} rx={BAR / 2} />
        <rect x={x} y={middle + 3} width={BAR} height={down} rx={BAR / 2} opacity={0.42} />
      </g>
    );
  });
});
