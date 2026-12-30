"use client";

import { useState, useTransition, type ReactNode } from "react";
import { relativeTime } from "@/lib/relative-time";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deleteComment } from "@/server/actions";
import { Avatar } from "./avatar";
import type { MessageView, ThreadView } from "./types";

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
  return (
    <article
      className={cn(
        "max-h-[32rem] overflow-y-auto rounded-2xl bg-card p-4 transition-colors",
        active && "bg-accent",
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
      </Message>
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
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function remove() {
    const question = hasReplies
      ? "Delete this comment and its replies?"
      : "Delete this comment?";
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const result = await deleteComment(message.id).catch(() => ({
        ok: false as const,
        error: "The comment wasn't deleted. Try again.",
      }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className={cn(pending && "opacity-50")}>
      <div className="flex items-center gap-2.5">
        <Avatar person={author} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">
            {author.isViewer ? "You" : author.name}
          </p>
          <p className="flex gap-2 text-xs text-muted-foreground">
            {message.createdAt && (
              <time dateTime={message.createdAt} suppressHydrationWarning>
                {relativeTime(new Date(message.createdAt))}
              </time>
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
        </div>
        {children}
      </div>
      <p className="mt-2.5 text-[0.9375rem] leading-snug break-words whitespace-pre-wrap">
        {message.body}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
