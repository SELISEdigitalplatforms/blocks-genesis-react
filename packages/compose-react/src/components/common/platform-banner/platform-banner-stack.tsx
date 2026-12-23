import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useT } from "@/i18n/use-t";
// Direct imports only (no barrel file), so the window and its Markdown view stay in their own chunk.
import { PlatformBannerStrip } from "./platform-banner-strip";
import { platformBannerDialogChunk } from "./platform-banner-dialog-chunk";
import { showPlatformBannerLayout } from "./platform-banner-layout";
import {
  isBannerClosed,
  msUntilBannerReopens,
  rememberBannerAutoOpened,
  rememberBannerClosed,
  wasBannerAutoOpened,
} from "./platform-banner-storage";
import type { IPlatformBanner } from "./platform-banner.types";
import {
  useActivePlatformBanners,
  usePlatformBannersActive,
} from "./use-active-platform-banners";

/** The client shows at most this many banners, even if more come back. */
export const MAX_PLATFORM_BANNERS = 3;

/** Browsers fire a timeout longer than this at once; 30 days, the longest reopen time, is longer. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/** A fresh lazy component. React keeps a failed import for good, so a failure needs a new one to try again. */
const lazyDialog = () => lazy(() => platformBannerDialogChunk.load());

/** Renders nothing once its children threw, and tells the parent. */
class SilentBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The first 3 banners, without the closable ones the user closed at their current version and that are not due again. */
const shownBanners = (data: IPlatformBanner[] | undefined) =>
  (data ?? [])
    .slice(0, MAX_PLATFORM_BANNERS)
    .filter((banner) => !(banner.isClosable && isBannerClosed(banner)));

const isAlert = (banner: IPlatformBanner) =>
  banner.type === "Warning" || banner.type === "Critical";

function Stack() {
  const { t } = useT("genesis.shared");
  const active = usePlatformBannersActive();
  const { data } = useActivePlatformBanners();
  // Closing writes to storage, which React cannot see; this re-renders after a close and when one is over.
  const [closeCount, recordClose] = useReducer((count: number) => count + 1, 0);
  // The open window keeps its own copy of the banner, so it stays open if the banner disappears.
  const [openBanner, setOpenBanner] = useState<IPlatformBanner | null>(null);
  const [Dialog, setDialog] = useState(lazyDialog);
  const stackRef = useRef<HTMLElement>(null);
  // The link that opened the window. The Dialog has no trigger here, so focus is returned by hand.
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const banners = active ? shownBanners(data) : [];
  const visible = banners.length > 0;

  // A closed banner with `reopenAfterHours` comes back by itself, also in a tab that stays open.
  useEffect(() => {
    const waits = (data ?? [])
      .slice(0, MAX_PLATFORM_BANNERS)
      .filter((banner) => banner.isClosable)
      .map(msUntilBannerReopens)
      .filter((ms) => ms > 0 && Number.isFinite(ms));
    if (waits.length === 0) return;
    const timer = setTimeout(recordClose, Math.min(...waits, MAX_TIMEOUT_MS));
    return () => clearTimeout(timer);
  }, [data, closeCount]);

  // Opening by itself: one window at a time, in the stack's order, once per banner version. Closing a strip never
  // adds a candidate, so the query's data, the session and the open window are all it depends on.
  useEffect(() => {
    if (openBanner || !active) return;
    const next = shownBanners(data).find(
      (banner) => banner.details?.autoOpen && !wasBannerAutoOpened(banner),
    );
    if (!next) return;
    rememberBannerAutoOpened(next);
    setOpenBanner(next);
  }, [openBanner, data, active]);

  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!visible || !stack) return;
    return showPlatformBannerLayout(stack);
  }, [visible]);

  const openFromLink = (banner: IPlatformBanner) => {
    returnFocusTo.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setOpenBanner(banner);
  };

  const closeWindow = useCallback(() => {
    const link = returnFocusTo.current;
    returnFocusTo.current = null;
    setOpenBanner(null);
    // After the Dialog's own focus handling, which runs once it has unmounted.
    if (link) setTimeout(() => link.isConnected && link.focus(), 0);
  }, []);

  const onDialogLoadError = useCallback(() => {
    returnFocusTo.current = null;
    setOpenBanner(null);
    setDialog(lazyDialog);
  }, []);

  const close = (banner: IPlatformBanner) => {
    rememberBannerClosed(banner);
    recordClose();
  };

  return (
    <>
      {visible && (
        <section
          ref={stackRef}
          aria-label={t("PLATFORM_BANNER.NOTICES")}
          className="sticky top-0 z-[45] flex flex-col"
        >
          {banners.map((banner) => (
            <div key={banner.id} role={isAlert(banner) ? "alert" : "status"}>
              <PlatformBannerStrip
                banner={banner}
                onOpenDetails={() => openFromLink(banner)}
                onClose={() => close(banner)}
              />
            </div>
          ))}
        </section>
      )}
      {active && openBanner?.details && (
        <SilentBoundary key={openBanner.id} onError={onDialogLoadError}>
          <Suspense fallback={null}>
            <Dialog details={openBanner.details} onClose={closeWindow} />
          </Suspense>
        </SilentBoundary>
      )}
    </>
  );
}

/**
 * The live platform banners at the top of every page of an app that sets `config.platformBanners`, for signed-in
 * users: up to 3 strips in the admins' order, each with its details window and close button. While a strip shows,
 * the page's fixed header and full-height layout move below it (`showPlatformBannerLayout`). `BlocksAppLayout`
 * renders it; apps never mount it themselves. Any error inside renders nothing, so banners can never break the app.
 */
export function PlatformBannerStack() {
  return (
    <SilentBoundary>
      <Stack />
    </SilentBoundary>
  );
}
