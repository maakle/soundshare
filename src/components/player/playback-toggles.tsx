"use client";

import { Repeat, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayer } from "./player-provider";

/** Repeat and mute. Shown wherever playback can be controlled. */
export function PlaybackToggles() {
  const { looping, muted, setLooping, setMuted } = usePlayer();
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Repeat"
        aria-pressed={looping}
        onClick={() => setLooping(!looping)}
        className="aria-pressed:bg-accent"
      >
        <Repeat />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Mute"
        aria-pressed={muted}
        onClick={() => setMuted(!muted)}
        className="aria-pressed:bg-accent"
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </Button>
    </>
  );
}
