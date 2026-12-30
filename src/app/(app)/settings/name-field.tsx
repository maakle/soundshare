"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveName } from "@/server/actions";

export function NameField({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await saveName(value).catch(() => ({
        ok: false as const,
        error: "Your name wasn't saved. Try again.",
      }));
      setError(result.ok ? undefined : result.error);
    });
  }

  return (
    <form action={save} className="py-4">
      <Label htmlFor="settings-name">Name</Label>
      <div className="mt-2 flex gap-3">
        <Input
          id="settings-name"
          value={value}
          required
          maxLength={60}
          autoComplete="nickname"
          aria-describedby="settings-name-hint"
          onChange={(event) => setValue(event.target.value)}
        />
        <Button
          type="submit"
          disabled={pending || !value.trim() || value.trim() === name}
        >
          Save
        </Button>
      </div>
      <p id="settings-name-hint" className="mt-2 text-sm text-muted-foreground">
        Shown next to your tracks and comments.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger-text">
          {error}
        </p>
      )}
    </form>
  );
}
