/**
 * Client for the afhs.my.id shortlink API.
 *
 * The VGC app is served same-origin under `app.afhs.my.id/vgc/`, so the
 * shortlink session cookie and its CSRF flow work unchanged: `GET
 * /api/auth/me` returns the CSRF token, `POST /api/links` creates the link.
 * On localhost there is no `/api`, which surfaces as `unavailable`.
 */

export type ShortenResult =
  | { status: "ok"; shortUrl: string }
  | { status: "signed-out" }
  | { status: "unavailable" }
  | { status: "error"; message: string };

/** Starts Google sign-in on the shortlink app (opens in a new tab). */
export const SIGN_IN_URL = "/api/auth/google/start";

interface ApiError {
  error?: { code?: string; message?: string };
}

async function readJson<T>(res: Response): Promise<T | null> {
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function shortenUrl(
  longUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ShortenResult> {
  let me: Response;
  try {
    me = await fetchImpl("/api/auth/me", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
  } catch {
    return { status: "unavailable" };
  }
  if (me.status === 401) return { status: "signed-out" };
  const meBody = me.ok ? await readJson<{ csrf_token?: string }>(me) : null;
  if (!meBody?.csrf_token) return { status: "unavailable" };

  let res: Response;
  try {
    res = await fetchImpl("/api/links", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-Token": meBody.csrf_token,
      },
      body: JSON.stringify({ url: longUrl }),
    });
  } catch {
    return { status: "unavailable" };
  }

  if (res.status === 401) return { status: "signed-out" };
  if (res.status === 201) {
    const body = await readJson<{ short_url?: string }>(res);
    if (body?.short_url) return { status: "ok", shortUrl: body.short_url };
    return { status: "error", message: "Unexpected response from the shortener." };
  }
  if (res.status === 429) {
    return { status: "error", message: "Too many links created. Try again later." };
  }
  const body = await readJson<ApiError>(res);
  return {
    status: "error",
    message: body?.error?.message ?? `Shortener returned HTTP ${res.status}.`,
  };
}
