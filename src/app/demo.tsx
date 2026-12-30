"use client";

import { useCallback, useState } from "react";
import { activeThreadId } from "@/components/stage/active-thread";
import { ThreadRail } from "@/components/stage/thread-rail";
import { Timeline } from "@/components/stage/timeline";
import { personColor, type Person, type ThreadView } from "@/components/stage/types";

const DURATION_MS = 214_000;

/** A made-up arrangement: intro, verse, drop, break, drop, outro. */
const PEAKS = Array.from({ length: 400 }, (_, i) => {
  const sections = [26, 50, 92, 36, 96, 30];
  const level = sections[Math.min(5, Math.floor(i / 67))];
  const swell = 0.78 + 0.12 * Math.sin(i / 9) + 0.1 * Math.sin(i * 1.7);
  return Math.round(level * swell);
});

const person = (name: string, index: number): Person => ({
  name,
  image: null,
  color: personColor(index),
  isViewer: false,
});
const mika = person("Mika", 0);
const jo = person("Jo", 1);
const sam = person("Sam", 2);

const message = (id: string, author: Person, body: string) => ({
  id,
  author,
  body,
  createdAt: null,
  edited: false,
  canEdit: false,
  canDelete: false,
});

const unresolved = { resolved: false, canResolve: false };

const THREADS: ThreadView[] = [
  {
    ...message("1", jo, "Vocal gets buried here. Maybe 1 dB up?"),
    ...unresolved,
    timestampMs: 40_000,
    replies: [],
  },
  {
    ...message("2", sam, "Love this drop, but the kick feels late."),
    ...unresolved,
    timestampMs: 92_000,
    replies: [
      message("3", mika, "Good ear, it was 12 ms off. Fixed in the next bounce."),
    ],
  },
  {
    ...message("4", jo, "Let the reverb tail ring out longer."),
    ...unresolved,
    timestampMs: 171_000,
    replies: [],
  },
];

/** The real track view, minus the audio. */
export function Demo() {
  const [positionMs, setPositionMs] = useState(92_000);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const open = useCallback((thread: ThreadView) => {
    setPositionMs(thread.timestampMs);
    setSelectedId(thread.id);
  }, []);
  const activeId = activeThreadId(THREADS, positionMs, selectedId);

  return (
    <section
      aria-label="Example track with comments"
      className="mx-auto w-full max-w-[88rem] px-4 pt-20 sm:px-6"
    >
      <Timeline
        peaks={PEAKS}
        durationMs={DURATION_MS}
        threads={THREADS}
        positionMs={positionMs}
        activeId={activeId}
        onSeek={setPositionMs}
        onOpen={open}
      />
      <div className="min-h-72">
        <ThreadRail
          threads={THREADS}
          durationMs={DURATION_MS}
          activeId={activeId}
          onOpen={open}
        />
      </div>
    </section>
  );
}
