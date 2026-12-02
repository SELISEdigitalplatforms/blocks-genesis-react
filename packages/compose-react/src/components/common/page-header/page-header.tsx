import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

export type PageHeaderProps = {
  title: string;
  /** One muted line under the title. Blocks apps pass the menu entry's `desc`. */
  description?: ReactNode;
  className?: string;
  /** Buttons on the right (wrapping under the title on narrow screens). */
  actions?: ReactNode;
  /** Beside the title, e.g. a count badge. */
  titleSuffix?: ReactNode;
  /** Replaces `actions` with a full toolbar (search, filters, a primary action). */
  toolbar?: ReactNode;
  toolbarRef?: Ref<HTMLDivElement>;
};

/**
 * The header every Blocks page starts with: an h1 (20px, 24px from `sm`), one muted line, and
 * optionally a title suffix and actions or a toolbar on the right.
 */
export function PageHeader({
  title,
  description,
  className,
  actions,
  titleSuffix,
  toolbarRef,
  toolbar,
}: PageHeaderProps) {
  const heading = (
    <>
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-[hsl(var(--high-emphasis))] sm:text-2xl">
          {title}
        </h1>
        {titleSuffix}
      </div>
      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : null}
    </>
  );

  if (toolbarRef || toolbar || actions) {
    return (
      <header
        className={cn(
          "mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6 sm:gap-4",
          className,
        )}
      >
        <div className="min-w-0 flex-1 basis-64 space-y-1">{heading}</div>
        <div
          ref={toolbarRef}
          className="ml-auto w-full min-w-0 max-w-full sm:w-auto"
        >
          {toolbar ?? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {actions}
            </div>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className={cn("mb-4 space-y-1 sm:mb-6", className)}>
      {heading}
    </header>
  );
}
