"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Check } from "lucide-react";
import { relativeTime } from "@/lib/relative-time";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deleteComment, setResolved } from "@/server/actions";
import { Avatar } from "./avatar";
import { EditForm } from "./edit-form";
import type { MessageView, ThreadView } from "./types";

/** Run an action from a click, keeping what went wrong to show next to it. */
function useAction(fallback: string) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: fallback }));
      setError(result.ok ? undefined : result.error);
    });
  return { error, pending, run };
}

export function ThreadCard({
  thread,
  active,
  onOpen,
  children,
}: {
  thread: ThreadView;
  active: boolean;
  onOpen: (thread: ThreadView) => void;
  children?: ReactNode;
}) {
  const { error, pending, run } = useAction("That wasn't saved. Try again.");
  const { resolved } = thread;

  return (
    <article
      className={cn(
        "max-h-[32rem] overflow-y-auto rounded-2xl bg-card p-4 transition-colors",
        active && "bg-accent",
        (resolved || pending) && "opacity-60",
      )}
    >
      <Message message={thread} hasReplies={thread.replies.length > 0}>
        <button
          type="button"
          onClick={() => onOpen(thread)}
          aria-label={`Play from ${formatTime(thread.timestampMs)}`}
          className="rounded-full px-2 py-0.5 text-sm font-bold text-[#14201b] hover:brightness-110"
          style={{ backgroundColor: thread.author.color }}
        >
          {formatTime(thread.timestampMs)}
        </button>
        {thread.canResolve && (
          <button
            type="button"
            aria-pressed={resolved}
            aria-label="Done"
            title={resolved ? "Reopen" : "Mark as done"}
            disabled={pending}
            onClick={() => run(() => setResolved(thread.id, !resolved))}
            className="grid size-7 shrink-0 place-items-center rounded-full border border-input text-muted-foreground transition-colors hover:border-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Check className="size-4" />
          </button>
        )}
      </Message>
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger-text">
          {error}
        </p>
      )}
      {thread.replies.length > 0 && (
        <ol className="mt-4 space-y-4 border-t pt-4">
          {thread.replies.map((reply) => (
            <li key={reply.id}>
              <Message message={reply} />
            </li>
          ))}
        </ol>
      )}
      {children}
    </article>
  );
}

function Message({
  message,
  hasReplies = false,
  children,
}: {
  message: MessageView;
  hasReplies?: boolean;
  children?: ReactNode;
}) {
  const { author } = message;
  const [editing, setEditing] = useState(false);
  const { error, pending, run } = useAction("The comment wasn't deleted. Try again.");

  function remove() {
    const question = hasReplies
      ? "Delete this comment and its replies?"
      : "Delete this comment?";
    if (window.confirm(question)) run(() => deleteComment(message.id));
  }

  return (
    <div className={cn(pending && "opacity-50")}>
      <div className="flex items-center gap-2.5">
        <Avatar person={author} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">
            {author.isViewer ? "You" : author.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {message.createdAt && (
              <time dateTime={message.createdAt} suppressHydrationWarning>
                {relativeTime(new Date(message.createdAt))}
              </time>
            )}
            {message.edited && ", edited"}
          </p>
        </div>
        {children}
      </div>
      {editing ? (
        <EditForm
          id={message.id}
          initial={message.body}
          onClose={() => setEditing(false)}
        />
      ) : (
        <>
          <p className="mt-2.5 text-[0.9375rem] leading-snug break-words whitespace-pre-wrap">
            {message.body}
          </p>
          {(message.canEdit || message.canDelete) && (
            <p className="mt-1.5 flex gap-3 text-xs text-muted-foreground">
              {message.canEdit && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  disabled={pending}
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Edit
                </button>
              )}
              {message.canDelete && (
                <button
                  type="button"
                  onClick={remove}
                  disabled={pending}
                  className="underline underline-offset-2 hover:text-danger-text"
                >
                  Delete
                </button>
              )}
            </p>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
