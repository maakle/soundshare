"use client";

import { Trash2 } from "lucide-react";
import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import { deleteProject } from "@/server/actions";

export function DeleteProjectButton({ slug, title }: { slug: string; title: string }) {
  return (
    <DeleteDialog
      title={`Delete “${title}”?`}
      description="Every version and all comments are removed, and the shared link stops working. This can’t be undone."
      confirmLabel="Delete project"
      onConfirm={() => deleteProject(slug)}
    >
      <Button variant="ghost" size="icon" aria-label={`Delete ${title}`}>
        <Trash2 />
      </Button>
    </DeleteDialog>
  );
}
