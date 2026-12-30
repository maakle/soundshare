"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatTime } from "@/lib/time";
import { addComment } from "@/server/actions";

/** Whether the visitor can comment, or what they have to do first. */
export type ViewerState = "signed-out" | "unnamed" | "ready";

/** Docked to the bottom so it's in reach wherever you are on the page. */
export function Composer({
  viewer,
  slug,
  versionId,
  positionMs,
  onPosted,
}: {
  viewer: ViewerState;
  slug: string;
  versionId: string;
  positionMs: number;
  onPosted: (id: string) => void;
}) {
  return (
    <div className="sticky bottom-(--player-height,0px) z-20 border-t bg-background pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto w-full max-w-3xl px-4 py-3 sm:px-6 sm:py-4">
        {viewer === "ready" ? (
          <CommentForm
            // A half-written comment belongs to the version it was started on.
            key={versionId}
            slug={slug}
            versionId={versionId}
            positionMs={positionMs}
            onPosted={onPosted}
          />
        ) : (
          <Gate viewer={viewer} slug={slug} />
        )}
      </div>
    </div>
  );
}

function Gate({
  viewer,
  slug,
}: {
  viewer: Exclude<ViewerState, "ready">;
  slug: string;
}) {
  const next = encodeURIComponent(`/p/${slug}`);
  const { prompt, label, href } = {
    "signed-out": {
      prompt: "Heard something?",
      label: "Sign in to comment",
      href: `/sign-in?next=${next}`,
    },
    unnamed: {
      prompt: "One thing before you comment.",
      label: "Add your name",
      href: `/welcome?next=${next}`,
    },
  }[viewer];

  return (
    <div className="flex items-center justify-between gap-4">
      <p>{prompt}</p>
      <Button asChild size="lg">
        <Link href={href}>{label}</Link>
      </Button>
    </div>
  );
}

function CommentForm({
  slug,
  versionId,
  positionMs,
  onPosted,
}: {
  slug: string;
  versionId: string;
  positionMs: number;
  onPosted: (id: string) => void;
}) {
  const [body, setBody] = useState("");
  // Follows the playhead until you start typing, then stays on that moment
  // even if the track keeps playing.
  const [pinnedMs, setPinnedMs] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const timestampMs = Math.round(pinnedMs ?? positionMs);
  const moved =
    pinnedMs !== null && formatTime(pinnedMs) !== formatTime(positionMs);

  function change(value: string) {
    setBody(value);
    if (!value) setPinnedMs(null);
    else if (pinnedMs === null) setPinnedMs(positionMs);
  }

  function post() {
    if (!body.trim() || pending) return;
    startTransition(async () => {
      const result = await addComment({ slug, versionId, body, timestampMs }).catch(() => ({
        ok: false as const,
        error: "Your comment wasn't posted. Check your connection and try again.",
      }));
      if (!result.ok) return setError(result.error);
      setError(undefined);
      setBody("");
      setPinnedMs(null);
      onPosted(result.id);
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        post();
      }}
    >
      {error && (
        <p role="alert" className="mb-2 text-sm font-medium text-danger-text">
          {error}
        </p>
      )}
      {moved && (
        <Button
          type="button"
          variant="link"
          className="mb-2 h-auto p-0"
          onClick={() => setPinnedMs(positionMs)}
        >
          Move comment to {formatTime(positionMs)}
        </Button>
      )}
      <div className="flex items-end gap-3">
        <span
          aria-hidden
          className="grid h-11 min-w-16 place-items-center rounded-full bg-muted px-3 font-bold"
        >
          {formatTime(timestampMs)}
        </span>
        <Textarea
          aria-label={`Comment at ${formatTime(timestampMs)}`}
          rows={1}
          value={body}
          maxLength={2000}
          disabled={pending}
          placeholder="What do you hear?"
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              post();
            }
          }}
          className="max-h-40 min-h-11 resize-none py-2.5 text-base md:text-base"
        />
        <Button
          type="submit"
          className="h-11 px-5"
          disabled={pending || !body.trim()}
        >
          Post
        </Button>
      </div>
    </form>
  );
}
