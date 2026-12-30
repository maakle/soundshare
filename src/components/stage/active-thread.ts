import type { ThreadView } from "./types";

const LINGER_MS = 8000;
/** Players don't always land exactly where they're told to seek. */
const TOLERANCE_MS = 60;

/**
 * The thread to highlight: the one the playhead most recently reached, or the
 * one that was picked by hand. `threads` are sorted by time.
 */
export function activeThreadId(
  threads: ThreadView[],
  positionMs: number,
  selectedId: string | null,
) {
  const latest = threads.findLast(
    ({ timestampMs }) =>
      timestampMs <= positionMs + TOLERANCE_MS &&
      positionMs - timestampMs < LINGER_MS,
  );
  if (!latest) return selectedId;
  const selected = threads.find(({ id }) => id === selectedId);
  return selected?.timestampMs === latest.timestampMs ? selected.id : latest.id;
}
