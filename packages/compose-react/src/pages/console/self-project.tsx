import {
  ProjectCardLoadingSkeleton,
  ProjectListRowLoadingSkeleton,
} from "@/components/common/project";
import { Button } from "@/components/core/button/button";
import { Skeleton } from "@/components/core/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/core/tooltip/tooltip";
import { useGetProjects } from "@/hooks/use-project";
import { useT } from "@/i18n";
import { motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ProjectCity, ProjectCitySkeleton } from "./city/project-city";
import ConsoleCreateProject from "./console-create";
import { ProjectCard } from "./project-card";
import { ProjectList } from "./project-list";
import {
  canOpenProject,
  countOwnedProjectGroups,
  getEnvironmentLabel,
  MAX_OWNED_PROJECT_GROUPS,
} from "./project-list-utils";
import { ProjectToolbar } from "./project-toolbar";
import { useCreateProjectRedirect } from "./use-create-project-redirect";
import type { ProjectViewMode } from "./use-project-list-state";
import { useProjectListState } from "./use-project-list-state";

const MODULE = "genesis.console";

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: Math.min(i, 4) * 0.04,
      duration: 0.28,
      ease: [0.22, 0.61, 0.36, 1] as [number, number, number, number],
    },
  }),
};

const SelfProjectLoading = ({ viewMode }: { viewMode: ProjectViewMode }) => {
  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-2">
        {["sk-1", "sk-2", "sk-3", "sk-4", "sk-5"].map((itemKey) => (
          <ProjectListRowLoadingSkeleton key={itemKey} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {["sk-1", "sk-2", "sk-3", "sk-4", "sk-5", "sk-6"].map((itemKey) => (
        <ProjectCardLoadingSkeleton key={itemKey} />
      ))}
    </div>
  );
};

const CreateProjectButton = ({
  projectLimitReached = false,
}: {
  projectLimitReached?: boolean;
}) => {
  const { t } = useT(MODULE);
  const { handleClick, isDisabled, isFetching } = useCreateProjectRedirect();
  const label = t("SELF_PROJECT.CREATE_PROJECT");

  const button = (
    <Button
      type="button"
      size="sm"
      className="h-9 w-9 p-0 sm:w-auto sm:px-4"
      aria-label={label}
      disabled={projectLimitReached || isDisabled || isFetching}
      onClick={handleClick}
    >
      <Plus className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );

  if (!projectLimitReached) return button;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex cursor-not-allowed" tabIndex={0}>
            {button}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-64 text-center text-xs">
          {t("SELF_PROJECT.DELETE_TO_CREATE")}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export type SelfProjectProps = {
  /** The line above the page title, e.g. a greeting. Defaults to "Workspace console". */
  greeting?: ReactNode;
  canCreateProject?: boolean;
  environmentFilter?: string;
  onClearEnvironmentFilter?: () => void;
  /** Sets the console's environment filter; the city's chips use it. */
  onEnvironmentFilterChange?: (environment?: string) => void;
  /** Whether the workspace city is up. Hidden unless asked for. */
  showCity?: boolean;
  onHideCity?: () => void;
  /** Opens the host's command palette from the search box; without it the box filters by name. */
  onOpenCommands?: () => void;
};

export const SelfProject = ({
  greeting,
  canCreateProject = false,
  environmentFilter,
  onClearEnvironmentFilter,
  onEnvironmentFilterChange,
  onOpenCommands,
  showCity = false,
  onHideCity,
}: SelfProjectProps) => {
  const { t } = useT(MODULE);
  // The project lifted in the city and highlighted in the grid; either side can set it.
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  // Only the first load shows skeletons; background refetches (focus, remount) update the list
  // in place instead of flashing it.
  const { data, isLoading } = useGetProjects({ enabled: true });
  const isPending = isLoading;
  const projectGroups = data || [];
  const {
    searchText,
    setSearchText,
    setViewMode,
    viewMode,
    visibleProjectGroups,
  } = useProjectListState(projectGroups, environmentFilter);
  // With a command palette the search box opens it; without one it filters by name here.
  const nameSearch = onOpenCommands ? "" : searchText.trim();

  const productionCount = projectGroups.filter((group) =>
    group.projects.some((project) =>
      ["prod", "production"].includes(project.environment.toLowerCase()),
    ),
  ).length;
  const sharedCount = projectGroups.filter((group) => group.isShared).length;
  const environmentCount = projectGroups.reduce(
    (total, group) => total + group.projects.length,
    0,
  );
  const domainCount = projectGroups.reduce(
    (total, group) =>
      total +
      group.projects.reduce(
        (sum, environment) =>
          sum +
          (environment.isDisabled
            ? 0
            : (environment.applications?.length ?? 0)),
        0,
      ),
    0,
  );
  const summary = [
    {
      key: "total",
      label: t("SELF_PROJECT.TOTAL_PROJECTS"),
      value: projectGroups.length,
    },
    {
      key: "environments",
      label: t("SELF_PROJECT.ENVIRONMENTS"),
      value: environmentCount,
    },
    { key: "domains", label: t("SELF_PROJECT.DOMAINS"), value: domainCount },
    {
      key: "production",
      label: t("SELF_PROJECT.PRODUCTION"),
      value: productionCount,
    },
    { key: "shared", label: t("SELF_PROJECT.SHARED"), value: sharedCount },
  ];
  const showProjectOverview = isPending || projectGroups.length > 0;
  const showWelcomeCard =
    !isPending && projectGroups.length === 0 && canCreateProject;
  // Shared groups don't count toward the owner's limit.
  const hasReachedProjectLimit =
    !isPending &&
    canCreateProject &&
    countOwnedProjectGroups(projectGroups) >= MAX_OWNED_PROJECT_GROUPS;
  const hasNoMatches =
    !isPending && projectGroups.length > 0 && visibleProjectGroups.length === 0;

  let projectsContent: ReactNode;
  if (isPending) {
    projectsContent = <SelfProjectLoading viewMode={viewMode} />;
  } else if (viewMode === "grid") {
    projectsContent = (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleProjectGroups.map((project, index) => (
          <motion.div
            key={project.tenantGroupId}
            variants={cardVariants}
            custom={index}
            initial={reducedMotion ? false : "hidden"}
            animate="visible"
          >
            {project.projects[0] && (
              <ProjectCard
                project={project.projects[0]}
                projects={project.projects}
                isShared={project.isShared}
                description={project.description}
                repositoryLinks={project.repositoryLinks}
                canOpen={canOpenProject(project)}
                showBuilding={showCity}
                linked={showCity && activeProjectId === project.tenantGroupId}
                onLinkedChange={(linked) =>
                  setActiveProjectId((current) => {
                    if (linked) return project.tenantGroupId;
                    return current === project.tenantGroupId ? null : current;
                  })
                }
              />
            )}
          </motion.div>
        ))}
      </div>
    );
  } else {
    projectsContent = (
      <ProjectList
        projectGroups={visibleProjectGroups}
        activeProjectId={showCity ? activeProjectId : null}
        onActiveProjectChange={setActiveProjectId}
        showBuilding={showCity}
      />
    );
  }

  let toolbarActions: ReactNode;
  if (canCreateProject && isPending) {
    toolbarActions = <Skeleton className="h-9 w-9 rounded-sm sm:w-36" />;
  } else if (canCreateProject && projectGroups.length > 0) {
    toolbarActions = (
      <CreateProjectButton projectLimitReached={hasReachedProjectLimit} />
    );
  }

  let emptyState: ReactNode = null;
  if (!isPending && projectGroups.length === 0) {
    emptyState = canCreateProject ? (
      <ConsoleCreateProject />
    ) : (
      <div
        data-card=""
        className="flex flex-col items-center gap-3 rounded-sm border bg-card px-6 py-12 text-center"
      >
        <h3 className="text-base font-semibold text-high-emphasis">
          {t("SELF_PROJECT.NO_PROJECTS")}
        </h3>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t("SELF_PROJECT.NO_ACCESS")}
        </p>
      </div>
    );
  }

  return (
    <section
      className="flex flex-col gap-6"
      aria-labelledby={
        showProjectOverview ? "console-projects-heading" : undefined
      }
      aria-label={
        showProjectOverview ? undefined : t("SELF_PROJECT.PROJECTS_ARIA")
      }
    >
      {showProjectOverview && (
        <div>
          <p className="mb-0.5 text-[13px] font-medium text-muted-foreground">
            {greeting ?? t("SELF_PROJECT.WORKSPACE_CONSOLE")}
          </p>
          <h1
            id="console-projects-heading"
            className="text-2xl font-semibold text-high-emphasis"
          >
            {t("SELF_PROJECT.YOUR_PROJECTS")}
          </h1>
          <dl
            className="mt-1.5 flex flex-wrap items-baseline gap-x-5 gap-y-1"
            aria-label={t("SELF_PROJECT.SUMMARY_ARIA")}
          >
            {summary.map(({ key, label, value }) => (
              <div key={key} className="flex items-baseline gap-1.5">
                <dt className="order-1 text-[13px] text-muted-foreground">
                  {label}
                </dt>
                {isPending ? (
                  <dd className="order-2">
                    <Skeleton className="h-5 w-6 rounded-sm" />
                  </dd>
                ) : (
                  <dd className="order-2 text-sm font-medium tabular-nums text-high-emphasis">
                    {value}
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* The workspace city: the hero of the console, above the cards it mirrors. */}
      {showCity && isPending && <ProjectCitySkeleton />}
      {showCity &&
        !isPending &&
        projectGroups.some((group) => group.projects.length > 0) && (
          <ProjectCity
            onHide={onHideCity}
            groups={projectGroups}
            activeProjectId={activeProjectId}
            onActiveProjectChange={setActiveProjectId}
            environmentFilter={environmentFilter}
            onEnvironmentFilterChange={onEnvironmentFilterChange}
          />
        )}

      <div className="flex flex-col gap-4">
        {!showWelcomeCard && (
          <ProjectToolbar
            actions={toolbarActions}
            activeEnvironmentLabel={
              environmentFilter
                ? getEnvironmentLabel(environmentFilter)
                : undefined
            }
            onClearEnvironmentFilter={onClearEnvironmentFilter}
            onOpenCommands={onOpenCommands}
            searchText={searchText}
            onSearchTextChange={setSearchText}
            onViewModeChange={setViewMode}
            showViewToggle={isPending || projectGroups.length > 0}
            viewMode={viewMode}
          />
        )}
        {projectsContent}
        {hasNoMatches && nameSearch && (
          <div className="flex flex-col items-center gap-3 rounded-sm border border-dashed px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {t("SELF_PROJECT.NO_SEARCH_MATCH")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSearchText("")}
            >
              {t("SELF_PROJECT.CLEAR_SEARCH")}
            </Button>
          </div>
        )}
        {hasNoMatches && !nameSearch && environmentFilter && (
          <div className="flex flex-col items-center gap-3 rounded-sm border border-dashed px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {t("SELF_PROJECT.NO_ENVIRONMENT_MATCH", {
                environment: getEnvironmentLabel(environmentFilter),
              })}
            </p>
            {onClearEnvironmentFilter && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClearEnvironmentFilter}
              >
                {t("SELF_PROJECT.CLEAR_FILTER")}
              </Button>
            )}
          </div>
        )}
        {emptyState}
      </div>
    </section>
  );
};
