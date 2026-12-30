"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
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
        "max-h-[32rem] overflow-y-auto rounded-xl bg-card p-3 transition-colors",
        active && "bg-accent",
        (resolved || pending) && "opacity-60",
      )}
    >
      <Message message={thread} hasReplies={thread.replies.length > 0}>
        <button
          type="button"
          onClick={() => onOpen(thread)}
          aria-label={`Play from ${formatTime(thread.timestampMs)}`}
          className="rounded-full px-1.5 py-0.5 text-xs font-bold text-[#14201b] hover:brightness-110"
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
            className="grid size-6 shrink-0 place-items-center rounded-full border border-input text-muted-foreground transition-colors hover:border-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Check className="size-3.5" />
          </button>
        )}
      </Message>
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger-text">
          {error}
        </p>
      )}
      {thread.replies.length > 0 && (
        <ol className="mt-3 space-y-3 border-t pt-3">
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
    <div className={cn("group/message", pending && "opacity-50")}>
      <div className="flex items-center gap-2">
        <Avatar person={author} className="size-6 text-[0.625rem]" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[0.8125rem] font-semibold">
            {author.isViewer ? "You" : author.name}
          </p>
          <p className="truncate text-[0.6875rem] text-muted-foreground">
            {message.createdAt && (
              <time dateTime={message.createdAt} suppressHydrationWarning>
                {relativeTime(new Date(message.createdAt))}
              </time>
            )}
            {message.edited && ", edited"}
          </p>
        </div>
        {!editing && (message.canEdit || message.canDelete) && (
          // Always visible on touch screens, which have no hover.
          <div className="flex shrink-0 text-muted-foreground transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 [@media(hover:hover)]:opacity-0">
            {message.canEdit && (
              <button
                type="button"
                aria-label="Edit"
                title="Edit"
                onClick={() => setEditing(true)}
                disabled={pending}
                className="grid size-6 place-items-center rounded-full hover:text-foreground"
              >
                <Pencil className="size-3.5" />
              </button>
            )}
            {message.canDelete && (
              <button
                type="button"
                aria-label="Delete"
                title="Delete"
                onClick={remove}
                disabled={pending}
                className="grid size-6 place-items-center rounded-full hover:text-danger-text"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
      {editing ? (
        <EditForm
          id={message.id}
          initial={message.body}
          onClose={() => setEditing(false)}
        />
      ) : (
        <p className="mt-1.5 text-[0.8125rem] leading-snug break-words whitespace-pre-wrap">
          {message.body}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
