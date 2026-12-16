import { HttpClient } from "@/lib/http/client";
import { getRuntimeEnv } from "@/lib/runtime-env";
import type { IPlatformBanner } from "./platform-banner.types";

/** The live banners of one app, for any signed-in user. At most 3, in the admins' order. */
export const PLATFORM_BANNERS_ACTIVE_ENDPOINT =
  "/api/os/PlatformBanners/GetActive";

/** A call that has not answered by then is aborted; the next scheduled refresh tries again. */
export const GET_ACTIVE_TIMEOUT_MS = 5_000;

interface IGetActivePlatformBannersResponse {
  isSuccess?: boolean;
  banners?: IPlatformBanner[] | null;
}

/**
 * The OS host, always: never `projectBaseUrl`, `logicClient` or the merged-area fallback, which can point at the
 * Logic host. The token is never refreshed from here (`skipTokenRotation` on every call), so a 401 can neither
 * sign anyone out nor redirect; `autoRedirectOnAuthFailure: false` keeps it that way should that ever change.
 */
const platformBannerClient = new HttpClient({
  // Unset: "" and the request goes to the app's own origin, whose answer counts as a failure.
  baseURL: () => getRuntimeEnv("BLOCKS_OS_BASE_URL"),
  blocksKey: () => getRuntimeEnv("BLOCKS_X_BLOCKS_KEY"),
  autoRedirectOnAuthFailure: false,
});

/**
 * A 200 answer that is not a success. It carries a status like the http client's errors, so error reporting treats
 * it as an answered request rather than a crash.
 */
export class PlatformBannersUnavailableError extends Error {
  readonly status = 200;

  constructor() {
    super("GetActive did not answer with banners.");
    this.name = "PlatformBannersUnavailableError";
  }
}

/**
 * The live banners of `service` (the app's `config.name`). Aborted when `signal` aborts (the query was cancelled)
 * or after `GET_ACTIVE_TIMEOUT_MS`, whichever comes first.
 */
export async function getActivePlatformBanners(
  service: string,
  signal?: AbortSignal,
): Promise<IPlatformBanner[]> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, GET_ACTIVE_TIMEOUT_MS);
  try {
    const response =
      await platformBannerClient.get<IGetActivePlatformBannersResponse>(
        `${PLATFORM_BANNERS_ACTIVE_ENDPOINT}?service=${encodeURIComponent(service)}`,
        undefined,
        { skipTokenRotation: true, signal: controller.signal },
      );
    if (response?.isSuccess !== true || !Array.isArray(response.banners)) {
      throw new PlatformBannersUnavailableError();
    }
    return response.banners;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
