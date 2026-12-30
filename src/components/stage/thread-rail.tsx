"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { layoutPins, layoutRail } from "./layout";
import { ThreadCard } from "./thread-card";
import type { ThreadView } from "./types";
import { useWidth } from "./use-width";

const GAP = 12;
const CURVE_HEIGHT = 56;

/**
 * Comment threads laid out left to right under the moment they're about, each
 * joined to its spot on the waveform. When they don't all fit, the rail
 * scrolls and follows playback. Memoized because its parent re-renders every
 * frame while playing.
 */
export const ThreadRail = memo(function ThreadRail({
  threads,
  durationMs,
  activeId,
  onOpen,
  renderReply,
}: {
  threads: ThreadView[];
  durationMs: number;
  activeId: string | null;
  onOpen: (thread: ThreadView) => void;
  renderReply?: (thread: ThreadView) => ReactNode;
}) {
  const [ref, viewport] = useWidth<HTMLDivElement>();
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollLeft, setScrollLeft] = useState(0);

  const cardWidth = Math.min(280, viewport * 0.82);
  const { lefts, width, pins } = useMemo(() => {
    const positions = threads.map((thread) => thread.timestampMs / durationMs);
    return {
      ...layoutRail(positions, cardWidth, GAP, viewport),
      pins: layoutPins(positions, viewport),
    };
  }, [threads, durationMs, cardWidth, viewport]);

  const activeIndex = threads.findIndex((thread) => thread.id === activeId);
  const activeLeft = lefts[activeIndex];
  useEffect(() => {
    const element = scroller.current;
    if (!element || activeLeft === undefined) return;
    // Don't pull a reply out from under someone who is writing it.
    if (document.activeElement?.matches("textarea") && element.contains(document.activeElement)) {
      return;
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollTo({
      left: activeLeft - (element.clientWidth - cardWidth) / 2,
      behavior: calm ? "instant" : "smooth",
    });
  }, [activeLeft, cardWidth]);

  return (
    <div ref={ref}>
      {viewport > 0 && (
        <>
          <svg
            aria-hidden
            width={viewport}
            height={CURVE_HEIGHT}
            fill="none"
            className="block"
          >
            {threads.map((thread, index) => {
              const from = pins[index];
              const left = lefts[index] - scrollLeft;
              // Drop straight down when the card is already underneath.
              const to = Math.min(Math.max(from, left + 24), left + cardWidth - 24);
              const bend = CURVE_HEIGHT / 2;
              const active = index === activeIndex;
              return (
                <path
                  key={thread.id}
                  d={`M${from} 0C${from} ${bend} ${to} ${bend} ${to} ${CURVE_HEIGHT}`}
                  stroke={thread.author.color}
                  strokeWidth={active ? 2.5 : 1.5}
                  opacity={active ? 1 : 0.45}
                />
              );
            })}
          </svg>
          <div
            ref={scroller}
            onScroll={(event) => setScrollLeft(event.currentTarget.scrollLeft)}
            className="overflow-x-auto pb-4 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]"
          >
            <ol className="flex items-start" style={{ width }}>
              {threads.map((thread, index) => (
                <li
                  key={thread.id}
                  className="shrink-0"
                  style={{
                    width: cardWidth,
                    marginLeft:
                      lefts[index] - (index ? lefts[index - 1] + cardWidth : 0),
                  }}
                >
                  <ThreadCard
                    thread={thread}
                    active={index === activeIndex}
                    onOpen={onOpen}
                  >
                    {renderReply?.(thread)}
                  </ThreadCard>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </div>
  );
});
