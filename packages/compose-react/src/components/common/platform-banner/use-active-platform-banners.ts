import { useQuery, type Query } from "@tanstack/react-query";
import { useBlocksAppConfigStore } from "@/hooks/use-blocks-app-config-store";
import { useAuthStore } from "@/store/auth.store";
import { useImpersonateStore } from "@/store/impersonate.store";
import { getActivePlatformBanners } from "./platform-banner.service";
import type { IPlatformBanner } from "./platform-banner.types";

/**
 * The OS console's key: banners are the same for every tenant, and OS exempts the "platform-banners" prefix from
 * its tenant-scoped cache, so a project switch neither refetches nor cancels this query.
 */
export const activePlatformBannersKey = (service: string) =>
  ["platform-banners", "active", service] as const;

export const BANNERS_STALE_MS = 60_000;
export const BANNERS_REFRESH_MS = 5 * 60_000;

/**
 * A focus refresh only when the last request, answered or failed, is at least a minute old. `staleTime` alone
 * would let every focus after a failure send another request.
 */
export const shouldRefetchBannersOnFocus = (query: Query<IPlatformBanner[]>) =>
  Date.now() -
    Math.max(query.state.dataUpdatedAt, query.state.errorUpdatedAt) >=
  BANNERS_STALE_MS;

/**
 * True while the app turned banners on (`config.platformBanners`), the user is signed in, the session status has
 * answered and this window still holds the shared session. `isAuthenticated` alone is persisted and can be stale
 * when a page loads, so the banner request waits for the session status.
 */
export function usePlatformBannersActive() {
  const optedIn = useBlocksAppConfigStore(
    (state) => state.config.platformBanners === true,
  );
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useImpersonateStore((state) => state.isInitialized);
  const attached = useImpersonateStore(
    (state) => state.detachedReason === null,
  );
  return optedIn && isAuthenticated && isInitialized && attached;
}

/**
 * The live platform banners of this app (`config.name`): on load, on focus (at most once a minute) and every
 * 5 minutes while the tab is visible. Failures are never shown and never retried at once; the query keeps its last
 * good data. Uses the app's QueryClient.
 */
export function useActivePlatformBanners() {
  const service = useBlocksAppConfigStore((state) => state.config.name);
  const enabled = usePlatformBannersActive();
  return useQuery({
    queryKey: activePlatformBannersKey(service),
    queryFn: ({ signal }) => getActivePlatformBanners(service, signal),
    enabled,
    staleTime: BANNERS_STALE_MS,
    refetchOnWindowFocus: shouldRefetchBannersOnFocus,
    refetchOnReconnect: false,
    refetchInterval: BANNERS_REFRESH_MS,
    refetchIntervalInBackground: false,
    retry: false,
  });
}
