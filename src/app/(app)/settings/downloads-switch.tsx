"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { setAllowDownloads } from "@/server/actions";

export function DownloadsSwitch({ allowed }: { allowed: boolean }) {
  const [checked, setChecked] = useOptimistic(allowed);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  function change(next: boolean) {
    startTransition(async () => {
      setChecked(next);
      const result = await setAllowDownloads(next).catch(() => ({
        ok: false as const,
        error: "That wasn't saved. Try again.",
      }));
      setError(result.ok ? undefined : result.error);
    });
  }

  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div>
        <Label htmlFor="allow-downloads" className="text-base">
          Let listeners download
        </Label>
        <p id="allow-downloads-hint" className="mt-1 text-sm text-muted-foreground">
          Anyone with a project’s link can save its original audio files. You can
          always download your own.
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm font-medium text-danger-text">
            {error}
          </p>
        )}
      </div>
      <Switch
        id="allow-downloads"
        aria-describedby="allow-downloads-hint"
        checked={checked}
        onCheckedChange={change}
      />
    </div>
  );
}
