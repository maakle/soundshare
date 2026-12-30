"use client";

import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPosition, type Position } from "./position";

/** One version of a project, with what it takes to play and show it anywhere. */
export type Track = {
  slug: string;
  versionId: string;
  number: number;
  title: string;
  artist: string;
  durationMs: number;
  peaks: number[];
};

type PlayerState = {
  /** What is loaded, or null before anything has been played. */
  track: Track | null;
  playing: boolean;
  failed: boolean;
  looping: boolean;
  muted: boolean;
  /** The version the open page has its own controls for, see setOnPage. */
  onPage: string | null;
};

type PlayerActions = {
  /** Start a track, replacing whatever was playing. */
  play: (track: Track, ms: number) => void;
  /**
   * Change to another version, carrying on from the same spot and still
   * playing or paused. Makes comparing two mixes easy.
   */
  swap: (track: Track) => void;
  /** Update how the loaded track is described, e.g. once it is renamed. */
  describe: (track: Track) => void;
  toggle: () => void;
  seek: (ms: number) => void;
  /** Move relative to where playback is now. */
  skip: (ms: number) => void;
  /** Stop and unload. */
  close: () => void;
  setLooping: (looping: boolean) => void;
  setMuted: (muted: boolean) => void;
  /** Tell the bar which version the open page has its own controls for. */
  setOnPage: (versionId: string | null) => void;
};

const PlayerContext = createContext<(PlayerState & PlayerActions) | null>(null);
const PositionContext = createContext<Position | null>(null);

function required<T>(value: T | null): T {
  if (value === null) throw new Error("This needs a PlayerProvider around it.");
  return value;
}

export const usePlayer = () => required(useContext(PlayerContext));

/**
 * Where playback is, in milliseconds. It changes every frame, so it is kept
 * out of the context: only components that ask for it re-render, and pages
 * Next keeps mounted but hidden don't.
 */
export function usePlayerPosition(enabled = true) {
  const position = required(useContext(PositionContext));
  return useSyncExternalStore(
    position.subscribe,
    () => (enabled ? position.get() : 0),
    () => 0,
  );
}

const srcOf = ({ slug, versionId }: Track) =>
  `/api/projects/${slug}/versions/${versionId}/audio`;

/**
 * Owns the only <audio> element. It lives in the root layout, which stays
 * mounted across navigation, so a track keeps playing from page to page.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [position] = useState(createPosition);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [looping, setLooping] = useState(false);
  const [muted, setMuted] = useState(false);
  const [onPage, setOnPage] = useState<string | null>(null);

  const actions = useMemo(() => {
    /** Where to start once the file has loaded; an element can't seek before. */
    let pendingMs: number | null = null;
    let durationMs = 0;
    let frame = 0;

    // `timeupdate` only fires about four times a second, so follow the element
    // every frame while it plays to keep the playhead smooth.
    function follow() {
      cancelAnimationFrame(frame);
      const audio = audioRef.current;
      if (!audio || audio.paused) return;
      if (pendingMs === null) position.set(audio.currentTime * 1000);
      frame = requestAnimationFrame(follow);
    }

    function start(audio: HTMLAudioElement) {
      setFailed(false);
      audio.play().catch((error: DOMException) => {
        // Pausing or changing track before playback starts also rejects.
        if (error.name === "AbortError") return;
        setPlaying(false);
        setFailed(true);
      });
    }

    function load(next: Track, ms: number, play: boolean) {
      const audio = audioRef.current;
      if (!audio) return;
      durationMs = next.durationMs;
      // Past the end of a shorter version, start it from the top.
      pendingMs = ms < durationMs ? ms : 0;
      position.set(pendingMs);
      setTrack(next);
      setFailed(false);
      audio.src = srcOf(next);
      // Right away rather than once loaded: browsers want it during the click.
      if (play) start(audio);
      else setPlaying(false);
    }

    function seek(ms: number) {
      const audio = audioRef.current;
      if (!audio) return;
      const target = Math.min(Math.max(0, ms), durationMs);
      if (pendingMs === null) audio.currentTime = target / 1000;
      else pendingMs = target;
      position.set(target);
    }

    return {
      play: (next: Track, ms: number) => load(next, ms, true),
      swap: (next: Track) =>
        load(next, position.get(), audioRef.current?.paused === false),
      describe: (next: Track) =>
        setTrack((current) => (current?.versionId === next.versionId ? next : current)),
      toggle: () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (!audio.paused && !audio.error) return audio.pause();
        if (audio.error) {
          pendingMs = position.get();
          audio.load();
        }
        start(audio);
      },
      seek,
      skip: (ms: number) => seek(position.get() + ms),
      close: () => {
        const audio = audioRef.current;
        audio?.pause();
        audio?.removeAttribute("src");
        audio?.load();
        pendingMs = null;
        position.set(0);
        setTrack(null);
        setPlaying(false);
        setFailed(false);
      },
      onLoadedMetadata: () => {
        if (!audioRef.current || pendingMs === null) return;
        audioRef.current.currentTime = pendingMs / 1000;
        pendingMs = null;
      },
      onPlayOrPause: () => {
        setPlaying(audioRef.current?.paused === false);
        follow();
      },
      onError: () => {
        setPlaying(false);
        setFailed(true);
      },
    };
  }, [position]);

  const player = useMemo(
    () => ({
      track,
      playing,
      failed,
      looping,
      muted,
      onPage,
      play: actions.play,
      swap: actions.swap,
      describe: actions.describe,
      toggle: actions.toggle,
      seek: actions.seek,
      skip: actions.skip,
      close: actions.close,
      setLooping,
      setMuted,
      setOnPage,
    }),
    [track, playing, failed, looping, muted, onPage, actions],
  );

  return (
    <PlayerContext value={player}>
      <PositionContext value={position}>
        {children}
        <audio
          ref={audioRef}
          loop={looping}
          muted={muted}
          onLoadedMetadata={actions.onLoadedMetadata}
          onPlay={actions.onPlayOrPause}
          onPause={actions.onPlayOrPause}
          onError={actions.onError}
        />
      </PositionContext>
    </PlayerContext>
  );
}
