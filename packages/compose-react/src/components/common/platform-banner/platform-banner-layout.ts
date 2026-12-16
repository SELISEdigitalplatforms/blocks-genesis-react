import { create } from "zustand";

/**
 * While the banner stack shows, it sits at the top of the page in normal flow, so the genesis-os elements that
 * assume they own the full viewport are moved down or shortened by its height. Same rules as the OS console's
 * `platform-banner-stack.css`, unlayered so they win over the Tailwind utilities they adjust:
 * - the console header (`fixed left-0 right-0 top-0`) starts below the stack. Matched on all four classes so the
 *   toast viewport (`fixed top-0 … sm:top-auto`) is left alone;
 * - the dashboard column and the desktop sidebar (`h-screen`) fit under it.
 * The package ships no CSS file, so the rules go into one `<style>` element made with `document.createElement`,
 * which the apps' CSP nonce script stamps like any other.
 */
export const PLATFORM_BANNER_LAYOUT_RULES = [
  "html[data-platform-banners] .fixed.left-0.right-0.top-0 { top: var(--platform-banner-height, 0px); }",
  "html[data-platform-banners] .h-screen { height: calc(100vh - var(--platform-banner-height, 0px)); }",
].join("\n");

export const PLATFORM_BANNER_HEIGHT_VAR = "--platform-banner-height";

/** Whether the stack shows right now: the right side panel moves its top below it. */
export const usePlatformBannerLayoutStore = create<{ shown: boolean }>()(
  () => ({ shown: false }),
);

/**
 * Publishes the stack's height while it shows: `data-platform-banners` and `--platform-banner-height` on `<html>`,
 * the one `<style data-platform-banners>` in `document.head`, and the store above. Returns the undo.
 */
export function showPlatformBannerLayout(stack: HTMLElement): () => void {
  const root = document.documentElement;
  const update = () =>
    root.style.setProperty(
      PLATFORM_BANNER_HEIGHT_VAR,
      `${stack.getBoundingClientRect().height}px`,
    );
  update();
  root.dataset.platformBanners = "";

  const style = document.createElement("style");
  style.dataset.platformBanners = "";
  style.textContent = PLATFORM_BANNER_LAYOUT_RULES;
  document.head
    .querySelectorAll("style[data-platform-banners]")
    .forEach((stale) => stale.remove());
  document.head.appendChild(style);
  usePlatformBannerLayoutStore.setState({ shown: true });

  const observer =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
  observer?.observe(stack);

  return () => {
    observer?.disconnect();
    style.remove();
    delete root.dataset.platformBanners;
    root.style.removeProperty(PLATFORM_BANNER_HEIGHT_VAR);
    usePlatformBannerLayoutStore.setState({ shown: false });
  };
}
