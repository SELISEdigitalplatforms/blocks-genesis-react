import { useState } from "react";
import { useNavigate } from "react-router";
import { formatDistanceToNowStrict } from "date-fns";
import { Check, ChevronRight, ChevronsUpDown, LayoutGrid } from "lucide-react";
import {
  PickerEmpty,
  PickerLoading,
} from "@/components/common/command-palette/flow-shell";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/core/command";
import {
  EnvironmentSwatch,
  environmentFill,
} from "@/components/core/folder-3d";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/core/popover";
import { environmentOptions } from "@/constants/environment-options";
import { useGetProjects } from "@/hooks/use-project";
import { useT, type TFunction } from "@/i18n";
import { canOpenProject, projectLandingPath } from "@/lib/project-landing";
import { cn } from "@/lib/utils";
import type { IProject, IProjectGroup } from "@/models/project.model";
import { useProjectStore } from "@/store/project.store";
import { CONSOLE_PATH } from "./constants";

/** Enters an environment from the switcher. The default sets the store and opens its dashboard. */
export type EnterEnvironment = (project: IProject) => void | Promise<void>;

export type ProjectSwitcherProps = {
  projectName: string;
  currentTenantGroupId?: string;
  currentItemId?: string;
  currentEnvironment?: string;
  /** List environments under each project (the environment shell). Off on project-overview. */
  showEnvironments?: boolean;
  /** Closes a mobile drawer after a switch also navigates. */
  onNavigate?: () => void;
  /**
   * How an environment is entered. Defaults to setting the project store and navigating to
   * `/app/{itemId}/dashboard`, as the console's environment tags do; pass your own to start
   * impersonation first.
   */
  onEnterEnvironment?: EnterEnvironment;
};

const environmentOption = (value: string) =>
  environmentOptions.find((option) => option.value === value);
const environmentLabel = (value: string) =>
  environmentOption(value)?.label ?? value;
/** "2 hours ago", or nothing for a date the API didn't send. */
const updatedLabel = (value?: string) => {
  const timestamp = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(timestamp)
    ? formatDistanceToNowStrict(timestamp, { addSuffix: true })
    : null;
};
const groupName = (group: IProjectGroup, t: TFunction) =>
  group.projects[0]?.name ??
  group.nonSharedProject?.[0]?.name ??
  t("APP_SIDEBAR.UNTITLED_PROJECT");

const orderedEnvironments = (group: IProjectGroup) =>
  [...group.projects].sort(
    (a, b) =>
      (environmentOption(a.environment)?.index ?? 99) -
      (environmentOption(b.environment)?.index ?? 99),
  );

/** The default way in: what the console's environment tags do. */
function useDefaultEnterEnvironment(): EnterEnvironment {
  const navigate = useNavigate();
  const { setTenantGroup, setSelectedProject } = useProjectStore();
  return (project) => {
    setTenantGroup(project.tenantGroupId);
    setSelectedProject(project);
    void navigate(`/app/${project.itemId}/dashboard`);
  };
}

function ProjectChoices({
  group,
  isCurrentProject,
  currentItemId,
  showEnvironments,
  onSelectProject,
  onSelectEnvironment,
}: {
  group: IProjectGroup;
  isCurrentProject: boolean;
  currentItemId?: string;
  showEnvironments: boolean;
  onSelectProject: () => void;
  onSelectEnvironment: (project: IProject) => void;
}) {
  const { t } = useT("genesis.shared");
  const name = groupName(group, t);
  const environments = showEnvironments ? orderedEnvironments(group) : [];
  const projectCanOpen = canOpenProject(group);

  return (
    <CommandGroup className="border-b border-border/60 last:border-b-0">
      <CommandItem
        value={name}
        aria-label={t("APP_SIDEBAR.SELECT_PROJECT", { name })}
        disabled={showEnvironments && !projectCanOpen}
        onSelect={
          !showEnvironments || projectCanOpen ? onSelectProject : undefined
        }
        className="gap-2.5 rounded-[12px] p-2.5 transition-colors data-[selected='true']:bg-primary/15"
      >
        <span
          className="min-w-0 flex-1 truncate text-sm font-medium"
          title={name}
        >
          {name}
        </span>
        {isCurrentProject ? (
          <Check
            aria-label={t("APP_SIDEBAR.CURRENT_PROJECT")}
            className="h-3.5 w-3.5 shrink-0 text-primary"
          />
        ) : null}
      </CommandItem>

      {environments.map((project) => {
        const label = environmentLabel(project.environment);
        const updated = updatedLabel(project.lastUpdatedDate);
        return (
          // The console cards' dropdown row: a swatch in the environment's shade, its name, when
          // it last changed, and a tick for the one you're in or an arrow for the rest.
          <CommandItem
            key={project.itemId}
            value={`${name} environment ${project.itemId}`}
            aria-label={t("APP_SIDEBAR.ENVIRONMENT_IN_PROJECT", {
              environment: label,
              project: name,
            })}
            onSelect={() => onSelectEnvironment(project)}
            className="group/env gap-2.5 rounded-sm py-2 pl-7 pr-2.5 transition-colors data-[selected='true']:bg-[hsl(var(--surface-warm,var(--muted)))]"
          >
            <EnvironmentSwatch
              environment={project.environment}
              disabled={Boolean(project.isDisabled)}
              className="h-3 w-3"
            />
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-high-emphasis">
              {label}
            </span>
            {updated ? (
              <span className="shrink-0 text-[11px] text-muted-foreground">
                {updated}
              </span>
            ) : null}
            {project.itemId === currentItemId ? (
              <Check
                aria-label={t("APP_SIDEBAR.CURRENT_ENVIRONMENT")}
                className="h-3.5 w-3.5 shrink-0 text-primary"
              />
            ) : (
              <ChevronRight
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[selected=true]/env:translate-x-0.5 group-data-[selected=true]/env:text-high-emphasis"
              />
            )}
          </CommandItem>
        );
      })}
    </CommandGroup>
  );
}

/** One picker for projects and the environments nested beneath each project. */
export function ProjectSwitcher({
  projectName,
  currentTenantGroupId,
  currentItemId,
  currentEnvironment,
  showEnvironments = true,
  onNavigate,
  onEnterEnvironment,
}: ProjectSwitcherProps) {
  const { t } = useT("genesis.shared");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const defaultEnter = useDefaultEnterEnvironment();
  const enterEnvironment = onEnterEnvironment ?? defaultEnter;
  const { data, isLoading } = useGetProjects({ enabled: open });

  const groups = [...(data ?? [])]
    .filter((group) => canOpenProject(group) || group.projects.length > 0)
    .sort((a, b) => groupName(a, t).localeCompare(groupName(b, t)));
  const ordered = [
    ...groups.filter((group) => group.tenantGroupId === currentTenantGroupId),
    ...groups.filter((group) => group.tenantGroupId !== currentTenantGroupId),
  ];
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const matchingGroups = normalizedSearch
    ? ordered.filter((group) =>
        groupName(group, t).toLocaleLowerCase().includes(normalizedSearch),
      )
    : ordered;

  const closePicker = () => {
    setOpen(false);
    setSearch("");
  };

  const enter = (project: IProject) => {
    Promise.resolve(enterEnvironment(project)).catch((error: unknown) => {
      console.error("Failed to switch environment", error);
    });
  };

  const handleSelectProject = (group: IProjectGroup) => {
    closePicker();
    if (group.tenantGroupId === currentTenantGroupId && !currentItemId) return;
    onNavigate?.();
    if (!canOpenProject(group)) {
      const firstEnvironment = orderedEnvironments(group)[0];
      if (firstEnvironment) enter(firstEnvironment);
      return;
    }
    void navigate(projectLandingPath(group));
  };

  const handleSelectEnvironment = (project: IProject) => {
    closePicker();
    if (project.itemId === currentItemId) return;
    onNavigate?.();
    enter(project);
  };

  const handleViewAllProjects = () => {
    closePicker();
    onNavigate?.();
    void navigate(CONSOLE_PATH);
  };

  const renderList = () => {
    if (isLoading) return <PickerLoading />;
    if (groups.length === 0) {
      return <PickerEmpty message={t("APP_SIDEBAR.NO_PROJECTS")} />;
    }
    if (matchingGroups.length === 0) {
      return <PickerEmpty message={t("APP_SIDEBAR.NO_MATCHING_PROJECTS")} />;
    }
    return matchingGroups.map((group) => (
      <ProjectChoices
        key={group.tenantGroupId}
        group={group}
        isCurrentProject={group.tenantGroupId === currentTenantGroupId}
        currentItemId={currentItemId}
        showEnvironments={showEnvironments}
        onSelectProject={() => handleSelectProject(group)}
        onSelectEnvironment={handleSelectEnvironment}
      />
    ));
  };

  const fill = currentEnvironment ? environmentFill(currentEnvironment) : null;

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("APP_SIDEBAR.SWITCH_PROJECT")}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={cn(
            "flex w-full min-w-0 items-center gap-1.5 rounded-[12px] py-1 text-left",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-[13px] font-semibold leading-tight text-high-emphasis"
              title={projectName}
            >
              {projectName}
            </span>
            {currentEnvironment && fill ? (
              // The environment you're in, as the same filled tag the console cards use.
              <span
                className="mt-1 inline-flex h-5 max-w-full items-center rounded-[5px] px-2 text-[11px] font-medium shadow-[inset_0_-1px_0_rgb(0_0_0/0.1)]"
                style={{ backgroundColor: fill.top, color: fill.text }}
              >
                <span className="truncate">
                  {environmentLabel(currentEnvironment)}
                </span>
              </span>
            ) : null}
          </span>
          <ChevronsUpDown
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[320px] p-0">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={t("APP_SIDEBAR.FIND_PROJECT")}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-80">{renderList()}</CommandList>
        </Command>
        <button
          type="button"
          onClick={handleViewAllProjects}
          className="flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-left text-xs text-muted-foreground transition-colors hover:bg-[hsl(var(--surface-warm,var(--muted)))] hover:text-high-emphasis"
        >
          <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
          {t("APP_SIDEBAR.BROWSE_ALL_PROJECTS")}
        </button>
      </PopoverContent>
    </Popover>
  );
}
