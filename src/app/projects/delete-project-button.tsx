"use client";

import { Trash2 } from "lucide-react";
import { DeleteDialog } from "@/components/delete-dialog";
import { usePlayer } from "@/components/player/player-provider";
import { Button } from "@/components/ui/button";
import { deleteProject } from "@/server/actions";

export function DeleteProjectButton({ slug, title }: { slug: string; title: string }) {
  const { track, close } = usePlayer();

  async function remove() {
    const result = await deleteProject(slug);
    if (result.ok && track?.slug === slug) close();
    return result;
  }

  return (
    <DeleteDialog
      title={`Delete “${title}”?`}
      description="Every version and all comments are removed, and the shared link stops working. This can’t be undone."
      confirmLabel="Delete project"
      onConfirm={remove}
    >
      <Button variant="ghost" size="icon" aria-label={`Delete ${title}`}>
        <Trash2 />
      </Button>
    </DeleteDialog>
  );
}
