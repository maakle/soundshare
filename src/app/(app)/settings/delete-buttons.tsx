"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import { usePlayer } from "@/components/player/player-provider";
import { Button } from "@/components/ui/button";
import { deleteAccount, deleteAllProjects } from "@/server/actions";

export function DeleteProjectsButton({ count }: { count: number }) {
  const { close } = usePlayer();

  async function remove() {
    const result = await deleteAllProjects();
    if (result.ok) close();
    return result;
  }

  return (
    <DeleteDialog
      title={count === 1 ? "Delete your project?" : `Delete all ${count} projects?`}
      description="Every audio file, version and comment in them is removed, and shared links stop working. This can’t be undone."
      confirmLabel="Delete all projects"
      onConfirm={remove}
    >
      <Button variant="outline" disabled={count === 0}>
        Delete projects
      </Button>
    </DeleteDialog>
  );
}

export function DeleteAccountButton() {
  async function remove() {
    const result = await deleteAccount();
    // A full load drops everything cached for the deleted user.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (result.ok) window.location.assign("/");
    return result;
  }

  return (
    <DeleteDialog
      title="Delete your account?"
      description="Your projects, audio files and shared links are removed. So are your comments on other people’s projects, with any replies to them. This can’t be undone."
      confirmLabel="Delete account"
      onConfirm={remove}
    >
      <Button variant="destructive">Delete account</Button>
    </DeleteDialog>
  );
}
