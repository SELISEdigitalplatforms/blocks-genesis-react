import { cn } from "@/lib/utils";

/** Where the shell's logo and first breadcrumb lead: the console. */
export const CONSOLE_PATH = "/app/console";

/**
 * For a {@link SortableEntry} taller than a row: while it's dragged, show only its first child
 * (the heading) and hide any open group's content. A tall block measured whole drops well past
 * where it's let go; folded, it moves like one row and unfolds where it lands.
 */
export const FOLD_WHILE_DRAGGING = cn(
  "[&[data-dragging]>*:not(:first-child)]:hidden",
  "[&[data-dragging]_[data-group-content]]:hidden",
);
