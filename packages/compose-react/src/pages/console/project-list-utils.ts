import { environmentOptions } from "@/constants/environment-options";
import type { IProject, IProjectGroup } from "@/models";
import { formatDistanceToNowStrict } from "date-fns";
import { de } from "date-fns/locale/de";

// Mirrors the server-side cap on project creation, which counts only the groups the caller
// owns. Shared groups are someone else's quota, and they can't be deleted from here to
// make room either.
export const MAX_OWNED_PROJECT_GROUPS = 10;

export const countOwnedProjectGroups = (groups: IProjectGroup[]) =>
  groups.filter((group) => !group.isShared).length;

export const canOpenProject = (group: IProjectGroup) =>
  !group.isShared || !group.accessPolicies || group.accessPolicies.length > 0;

export const getProjectGroupName = (group: IProjectGroup) =>
  group.projects[0]?.name ?? "";

export const getLatestProjectUpdate = (group: IProjectGroup) =>
  group.projects.reduce((latest, project) => {
    const timestamp = Date.parse(project.lastUpdatedDate);
    return Number.isFinite(timestamp) ? Math.max(latest, timestamp) : latest;
  }, 0);

export const getEnvironmentLabel = (environment: string) =>
  environmentOptions.find((option) => option.value === environment)?.label ??
  environment;

/** "3 days ago", in the UI's language (German when it is German, else English). */
export const timeAgo = (timestamp: number, language: string) =>
  formatDistanceToNowStrict(timestamp, {
    addSuffix: true,
    locale: language === "de" ? de : undefined,
  });

/** The most recent update across a project's environments, as `timeAgo`; null when none is known. */
export const latestUpdateLabel = (
  environments: Pick<IProject, "lastUpdatedDate">[],
  language: string,
) => {
  const latest = environments.reduce((current, environment) => {
    const timestamp = Date.parse(environment.lastUpdatedDate);
    return Number.isFinite(timestamp) ? Math.max(current, timestamp) : current;
  }, 0);
  return latest ? timeAgo(latest, language) : null;
};
