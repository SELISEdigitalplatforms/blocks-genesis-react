import { Card, CardTitle } from "@/components/core/card/card";
import { Folder3D } from "@/components/core/folder-3d";
import { Table, TableBody, TableCell, TableRow } from "@/components/core/table";
import { useIsMobile } from "@/hooks/use-mobile";
import { useT, type TFunction } from "@/i18n";
import { cn } from "@/lib/utils";
import type { IProjectGroup } from "@/models";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale/de";
import { MiniTower } from "./city/mini-tower";
import { ProjectAccessBadge } from "./project-access-badge";
import { ProjectActionButton } from "./project-action-button";
import { ProjectEnvironments } from "./project-environments";
import {
  canOpenProject,
  getLatestProjectUpdate,
  getProjectGroupName,
} from "./project-list-utils";
import { ProjectRepositories } from "./project-repositories";

const MODULE = "genesis.console";

type ProjectListProps = {
  projectGroups: IProjectGroup[];
  /** The project lifted in the console's city; its row highlights to match. */
  activeProjectId?: string | null;
  /** Reports row hover, so the city can lift that project's tower. */
  onActiveProjectChange?: (tenantGroupId: string | null) => void;
  /** Rows show the project's building only while the workspace city is up; otherwise its folder. */
  showBuilding?: boolean;
};

/**
 * Each desktop row is its own outlined card, with a gap between rows. The table's spacing is
 * set inline: this package ships JS only, and `border-separate` / `border-spacing-*` appear
 * nowhere else in it, so a host could leave them out of its CSS. The card itself lives on the
 * cells (a `<tr>` paints a plain rectangle behind rounded cells). Inside `.frost-scope`,
 * frosted.css keeps the cells solid (`data-layout="row-cards"`).
 */
const ROW_CARDS_STYLE = {
  borderCollapse: "separate",
  borderSpacing: "0 0.5rem",
  marginBlock: "-0.5rem",
} as const;

/** A row card's cell: its slice of the outline, rounded at the ends, tinted on hover and when linked. */
const ROW_CELL =
  "border-y border-border bg-card py-4 transition-colors duration-200 first:rounded-l-sm first:border-l last:rounded-r-sm last:border-r group-hover:border-primary/25 group-hover:bg-[linear-gradient(hsl(var(--primary)/0.05),hsl(var(--primary)/0.05))] group-data-[linked=true]:bg-[linear-gradient(hsl(var(--primary)/0.05),hsl(var(--primary)/0.05))]";

/** The row's leading icon: the city building in city mode, the folder otherwise. */
const ProjectIcon = ({
  group,
  showBuilding,
  lifted,
  className,
}: {
  group: IProjectGroup;
  showBuilding?: boolean;
  lifted: boolean;
  className?: string;
}) =>
  showBuilding ? (
    <MiniTower size="sm" group={group} lifted={lifted} className={className} />
  ) : (
    <Folder3D
      size="sm"
      environments={group.projects.map(
        (environment) => environment.environment,
      )}
      className={className}
    />
  );

const getLastUpdatedLabel = (
  group: IProjectGroup,
  t: TFunction,
  language: string,
) => {
  const timestamp = getLatestProjectUpdate(group);
  return timestamp === 0
    ? t("PROJECT_LIST.UNKNOWN")
    : formatDistanceToNow(timestamp, {
        addSuffix: true,
        locale: language === "de" ? de : undefined,
      });
};

const ProjectMobileList = ({
  projectGroups,
  activeProjectId,
  onActiveProjectChange,
  showBuilding,
}: ProjectListProps) => {
  const { t, language } = useT(MODULE);
  return (
    <div className="grid gap-3" data-testid="project-list-mobile">
      {projectGroups.map((group) => {
        const project = group.projects[0];
        const isActive = activeProjectId === group.tenantGroupId;

        return (
          <Card
            key={group.tenantGroupId}
            data-testid="project-list-row"
            data-linked={isActive || undefined}
            onPointerEnter={() => onActiveProjectChange?.(group.tenantGroupId)}
            onPointerLeave={() => onActiveProjectChange?.(null)}
            className={cn(
              "group space-y-3 rounded-sm border bg-card p-4 shadow-none",
              isActive && "ring-2 ring-primary/35",
            )}
          >
            <div className="flex items-start gap-3">
              <ProjectIcon
                group={group}
                showBuilding={showBuilding}
                lifted={isActive}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <CardTitle className="break-words text-base font-semibold text-high-emphasis">
                  {getProjectGroupName(group) ||
                    t("PROJECT_LIST.UNNAMED_PROJECT")}
                </CardTitle>
                <p className="line-clamp-2 text-xs italic leading-relaxed text-muted-foreground">
                  {group.description?.trim() ||
                    t("PROJECT_CARD.NO_DESCRIPTION")}
                </p>
                <ProjectAccessBadge isShared={group.isShared} />
              </div>
              {project && (
                <ProjectActionButton
                  project={project}
                  isShared={group.isShared}
                  canOpen={canOpenProject(group)}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <ProjectEnvironments projects={group.projects} />
              <p className="text-xs text-muted-foreground">
                {t("PROJECT_LIST.UPDATED", {
                  time: getLastUpdatedLabel(group, t, language),
                })}
              </p>
            </div>
            <div className="border-t border-border/60 pt-3">
              <ProjectRepositories repositoryLinks={group.repositoryLinks} />
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export const ProjectList = ({
  projectGroups,
  activeProjectId,
  onActiveProjectChange,
  showBuilding,
}: ProjectListProps) => {
  const isMobile = useIsMobile();
  const { t, language } = useT(MODULE);

  if (isMobile) {
    return (
      <ProjectMobileList
        projectGroups={projectGroups}
        activeProjectId={activeProjectId}
        onActiveProjectChange={onActiveProjectChange}
        showBuilding={showBuilding}
      />
    );
  }

  return (
    <Table
      aria-label={t("PROJECT_LIST.ARIA")}
      data-testid="project-list-table"
      data-layout="row-cards"
      className="min-w-[640px] bg-transparent"
      style={ROW_CARDS_STYLE}
    >
      <TableBody>
        {projectGroups.map((group) => {
          const project = group.projects[0];
          const isActive = activeProjectId === group.tenantGroupId;

          return (
            <TableRow
              key={group.tenantGroupId}
              data-testid="project-list-row"
              onPointerEnter={() =>
                onActiveProjectChange?.(group.tenantGroupId)
              }
              onPointerLeave={() => onActiveProjectChange?.(null)}
              data-linked={isActive ? "true" : undefined}
              className="group border-0"
            >
              <TableCell
                className={cn(
                  ROW_CELL,
                  "max-w-64 break-words pl-5 font-medium text-high-emphasis",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <ProjectIcon
                    group={group}
                    showBuilding={showBuilding}
                    className="-mt-1"
                    lifted={isActive}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block break-words">
                      {getProjectGroupName(group) ||
                        t("PROJECT_LIST.UNNAMED_PROJECT")}
                    </span>
                    <p className="line-clamp-2 text-xs font-normal italic leading-relaxed text-muted-foreground">
                      {group.description?.trim() ||
                        t("PROJECT_CARD.NO_DESCRIPTION")}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className={ROW_CELL}>
                <div className="mt-1 flex flex-col gap-1">
                  <ProjectEnvironments projects={group.projects} />
                  <ProjectRepositories
                    repositoryLinks={group.repositoryLinks}
                  />
                </div>
              </TableCell>
              <TableCell className={ROW_CELL}>
                <ProjectAccessBadge isShared={group.isShared} />
              </TableCell>
              <TableCell
                className={cn(
                  ROW_CELL,
                  "whitespace-nowrap text-muted-foreground",
                )}
              >
                {t("PROJECT_LIST.UPDATED", {
                  time: getLastUpdatedLabel(group, t, language),
                })}
              </TableCell>
              <TableCell className={cn(ROW_CELL, "pr-5 text-right")}>
                {project && (
                  <ProjectActionButton
                    project={project}
                    isShared={group.isShared}
                    canOpen={canOpenProject(group)}
                  />
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
