import { useMemo } from "react";
import { groupMenus } from "@/lib/nav/group-menus";
import { type NavSection } from "@/lib/nav/nav.types";
import { PROJECT_OVERVIEW_MENU_IDS } from "@/lib/project-landing";
import { type Menu, type MenuItem } from "@/types/menu.types";
import { useIsActiveMenu } from "./use-menus";

/**
 * Which half of the shared menu list to show: the project-overview pages (`project`), everything
 * else (`dashboard`), or decided by the route (`auto`: `project` on `/app/project*`).
 */
export type NavScope = "auto" | "project" | "dashboard";

export type UseNavSectionsOptions = {
  scope?: NavScope;
};

const projectOverviewMenuIds = new Set(PROJECT_OVERVIEW_MENU_IDS);

function parseBlockedMenu(): string[] {
  const blockedMenu = (import.meta.env.BLOCKS_BLOCKED_MENU as string) || "[]";
  try {
    const parsed: unknown = JSON.parse(blockedMenu);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch (error) {
    console.error("Failed to parse BLOCKS_BLOCKED_MENU:", error);
    return [];
  }
}

function isItemVisible(
  item: MenuItem,
  isProjectScope: boolean,
  blocked: string[],
): boolean {
  if (item.disabled) return false;
  if (projectOverviewMenuIds.has(item.id) !== isProjectScope) return false;
  return !blocked.includes(item.id);
}

/**
 * The sidebar's sections for a flat `Menu[]`: filtered, then grouped by `groupMenus`.
 *
 * Drops `disabled` items and the ids in the `BLOCKS_BLOCKED_MENU` env list (children too), and
 * splits the list by scope: on project routes only the project-overview ids (environments,
 * people, repositories, settings, subscription-usage) are kept, everywhere else they are removed.
 * Separators always pass; `groupMenus` drops the sections left empty.
 */
export function useNavSections(
  menus: Menu[],
  { scope = "auto" }: UseNavSectionsOptions = {},
): NavSection[] {
  const { isActivePath: isProjectRoute } = useIsActiveMenu("/app/project");
  const isProjectScope =
    scope === "project" || (scope === "auto" && isProjectRoute);

  return useMemo(() => {
    const blocked = parseBlockedMenu();

    const filtered = menus.reduce<Menu[]>((acc, menu) => {
      if (menu.type === "separator") {
        acc.push(menu);
        return acc;
      }
      if (!isItemVisible(menu, isProjectScope, blocked)) return acc;

      if (menu.children !== undefined) {
        acc.push({
          ...menu,
          children: menu.children.filter(
            (child) =>
              child.type === "menu" &&
              !child.disabled &&
              !blocked.includes(child.id),
          ),
        });
        return acc;
      }

      acc.push(menu);
      return acc;
    }, []);

    return groupMenus(filtered);
  }, [menus, isProjectScope]);
}
