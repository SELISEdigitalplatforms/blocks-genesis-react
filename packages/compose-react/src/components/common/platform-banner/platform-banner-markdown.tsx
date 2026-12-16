import { Suspense, lazy, useState } from "react";
import { cn } from "@/lib/utils";
import { platformBannerMarkdownChunk } from "./platform-banner-markdown-chunk";

/**
 * A banner's details content: Markdown with GitHub's extras and note boxes. Raw HTML is shown as text, only
 * http(s) and mailto links work and open in a new tab, and images are not loaded. The renderer is fetched on first
 * use, so importing this component never loads `react-markdown` up front; until it arrives nothing is shown. The OS
 * admin's editor preview and the users' window both use this component.
 */
export function PlatformBannerMarkdown({
  content,
  className,
}: Readonly<{ content: string; className?: string }>) {
  // Per mount: React keeps a failed import for good, so the next window tries again with a new one.
  const [Content] = useState(() =>
    lazy(() => platformBannerMarkdownChunk.load()),
  );
  return (
    <div className={cn("space-y-2 text-sm leading-6", className)}>
      <Suspense fallback={null}>
        <Content content={content} />
      </Suspense>
    </div>
  );
}
