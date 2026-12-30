"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { editComment } from "@/server/actions";

export function EditForm({
  id,
  initial,
  onClose,
}: {
  id: string;
  initial: string;
  onClose: () => void;
}) {
  const [body, setBody] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function save() {
    if (!body.trim() || pending) return;
    if (body.trim() === initial) return onClose();
    startTransition(async () => {
      const result = await editComment(id, body).catch(() => ({
        ok: false as const,
        error: "Your change wasn't saved. Check your connection and try again.",
      }));
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  return (
    <form action={save} className="mt-2">
      <Textarea
        autoFocus
        aria-label="Edit comment"
        rows={2}
        value={body}
        maxLength={2000}
        disabled={pending}
        onFocus={(event) => event.target.setSelectionRange(body.length, body.length)}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            save();
          }
          if (event.key === "Escape") onClose();
        }}
        className="min-h-0 resize-none px-2.5 py-1.5 md:text-[0.8125rem]"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger-text">
          {error}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button type="submit" size="xs" disabled={pending || !body.trim()}>
          Save
        </Button>
        <Button type="button" size="xs" variant="ghost" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
