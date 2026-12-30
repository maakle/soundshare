/** Only allow redirects to paths on this site, never to another origin. */
export function safeNext(next: unknown, fallback = "/projects") {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  try {
    // Resolving catches "//evil.com", "/\evil.com" and embedded control chars.
    const base = "http://internal.invalid";
    const url = new URL(next, base);
    return url.origin === base ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
