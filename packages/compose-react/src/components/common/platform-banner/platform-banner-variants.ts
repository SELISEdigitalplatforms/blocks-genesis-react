import type { PlatformBannerType } from "./platform-banner.types";

/**
 * The strip and note-box colours, the same classes as the OS console's banner variants. A palette map, not a
 * shared token: genesis has no info token and no banner component, and the look must match the OS console.
 */
export type PlatformBannerVariant =
  "info" | "warning" | "destructive" | "success";

export const PLATFORM_BANNER_VARIANTS: Record<
  PlatformBannerType,
  PlatformBannerVariant
> = {
  Info: "info",
  Warning: "warning",
  Critical: "destructive",
  Success: "success",
};

/** Border, background and text colours of each variant, light and dark. */
export const platformBannerVariantClasses: Record<
  PlatformBannerVariant,
  string
> = {
  warning:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200",
  info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-200",
  destructive:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-200",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-200",
};

/** Icon colour of each variant. */
export const platformBannerIconClasses: Record<PlatformBannerVariant, string> =
  {
    warning: "text-amber-600 dark:text-amber-500",
    info: "text-blue-600 dark:text-blue-500",
    destructive: "text-red-600 dark:text-red-500",
    success: "text-emerald-600 dark:text-emerald-500",
  };
