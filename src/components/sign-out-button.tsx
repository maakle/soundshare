"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function useSignOut() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    const { error } = await authClient.signOut();
    // A full load drops everything cached for the signed-in user.
    if (error) setPending(false);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    else window.location.assign("/");
  }

  return { pending, signOut };
}

export function SignOutButton() {
  const { pending, signOut } = useSignOut();
  return (
    <Button variant="ghost" disabled={pending} onClick={signOut}>
      Sign out
    </Button>
  );
}
