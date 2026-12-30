import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/server/auth";

export const config = { matcher: "/" };

/**
 * Signed-in people skip the landing page. Done here rather than in the page,
 * which is static and would show for a moment before redirecting.
 */
export async function proxy(request: NextRequest) {
  // Most visitors have no cookie, so they never wait for the database.
  if (!getSessionCookie(request)) return NextResponse.next();

  const session = await auth.api
    .getSession({
      headers: request.headers,
      // Extending the session needs a new cookie, which pages take care of.
      query: { disableRefresh: true },
    })
    .catch(() => null);
  return session
    ? NextResponse.redirect(new URL("/projects", request.url))
    : NextResponse.next();
}
