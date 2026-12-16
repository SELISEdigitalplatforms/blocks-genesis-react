import type { ComponentType } from "react";
import { platformBannerMarkdownChunk } from "./platform-banner-markdown-chunk";
import type { IPlatformBannerDetails } from "./platform-banner.types";

export interface IPlatformBannerDialogChunkProps {
  details: Pick<IPlatformBannerDetails, "title" | "content">;
  onClose: () => void;
}

/**
 * The details window's own chunk, fetched when the first window opens together with the Markdown renderer's, so
 * both stay out of the code an app loads up front and the window shows its content as soon as it opens. An
 * object, so tests can replace `load`.
 */
export const platformBannerDialogChunk = {
  load: (): Promise<{
    default: ComponentType<IPlatformBannerDialogChunkProps>;
  }> =>
    Promise.all([
      import("./platform-banner-dialog"),
      platformBannerMarkdownChunk.load(),
    ]).then(([dialog]) => dialog),
};
