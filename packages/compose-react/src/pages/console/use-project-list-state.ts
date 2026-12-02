import { useDebouncedFuseFilter } from "@/hooks/use-fuse";
import type { IProjectGroup } from "@/models";
import { createStorage } from "@/utils/storage";
import { useCallback, useMemo, useState } from "react";
import {
  getLatestProjectUpdate,
  getProjectGroupName,
} from "./project-list-utils";

export type ProjectViewMode = "grid" | "list";

export type ProjectSort = {
  property: "name" | "lastUpdatedDate";
  isDescending: boolean;
};

const DEFAULT_SORT: ProjectSort = {
  property: "lastUpdatedDate",
  isDescending: true,
};

const projectViewStorage = createStorage("local", { prefix: "console" });
const VIEW_MODE_KEY = "projectsViewMode";

const readViewMode = (): ProjectViewMode => {
  const storedValue = projectViewStorage.get<ProjectViewMode>(VIEW_MODE_KEY);
  return storedValue === "list" || storedValue === "grid"
    ? storedValue
    : "grid";
};

type SearchableProjectGroup = {
  group: IProjectGroup;
  representativeName: string;
};

const SEARCH_OPTIONS = {
  keys: ["representativeName"],
  threshold: 0.3,
};

/**
 * The console's project list: the groups with the host's environment filter (one exact
 * environment, from the URL or the city's chips) and the name search applied, newest first,
 * and the persisted grid/list choice. The name search is only used when the host has no
 * command palette to search with.
 */
export const useProjectListState = (
  projectGroups: IProjectGroup[],
  environmentFilter?: string,
) => {
  const [viewMode, setViewMode] = useState<ProjectViewMode>(readViewMode);
  const [searchText, setSearchText] = useState("");
  const [sort, setSort] = useState<ProjectSort>(DEFAULT_SORT);

  const searchableGroups = useMemo<SearchableProjectGroup[]>(
    () =>
      projectGroups.map((group) => ({
        group,
        representativeName: getProjectGroupName(group),
      })),
    [projectGroups],
  );

  const searchedGroups = useDebouncedFuseFilter(
    searchableGroups,
    searchText,
    SEARCH_OPTIONS,
  );

  const visibleProjectGroups = useMemo(
    () =>
      searchedGroups
        .map(({ group }) => group)
        .filter(
          (group) =>
            !environmentFilter ||
            group.projects.some(
              (project) => project.environment === environmentFilter,
            ),
        )
        .toSorted((left, right) => {
          const comparison =
            sort.property === "name"
              ? getProjectGroupName(left).localeCompare(
                  getProjectGroupName(right),
                )
              : getLatestProjectUpdate(left) - getLatestProjectUpdate(right);

          return sort.isDescending ? -comparison : comparison;
        }),
    [environmentFilter, searchedGroups, sort],
  );

  const persistViewMode = useCallback((nextViewMode: ProjectViewMode) => {
    setViewMode(nextViewMode);
    projectViewStorage.set(VIEW_MODE_KEY, nextViewMode);
  }, []);

  return {
    searchText,
    setSearchText,
    setSort,
    setViewMode: persistViewMode,
    sort,
    viewMode,
    visibleProjectGroups,
  };
};
