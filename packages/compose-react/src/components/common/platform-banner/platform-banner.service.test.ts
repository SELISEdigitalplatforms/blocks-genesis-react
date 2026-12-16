import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/auth.store";
import {
  GET_ACTIVE_TIMEOUT_MS,
  PlatformBannersUnavailableError,
  getActivePlatformBanners,
} from "./platform-banner.service";

const banner = {
  id: "a1",
  version: 3,
  type: "Warning",
  message: "Planned work",
  isClosable: true,
  details: null,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

/** A fetch that never answers, but rejects as the browser does when its signal aborts. */
const hangingFetch = () =>
  vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        const aborted = () =>
          reject(new DOMException("The operation was aborted.", "AbortError"));
        if (init?.signal?.aborted) aborted();
        init?.signal?.addEventListener("abort", aborted);
      }),
  );

describe("getActivePlatformBanners (§6.2)", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("asks the OS host for the app's banners with the blocks key and cookies (H1)", async () => {
    fetchMock.mockResolvedValue(
      json({ isSuccess: true, errors: {}, banners: [banner] }),
    );
    await expect(getActivePlatformBanners("blocks-release")).resolves.toEqual([
      banner,
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      "https://test.local/api/os/PlatformBanners/GetActive?service=blocks-release",
    );
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("include");
    expect(new Headers(init.headers).get("X-Blocks-Key")).toBe(
      "https://test.local",
    );
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("URL-encodes the service (§6.8)", async () => {
    fetchMock.mockResolvedValue(json({ isSuccess: true, banners: [] }));
    await getActivePlatformBanners("a b&c=d");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://test.local/api/os/PlatformBanners/GetActive?service=a%20b%26c%3Dd",
    );
  });

  it("never refreshes the token or signs out on 401 (C3, A2)", async () => {
    useAuthStore.setState({ isAuthenticated: true });
    const href = window.location.href;
    fetchMock.mockResolvedValue(json({ errors: {} }, 401));
    await expect(
      getActivePlatformBanners("blocks-release"),
    ).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("/oidc/token")),
    ).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(window.location.href).toBe(href);
  });

  it.each([
    [
      "400 unknown service",
      () => json({ errors: { Service: "unknown" } }, 400),
    ],
    ["403", () => json({}, 403)],
    ["404", () => json({}, 404)],
    ["500", () => json({}, 500)],
    [
      "an HTML page",
      () =>
        new Response("<html></html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
    ],
  ])("fails on %s (C4)", async (_case, response) => {
    fetchMock.mockResolvedValue(response());
    await expect(
      getActivePlatformBanners("blocks-release"),
    ).rejects.toBeTruthy();
  });

  it.each([
    ["isSuccess false", { isSuccess: false, banners: [banner] }],
    ["isSuccess missing", { banners: [banner] }],
    ["banners missing", { isSuccess: true }],
    ["banners null", { isSuccess: true, banners: null }],
    ["banners not an array", { isSuccess: true, banners: { a1: banner } }],
  ])("treats %s as a failure (C4)", async (_case, body) => {
    fetchMock.mockResolvedValue(json(body));
    await expect(
      getActivePlatformBanners("blocks-release"),
    ).rejects.toBeInstanceOf(PlatformBannersUnavailableError);
  });

  it("fails on a network error (C4)", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(
      getActivePlatformBanners("blocks-release"),
    ).rejects.toBeTruthy();
  });

  it("aborts a request that has not answered within 5 s (C5)", async () => {
    vi.useFakeTimers();
    const hanging = hangingFetch();
    vi.stubGlobal("fetch", hanging);
    const result = getActivePlatformBanners("blocks-release");
    const settled = vi.fn();
    result.then(settled, settled);
    await vi.advanceTimersByTimeAsync(GET_ACTIVE_TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).rejects.toBeTruthy();
    const init = hanging.mock.calls[0]?.[1];
    expect(init?.signal?.aborted).toBe(true);
  });

  it("aborts when the query is cancelled", async () => {
    const hanging = hangingFetch();
    vi.stubGlobal("fetch", hanging);
    const cancel = new AbortController();
    const result = getActivePlatformBanners("blocks-release", cancel.signal);
    cancel.abort();
    await expect(result).rejects.toBeTruthy();
    expect(hanging.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it("aborts at once when the query was cancelled before it started", async () => {
    const hanging = hangingFetch();
    vi.stubGlobal("fetch", hanging);
    const cancel = new AbortController();
    cancel.abort();
    await expect(
      getActivePlatformBanners("blocks-release", cancel.signal),
    ).rejects.toBeTruthy();
    expect(hanging.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it("describes a non-success answer as an answered request", () => {
    const error = new PlatformBannersUnavailableError();
    expect(error.status).toBe(200);
    expect(error.name).toBe("PlatformBannersUnavailableError");
  });
});
