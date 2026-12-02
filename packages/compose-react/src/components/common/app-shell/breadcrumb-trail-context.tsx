import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  BreadcrumbTrailContext,
  type TrailCrumb,
} from "./use-breadcrumb-trail";

/**
 * Lets a page append dynamic crumbs to the trail the top bar derives from the navigation model.
 * Entries are keyed per publisher, so an unmounting page withdraws only its own. `AppShell`
 * mounts one; mount your own only for a page rendered outside it.
 */
export function BreadcrumbTrailProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Record<string, TrailCrumb[]>>({});

  const publish = useCallback((key: string, crumbs: TrailCrumb[]) => {
    setEntries((prev) => ({ ...prev, [key]: crumbs }));
  }, []);

  const retract = useCallback((key: string) => {
    setEntries((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ trail: Object.values(entries).flat(), publish, retract }),
    [entries, publish, retract],
  );

  return (
    <BreadcrumbTrailContext.Provider value={value}>
      {children}
    </BreadcrumbTrailContext.Provider>
  );
}
