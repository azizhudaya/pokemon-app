import { shortenUrl } from "./shortener";

function json(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => "application/json" },
    json: async () => body,
  } as unknown as Response;
}

function html(status: number): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => "text/html" },
    json: async () => {
      throw new Error("not json");
    },
  } as unknown as Response;
}

describe("shortenUrl", () => {
  it("creates a link with the session CSRF token", async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      calls.push([url, init]);
      return url === "/api/auth/me"
        ? json(200, { email: "a@b.c", csrf_token: "tok" })
        : json(201, { short_url: "https://afhs.my.id/abc" });
    }) as unknown as typeof fetch;

    await expect(shortenUrl("https://app.afhs.my.id/vgc/sv/#t=x", fetchImpl)).resolves.toEqual({
      status: "ok",
      shortUrl: "https://afhs.my.id/abc",
    });
    const [, init] = calls[1];
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>)["X-CSRF-Token"]).toBe("tok");
    expect(JSON.parse(init?.body as string)).toEqual({ url: "https://app.afhs.my.id/vgc/sv/#t=x" });
  });

  it("reports signed-out on 401", async () => {
    const fetchImpl = (async () => json(401, {})) as unknown as typeof fetch;
    await expect(shortenUrl("u", fetchImpl)).resolves.toEqual({ status: "signed-out" });
  });

  it("reports unavailable when there is no API (localhost)", async () => {
    const notFound = (async () => html(404)) as unknown as typeof fetch;
    await expect(shortenUrl("u", notFound)).resolves.toEqual({ status: "unavailable" });
    const offline = (async () => {
      throw new TypeError("network");
    }) as unknown as typeof fetch;
    await expect(shortenUrl("u", offline)).resolves.toEqual({ status: "unavailable" });
  });

  it("surfaces the API error message", async () => {
    const fetchImpl = (async (url: string) =>
      url === "/api/auth/me"
        ? json(200, { csrf_token: "tok" })
        : json(400, { error: { code: "invalid_url", message: "URL points at this service" } })) as unknown as typeof fetch;
    await expect(shortenUrl("u", fetchImpl)).resolves.toEqual({
      status: "error",
      message: "URL points at this service",
    });
  });
});
