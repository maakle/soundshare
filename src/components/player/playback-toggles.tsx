"use client";

import { Repeat, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayer } from "./player-provider";

/** Filled while on, so it can't be mistaken for hover. */
const PRESSED =
  "aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:hover:text-primary-foreground";

/** Repeat and mute. Shown wherever playback can be controlled. */
export function PlaybackToggles() {
  const { looping, muted, setLooping, setMuted } = usePlayer();
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        title="Repeat track"
        aria-label="Repeat"
        aria-pressed={looping}
        onClick={() => setLooping(!looping)}
        className={PRESSED}
      >
        <Repeat />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        title={muted ? "Unmute" : "Mute"}
        aria-label="Mute"
        aria-pressed={muted}
        onClick={() => setMuted(!muted)}
        className={PRESSED}
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </Button>
    </>
  );
}
