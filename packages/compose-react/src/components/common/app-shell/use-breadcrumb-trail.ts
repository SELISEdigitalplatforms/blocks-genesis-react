import { createContext, useContext, useEffect, useId } from "react";

/** A crumb a page appends after the active nav item (a record's name, a trace id). */
export type TrailCrumb = { label: string; href?: string };

export type BreadcrumbTrailContextValue = {
  trail: TrailCrumb[];
  publish: (key: string, crumbs: TrailCrumb[]) => void;
  retract: (key: string) => void;
};

export const BreadcrumbTrailContext =
  createContext<BreadcrumbTrailContextValue | null>(null);

/** The appended crumbs. `[]` outside a provider. */
export function useBreadcrumbTrail(): TrailCrumb[] {
  return useContext(BreadcrumbTrailContext)?.trail ?? [];
}

/**
 * Appends crumbs for the current page: `useSetBreadcrumbTrail([{ label: user.name }])`, or with
 * an explicit key, `useSetBreadcrumbTrail("user-detail", crumbs)`, when two publishers on one page
 * need a stable order. Safe outside a provider (does nothing). Pass `[]` while data loads.
 */
export function useSetBreadcrumbTrail(crumbs: TrailCrumb[]): void;
export function useSetBreadcrumbTrail(key: string, crumbs: TrailCrumb[]): void;
export function useSetBreadcrumbTrail(
  keyOrCrumbs: string | TrailCrumb[],
  maybeCrumbs?: TrailCrumb[],
): void {
  const generatedKey = useId();
  const key = typeof keyOrCrumbs === "string" ? keyOrCrumbs : generatedKey;
  const crumbs =
    typeof keyOrCrumbs === "string" ? (maybeCrumbs ?? []) : keyOrCrumbs;
  const context = useContext(BreadcrumbTrailContext);
  const publish = context?.publish;
  const retract = context?.retract;
  // Callers pass an array literal, so compare by value rather than identity.
  const serialized = JSON.stringify(crumbs);

  useEffect(() => {
    if (!publish || !retract) return;
    publish(key, JSON.parse(serialized) as TrailCrumb[]);
    return () => retract(key);
  }, [key, serialized, publish, retract]);
}
