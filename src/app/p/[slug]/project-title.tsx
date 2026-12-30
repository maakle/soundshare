"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { renameProject } from "@/server/actions";

export function ProjectTitle({
  slug,
  title,
  canRename,
}: {
  slug: string;
  title: string;
  canRename: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function save(formData: FormData) {
    startTransition(async () => {
      const result = await renameProject(slug, String(formData.get("title"))).catch(
        () => ({ ok: false as const, error: "The name wasn't saved. Try again." }),
      );
      if (result.ok) setEditing(false);
      setError(result.ok ? undefined : result.error);
    });
  }

  if (editing) {
    return (
      <form action={save} className="max-w-xl">
        <div className="flex flex-wrap gap-2">
          <Input
            name="title"
            aria-label="Project name"
            defaultValue={title}
            autoFocus
            required
            maxLength={200}
            disabled={pending}
            onKeyDown={(event) => event.key === "Escape" && setEditing(false)}
            className="h-11 min-w-48 flex-1 text-lg font-semibold md:text-lg"
          />
          <Button type="submit" className="h-11" disabled={pending}>
            Save name
          </Button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger-text">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <h1 className="min-w-0 text-2xl leading-tight font-bold tracking-tight break-words sm:text-4xl">
        {title}
      </h1>
      {canRename && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Rename project"
          className="text-muted-foreground"
          onClick={() => setEditing(true)}
        >
          <Pencil />
        </Button>
      )}
    </div>
  );
}
