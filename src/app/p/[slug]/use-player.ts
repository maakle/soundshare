"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Playback state for one <audio> element, in milliseconds. */
export function usePlayer(src: string, durationMs: number) {
  const audioRef = useRef<HTMLAudioElement>(null);
  /** Where to pick up once a newly selected version has loaded. */
  const resumeRef = useRef<{ ms: number; play: boolean } | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  // Set by hand rather than as a prop, because changing it resets the element
  // and its position has to be read first. The next version then carries on
  // from the same spot, which makes comparing two mixes easy.
  useLayoutEffect(() => {
    const audio = audioRef.current;
    if (!audio || audio.getAttribute("src") === src) return;
    if (audio.hasAttribute("src")) {
      resumeRef.current ??= { ms: audio.currentTime * 1000, play: !audio.paused };
    }
    audio.src = src;
  }, [src]);

  // Next keeps the page mounted but hidden after navigating away, so the
  // audio has to be stopped explicitly. Effects are cleaned up on hide.
  useLayoutEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  // `timeupdate` only fires about four times a second, so follow the element
  // every frame while it plays to keep the playhead smooth.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function follow() {
      if (audioRef.current && !resumeRef.current) {
        setPositionMs(audioRef.current.currentTime * 1000);
      }
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const play = useCallback((audio: HTMLAudioElement) => {
    audio.play().catch((error: DOMException) => {
      // Pausing or switching version before playback starts also rejects.
      if (error.name === "AbortError") return;
      setPlaying(false);
      setFailed(true);
    });
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (resumeRef.current && !audio.error) {
      const next = !resumeRef.current.play;
      resumeRef.current.play = next;
      setPlaying(next);
    } else if (audio.paused) {
      setFailed(false);
      if (audio.error) audio.load();
      play(audio);
    } else {
      audio.pause();
    }
  }, [play]);

  const seek = useCallback(
    (ms: number) => {
      const target = Math.min(Math.max(0, ms), durationMs);
      if (resumeRef.current) resumeRef.current.ms = target;
      else if (audioRef.current) audioRef.current.currentTime = target / 1000;
      setPositionMs(target);
    },
    [durationMs],
  );

  const audioProps = {
    ref: audioRef,
    onLoadedMetadata: () => {
      const audio = audioRef.current;
      const resume = resumeRef.current;
      if (!audio || !resume) return;
      resumeRef.current = null;
      // Past the end of a shorter version, start it from the top.
      const ms = resume.ms < audio.duration * 1000 ? resume.ms : 0;
      audio.currentTime = ms / 1000;
      setPositionMs(ms);
      setFailed(false);
      if (resume.play) play(audio);
    },
    onPlay: () => setPlaying(true),
    onPause: () => {
      if (!resumeRef.current) setPlaying(false);
    },
    onEnded: () => setPlaying(false),
    onError: () => {
      setPlaying(false);
      setFailed(true);
    },
  };

  return { audioProps, positionMs, playing, failed, toggle, seek };
}
