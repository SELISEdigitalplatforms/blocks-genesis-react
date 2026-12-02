import { type MenuItem } from "@/types/menu.types";
import {
  type AppBlock,
  type FavoriteEntry,
  type NavApp,
  type NavSection,
} from "./nav.types";

/**
 * What a pin is saved as. Page ids repeat across apps ("settings", "usage"), so it is the app's
 * block plus the page; neither carries the project, so a pin follows the person from one project
 * to the next.
 */
export const favoriteKey = (app: NavApp, item: MenuItem) =>
  `${app.id}/${item.id}`;

/**
 * Splits the sidebar into what precedes the apps (Overview) and the apps' blocks, putting the
 * blocks in the person's saved order. Apps they haven't placed (one added since they last
 * reordered) keep their default order, after the ones they have.
 */
export function arrangeSections(
  sections: NavSection[],
  appOrder: string[],
): { leading: NavSection[]; apps: AppBlock[] } {
  const leading: NavSection[] = [];
  const apps: AppBlock[] = [];

  for (const section of sections) {
    const sectionApp = section.app;
    if (!sectionApp) {
      leading.push(section);
      continue;
    }
    const block = apps.find((candidate) => candidate.app.id === sectionApp.id);
    if (block) block.sections.push(section);
    else apps.push({ app: sectionApp, sections: [section] });
  }

  const rank = (block: AppBlock, index: number) => {
    const saved = appOrder.indexOf(block.app.id);
    return saved === -1 ? appOrder.length + index : saved;
  };
  const ranked = apps.map((block, index) => ({
    block,
    rank: rank(block, index),
  }));
  ranked.sort((a, b) => a.rank - b.rank);

  return { leading, apps: ranked.map(({ block }) => block) };
}

/**
 * The pinned pages that are on screen, in the person's order. Saved keys that aren't a page here
 * are skipped: a page this project hides, or a group pinned before only pages could be.
 */
export function favoriteEntries(
  apps: AppBlock[],
  favorites: string[],
): FavoriteEntry[] {
  const byKey = new Map<string, FavoriteEntry>();
  for (const { app, sections } of apps) {
    for (const section of sections) {
      for (const item of section.items) {
        const key = favoriteKey(app, item);
        if (!byKey.has(key)) byKey.set(key, { key, app, item });
      }
    }
  }
  return favorites.flatMap((key) => {
    const entry = byKey.get(key);
    return entry ? [entry] : [];
  });
}

/**
 * A saved order after the person rearranged what's on screen: the `visible` entries in their new
 * order, then the saved entries this sidebar doesn't show, so those keep their place.
 */
export function withVisibleOrder(saved: string[], visible: string[]): string[] {
  return [...visible, ...saved.filter((entry) => !visible.includes(entry))];
}

/** `ids` with `active` moved to where `over` is, as a drop leaves them. */
export function moveTo(ids: string[], active: string, over: string): string[] {
  const from = ids.indexOf(active);
  const to = ids.indexOf(over);
  if (from === -1 || to === -1 || from === to) return ids;
  const moved = [...ids];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved;
}

/**
 * An app's sections with its pinned pages taken out. A pin moves a page to Pinned rather than
 * copying it; sections left with no pages go too, so no empty group header stays behind.
 */
export function withoutPinned(
  sections: NavSection[],
  app: NavApp,
  pins: Set<string>,
): NavSection[] {
  return sections.flatMap((section) => {
    const items = section.items.filter(
      (item) => !pins.has(favoriteKey(app, item)),
    );
    return items.length > 0 ? [{ ...section, items }] : [];
  });
}

/**
 * The nav item whose path is the longest prefix of `pathname`, with its section. Prefix matching on
 * purpose: menu paths are singular (`/app/iam/user`) so a detail route (`/app/iam/user-detail/7`)
 * keeps its list entry active.
 */
export function findActiveItem(
  sections: NavSection[],
  pathname: string,
): { section: NavSection; item: MenuItem } | null {
  let best: { section: NavSection; item: MenuItem } | null = null;
  for (const section of sections) {
    for (const item of section.items) {
      if (!pathname.startsWith(item.path)) continue;
      if (!best || item.path.length > best.item.path.length) {
        best = { section, item };
      }
    }
  }
  return best;
}
