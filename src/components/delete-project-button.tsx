"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DeleteDialog } from "@/components/delete-dialog";
import { usePlayer } from "@/components/player/player-provider";
import { deleteProject } from "@/server/actions";

export function DeleteProjectButton({
  slug,
  title,
  leavePage = false,
  children,
}: {
  slug: string;
  title: string;
  /** Go to the project list afterwards, for the project's own page. */
  leavePage?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const { track, close } = usePlayer();

  async function remove() {
    const result = await deleteProject(slug);
    if (result.ok) {
      if (track?.slug === slug) close();
      if (leavePage) router.replace("/projects");
    }
    return result;
  }

  return (
    <DeleteDialog
      title={`Delete “${title}”?`}
      description="Every version and all comments are removed, and the shared link stops working. This can’t be undone."
      confirmLabel="Delete project"
      onConfirm={remove}
    >
      {children}
    </DeleteDialog>
  );
}
