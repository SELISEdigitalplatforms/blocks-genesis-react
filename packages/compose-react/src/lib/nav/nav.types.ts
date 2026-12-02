import { type LucideIcon } from "lucide-react";
import { type MenuItem } from "@/types/menu.types";

/**
 * An embedded app's block of the sidebar. `id` is the separator that starts it, which stays put
 * when the app's display name changes, so it keys what a person saves about the block (its
 * position, their pins in it).
 */
export type NavApp = { id: string; name: string };

/**
 * One labelled, collapsible group in the sidebar.
 *
 * Sections are derived from the flat `Menu[]` by `groupMenus`, not authored directly: the flat
 * list stays the single source of truth, because routers and access grants key off its ids.
 */
export type NavSection = {
  id: string;
  /** Absent for a run of items that precedes any labelled separator. */
  label?: string;
  icon?: LucideIcon;
  defaultOpen: boolean;
  items: MenuItem[];
  /** The embedded app this section comes from, when it comes from one. */
  app?: NavApp;
};

/** One embedded app's run of sections, as the sidebar shows it under the app's heading. */
export type AppBlock = { app: NavApp; sections: NavSection[] };

/**
 * A pinned page, resolved against the sections on screen. Only single pages are pinned; a group
 * or an app stays in its app's block.
 */
export type FavoriteEntry = { key: string; app: NavApp; item: MenuItem };
