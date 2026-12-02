import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { withVisibleOrder } from "@/lib/nav/sidebar-layout";

/**
 * What is saved of the sidebar layout, in this browser and (through an optional
 * `SidebarPreferencesAdapter`) on a server. The sidebar calls favourites "Pinned"; the field keeps
 * its first name so layouts already saved by Blocks One still load.
 */
export type SidebarLayout = {
  /** Pinned pages (`favoriteKey`), in the order listed. */
  favorites: string[];
  /** App block ids (their separators') in the person's order; empty means the default. */
  appOrder: string[];
};

export type SidebarLayoutState = SidebarLayout & {
  /**
   * Whose layout this browser's copy is (the IAM user's `sub`), so a copy left by someone who
   * signed out here is never taken for the next person's.
   */
  owner?: string;
  /** App blocks folded to their heading. Browser-only: never synced. */
  collapsedApps: string[];
  toggleAppCollapsed: (appId: string) => void;
  /** Pinned folded to its heading; browser-only, like `collapsedApps`. */
  pinnedCollapsed: boolean;
  togglePinnedCollapsed: () => void;
  toggleFavorite: (key: string) => void;
  /** Puts the pins on screen in this order (after a drag); hidden ones keep their place. */
  reorderFavorites: (visible: string[]) => void;
  /** Puts the app blocks on screen in this order (after a drag). */
  reorderApps: (visible: string[]) => void;
  /** Puts the app blocks back in their default order. Pins are kept. */
  resetOrder: () => void;
};

/** The localStorage key. Shared with Blocks One, so a person's layout carries over. */
export const SIDEBAR_LAYOUT_STORAGE_KEY = "console-sidebar-layout";

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

/** The synced part of a layout, as a stable string (for comparing and for servers that store text). */
export const serializeSidebarLayout = ({
  favorites,
  appOrder,
}: SidebarLayout) => JSON.stringify({ favorites, appOrder });

/**
 * A layout from a server or a string, or null when there's none or it isn't one (a newer shape,
 * a bad write). Accepts the parsed object or its JSON text.
 */
export function parseSidebarLayout(saved: unknown): SidebarLayout | null {
  let value = saved;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || value === null) return null;
  const { favorites, appOrder } = value as Record<string, unknown>;
  return isStringList(favorites) && isStringList(appOrder)
    ? { favorites, appOrder }
    : null;
}

/**
 * The person's sidebar layout: their pins and where each embedded app's block sits, the same in
 * every project. Persisted in localStorage (`console-sidebar-layout`, v1);
 * `useSidebarPreferencesSync` keeps it on a server when given an adapter.
 */
export const useSidebarLayoutStore = create<SidebarLayoutState>()(
  persist(
    (set) => ({
      favorites: [],
      appOrder: [],
      collapsedApps: [],
      pinnedCollapsed: false,
      togglePinnedCollapsed: () =>
        set(({ pinnedCollapsed }) => ({ pinnedCollapsed: !pinnedCollapsed })),
      toggleAppCollapsed: (appId) =>
        set(({ collapsedApps }) => ({
          collapsedApps: collapsedApps.includes(appId)
            ? collapsedApps.filter((entry) => entry !== appId)
            : [...collapsedApps, appId],
        })),
      toggleFavorite: (key) =>
        set(({ favorites }) => ({
          favorites: favorites.includes(key)
            ? favorites.filter((entry) => entry !== key)
            : [...favorites, key],
        })),
      reorderFavorites: (visible) =>
        set(({ favorites }) => ({
          favorites: withVisibleOrder(favorites, visible),
        })),
      reorderApps: (visible) =>
        set(({ appOrder }) => ({
          appOrder: withVisibleOrder(appOrder, visible),
        })),
      resetOrder: () => set({ appOrder: [] }),
    }),
    {
      name: SIDEBAR_LAYOUT_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({
        favorites,
        appOrder,
        owner,
        collapsedApps,
        pinnedCollapsed,
      }) => ({
        favorites,
        appOrder,
        owner,
        collapsedApps,
        pinnedCollapsed,
      }),
    },
  ),
);
