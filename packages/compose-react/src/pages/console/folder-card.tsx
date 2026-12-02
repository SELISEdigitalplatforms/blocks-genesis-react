import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type FolderCardProps = {
  /** The card content, rendered directly on the folder surface. */
  children: ReactNode;
  className?: string;
};

const TAB_HEIGHT = 18;
// Rounded tab flows into the body, overlapping it slightly to avoid a visible seam.
const TAB_PATH =
  "M0.5 18.5V7.5A7 7 0 0 1 7.5 0.5H100C108 0.5 110 18.5 120 18.5";

/**
 * One continuous folder surface: the tab and body use the same card fill.
 * The wrapped card contributes content only, without a border, ring or panel offset.
 */
export function FolderCard({ children, className }: FolderCardProps) {
  return (
    <div
      className={cn(
        "group/folder relative isolate flex h-full min-w-0 flex-col pt-[18px]",
        "[&>:last-child]:relative [&>:last-child]:flex-1 [&>:last-child]:border-0 [&>:last-child]:bg-transparent [&>:last-child]:shadow-none",
        className,
      )}
    >
      {/* The body and overlapping tab form one uninterrupted surface. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 top-[18px] rounded-sm rounded-tl-none bg-card"
      />
      <svg
        aria-hidden="true"
        viewBox={`0 0 124 ${TAB_HEIGHT + 1}`}
        className="absolute left-0 top-0 z-[1] h-[19px] w-[124px] overflow-visible"
      >
        <path d={`${TAB_PATH}V20H0.5Z`} className="fill-card" />
      </svg>
      {children}
    </div>
  );
}
