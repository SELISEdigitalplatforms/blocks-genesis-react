/**
 * The Markdown renderer's chunk (`react-markdown`, `remark-gfm`). An object, so the details window's loader can
 * fetch it together with the window, and tests can replace `load`.
 */
export const platformBannerMarkdownChunk = {
  load: () => import("./platform-banner-markdown-content"),
};
