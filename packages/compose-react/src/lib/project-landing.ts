import type { IProjectGroup } from "@/models/project.model";

/**
 * The menu ids that belong to the project-overview shell (`/app/project/:tenantGroupId/*`) rather
 * than the environment-scoped one. Both shells share one menu list and select from it by route.
 */
export const PROJECT_OVERVIEW_MENU_IDS: readonly string[] = [
  "environments",
  "people",
  "repositories",
  "settings",
  "subscription-usage",
];

/** The project-overview pages, in the order a partial grant should prefer them. */
const PROJECT_LANDING_ORDER = [
  "environments",
  "people",
  "repositories",
  "settings",
];

/**
 * Whether the project-overview shell will admit the viewer. A shared project whose owner granted
 * no menu redirects straight back to the console, so it reads as not openable. A missing
 * `accessPolicies` (an older API) is unknown, not "nothing granted".
 */
export const canOpenProject = (group: IProjectGroup) =>
  !group.isShared || !group.accessPolicies || group.accessPolicies.length > 0;

/**
 * The first project-overview page the viewer may see: environments, unless a partial grant says
 * otherwise. `grants` (menu ids, or `menu::action` policies) overrides the group's own
 * `accessPolicies`, for a host that loads them separately; `null` means "owner, everything".
 */
export const projectLandingMenu = (
  group: IProjectGroup,
  grants?: readonly string[] | null,
) => {
  if (grants === null) return "environments";
  // An owned group's empty `accessPolicies` means "everything", not "nothing".
  const policies =
    grants ?? (group.isShared ? group.accessPolicies : undefined);
  if (!policies) return "environments";
  const granted = new Set(policies.map((policy) => policy.split("::")[0]));
  return (
    PROJECT_LANDING_ORDER.find((menu) => granted.has(menu)) ?? "environments"
  );
};

/** `/app/project/{tenantGroupId}/{first granted page}`. */
export const projectLandingPath = (
  group: IProjectGroup,
  grants?: readonly string[] | null,
) => `/app/project/${group.tenantGroupId}/${projectLandingMenu(group, grants)}`;
