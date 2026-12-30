import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "./auth";

export type Viewer = { id: string; name: string; email: string };

/** The signed-in user, or null. Safe to call many times per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
});
