"use client";

import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";

const STEP_MS = 5000;

/** Click, drag or use the arrow keys to move through a track. */
export function SeekSlider({
  positionMs,
  durationMs,
  onSeek,
  onHover,
  className,
  children,
}: {
  positionMs: number;
  durationMs: number;
  onSeek: (ms: number) => void;
  /** Where the mouse is pointing, or null once it leaves. */
  onHover?: (ms: number | null) => void;
  className?: string;
  children: ReactNode;
}) {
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
        if (event.pointerType === "mouse") onHover?.(ms);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) onSeek(ms);
      }}
      onPointerLeave={() => onHover?.(null)}
      className={cn(
        "relative cursor-pointer touch-pan-y rounded-lg focus-visible:outline-2",
        className,
      )}
    >
      {children}
    </div>
  );
}
