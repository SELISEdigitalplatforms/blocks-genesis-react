import { useEffect, useRef } from "react";
import { useAuthStore } from "@/store/auth.store";
import {
  parseSidebarLayout,
  serializeSidebarLayout,
  useSidebarLayoutStore,
  type SidebarLayout,
} from "@/store/sidebar-layout.store";

/**
 * Where a host keeps the sidebar layout (pins and app order) on its server, so it follows the user
 * across browsers. Genesis knows no endpoint: Blocks One's, for example, is
 * `/api/UserPreference/{Get,Save}?key=sidebar-layout` on blocks-os.
 */
export type SidebarPreferencesAdapter = {
  /** The saved layout, or null when there is none yet. A rejection keeps the local copy in charge. */
  load: () => Promise<SidebarLayout | null>;
  save: (value: SidebarLayout) => Promise<void>;
};

/** Clicks through several moves land as one save. */
export const SIDEBAR_PREFERENCES_SAVE_DELAY_MS = 500;

const EMPTY_LAYOUT = serializeSidebarLayout({ favorites: [], appOrder: [] });

const toLayout = (serialized: string) =>
  JSON.parse(serialized) as SidebarLayout;

/**
 * Ties the sidebar layout to the signed-in user and, with an adapter, keeps it on the server.
 *
 * Always: a browser copy left by another user is wiped, then the copy is tagged as this user's.
 * With an adapter: the saved layout is loaded and wins over the browser's copy. With nothing saved
 * yet, the copy is uploaded once (it is this user's, or from before layouts had owners). After
 * that, every change saves shortly after the last click, and a pending save is flushed on unmount.
 * A failed load or save leaves the browser's copy in charge; the next change tries again.
 * Without an adapter the layout stays in this browser.
 */
export function useSidebarPreferencesSync(adapter?: SidebarPreferencesAdapter) {
  const userId = useAuthStore((state) =>
    state.isAuthenticated ? state.user?.sub : undefined,
  );
  // The latest adapter, so a host passing an inline object doesn't restart the sync every render.
  const adapterRef = useRef(adapter);
  useEffect(() => {
    adapterRef.current = adapter;
  }, [adapter]);
  const hasAdapter = Boolean(adapter);

  useEffect(() => {
    if (userId === undefined || userId === null || userId === "") return;
    const user = String(userId);
    const store = useSidebarLayoutStore;

    const { owner } = store.getState();
    if (owner && owner !== user) {
      store.setState({
        favorites: [],
        appOrder: [],
        collapsedApps: [],
        pinnedCollapsed: false,
      });
    }
    store.setState({ owner: user });

    if (!hasAdapter) return;

    let cancelled = false;
    // What the server holds as far as we know; null until the first load settles.
    let synced: string | null = null;
    let pending: ReturnType<typeof setTimeout> | undefined;

    const current = () => serializeSidebarLayout(store.getState());
    const save = (layout: string) => {
      const target = adapterRef.current;
      if (!target) return Promise.resolve();
      return target.save(toLayout(layout)).then(
        () => {
          synced = layout;
        },
        () => undefined,
      );
    };

    const load = adapterRef.current?.load() ?? Promise.resolve(null);
    load
      .then(
        async (saved) => {
          if (cancelled) return;
          const layout = parseSidebarLayout(saved);
          if (layout) {
            store.setState(layout);
            synced = serializeSidebarLayout(layout);
            return;
          }
          const local = current();
          synced = EMPTY_LAYOUT;
          if (local !== EMPTY_LAYOUT) await save(local);
        },
        () => {
          // Unreachable: keep the browser's copy, and let the next change try a save.
          if (!cancelled) synced = EMPTY_LAYOUT;
        },
      )
      .catch(() => undefined);

    const unsubscribe = store.subscribe(() => {
      if (synced === null) return;
      const layout = current();
      clearTimeout(pending);
      if (layout === synced) return;
      pending = setTimeout(() => {
        pending = undefined;
        void save(layout);
      }, SIDEBAR_PREFERENCES_SAVE_DELAY_MS);
    });

    return () => {
      cancelled = true;
      unsubscribe();
      // Leaving (sign-out, a shell swap) mid-wait would drop the last change; send it now.
      if (pending) {
        clearTimeout(pending);
        void save(current());
      }
    };
  }, [userId, hasAdapter]);
}
