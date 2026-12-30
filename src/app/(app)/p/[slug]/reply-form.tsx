"use client";

import { useState, useTransition } from "react";
import { Reply } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addComment } from "@/server/actions";

export function ReplyForm({
  slug,
  versionId,
  parentId,
  author,
}: {
  slug: string;
  versionId: string;
  parentId: string;
  author: string;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="xs"
        className="mt-1.5 -ml-1.5 text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Reply />
        Reply
      </Button>
    );
  }

  function post() {
    if (!body.trim() || pending) return;
    startTransition(async () => {
      const result = await addComment({ slug, versionId, body, parentId }).catch(() => ({
        ok: false as const,
        error: "Your reply wasn't posted. Check your connection and try again.",
      }));
      if (!result.ok) return setError(result.error);
      setError(undefined);
      setBody("");
      setOpen(false);
    });
  }

  return (
    <form
      className="mt-3"
      onSubmit={(event) => {
        event.preventDefault();
        post();
      }}
    >
      <Textarea
        autoFocus
        aria-label={`Reply to ${author}`}
        rows={2}
        value={body}
        maxLength={2000}
        disabled={pending}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            post();
          }
          if (event.key === "Escape" && !body) setOpen(false);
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
          Post reply
        </Button>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={pending}
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
