import { useParams } from "react-router";
import { FolderOpen } from "lucide-react";
import { useGetProject, useGetProjects } from "@/hooks/use-project";
import { useT } from "@/i18n";
import { useImpersonateStore } from "@/store/impersonate.store";
import { useProjectStore } from "@/store/project.store";
import {
  ProjectSwitcher,
  type EnterEnvironment,
} from "./sidebar-project-switcher";

export type SidebarWorkspaceProps = {
  /** Closes a mobile drawer after a switch also navigates. */
  onNavigate?: () => void;
  /**
   * The project-overview project. Defaults to the route's `:tenantGroupId`; when set (or present in
   * the route) the block shows that project without an environment, and the picker lists projects only.
   */
  tenantGroupId?: string;
  onEnterEnvironment?: EnterEnvironment;
};

/**
 * The workspace scope above the main navigation: "Current Workspace", the project's name, and on
 * environment routes (`/app/:itemId/*`) the environment's tag. Renders nothing until a project
 * name resolves.
 */
export function SidebarWorkspace({
  onNavigate,
  tenantGroupId,
  onEnterEnvironment,
}: SidebarWorkspaceProps) {
  const { t } = useT("genesis.shared");
  const params = useParams();
  const { selectedProject } = useProjectStore();
  const isImpersonated = useImpersonateStore((state) => state.isImpersonated);
  const { data: projectData } = useGetProject();

  const overviewTenantGroupId = tenantGroupId ?? params.tenantGroupId;
  const isProjectOverview = Boolean(overviewTenantGroupId);
  const fetchedProject = projectData?.data;
  const activeProject =
    !isProjectOverview &&
    isImpersonated &&
    fetchedProject?.itemId === params.itemId
      ? fetchedProject
      : undefined;
  const selectedRouteProject =
    !isProjectOverview &&
    isImpersonated &&
    selectedProject?.itemId === params.itemId
      ? selectedProject
      : undefined;

  // On project-overview the tenant group in the URL is the one true source: the store's flattened
  // project list is refilled by whichever `useGetProjects` call resolved last.
  const currentTenantGroupId = isProjectOverview
    ? overviewTenantGroupId
    : (activeProject?.tenantGroupId ??
      selectedRouteProject?.tenantGroupId ??
      undefined);

  // The same query key a project-overview route fetches for this group, so it shares that cache.
  const { data: groupData } = useGetProjects({
    tenantGroupId: currentTenantGroupId,
    enabled: isProjectOverview && Boolean(currentTenantGroupId),
  });

  const currentProject = isProjectOverview
    ? groupData?.find((group) => group.tenantGroupId === currentTenantGroupId)
        ?.projects?.[0]
    : (activeProject ?? selectedRouteProject);
  const projectName = currentProject?.name;
  const currentItemId = isProjectOverview ? undefined : currentProject?.itemId;
  const environment = isProjectOverview
    ? undefined
    : currentProject?.environment;

  if (!projectName) return null;

  return (
    <section className="pb-2 pt-3">
      <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">
        {t("APP_SIDEBAR.CURRENT_WORKSPACE")}
      </p>
      <div className="grid min-w-0 grid-cols-[16px_minmax(0,1fr)] items-center gap-x-2.5 px-3 py-1">
        <FolderOpen aria-hidden="true" className="h-4 w-4 text-primary" />
        <div className="min-w-0">
          <ProjectSwitcher
            projectName={projectName}
            currentTenantGroupId={currentTenantGroupId}
            currentItemId={currentItemId}
            currentEnvironment={environment}
            showEnvironments={!isProjectOverview}
            onNavigate={onNavigate}
            onEnterEnvironment={onEnterEnvironment}
          />
        </div>
      </div>
    </section>
  );
}
