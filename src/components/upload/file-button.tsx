"use client";

import { useRef, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { ACCEPT } from "@/lib/audio-file";

/** A button that opens the file picker for audio. */
export function FileButton({
  onPick,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick" | "type"> & {
  onPick: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="hidden"
        aria-label="Audio file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // so the same file can be picked again
          if (file) onPick(file);
        }}
      />
      <Button {...props} type="button" onClick={() => input.current?.click()} />
    </>
  );
}
