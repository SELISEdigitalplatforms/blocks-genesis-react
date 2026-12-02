import { Card, CardTitle } from "@/components/core/card/card";
import { Folder3D } from "@/components/core/folder-3d";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { IProject, IProjectGroup } from "@/models";
import { Clock3, GitBranch } from "lucide-react";
import { useMemo } from "react";
import { MiniTower } from "./city/mini-tower";
import { ProjectAccessBadge } from "./project-access-badge";
import { ProjectActionButton } from "./project-action-button";
import { ProjectEnvironments } from "./project-environments";
import { latestUpdateLabel } from "./project-list-utils";
import { ProjectRepositories } from "./project-repositories";

type ProjectCardProps = {
  project: IProject;
  projects: IProject[];
  isShared: boolean;
  description?: string | null;
  repositoryLinks?: string[];
  /**
   * Whether the viewer may open the project-overview shell.
   *
   * False for a shared project whose owner has granted no menu: that route admits nobody
   * without a grant and redirects straight back to the console, so the button reads as a
   * page that refuses to load rather than as a permissions boundary. Defaults to true —
   * an owner holds every menu implicitly.
   */
  canOpen?: boolean;
  /**
   * Draw the project as its building from the workspace city. Only while the city is up — the
   * building means nothing without it — otherwise the project's folder.
   */
  showBuilding?: boolean;
  /** Its tower is the one lifted in the console's city: the card highlights to match. */
  linked?: boolean;
  /** Reports pointer hover and keyboard focus, so the city can lift this project's tower. */
  onLinkedChange?: (linked: boolean) => void;
};

export const ProjectCard = ({
  project,
  projects,
  isShared,
  description,
  repositoryLinks,
  canOpen = true,
  linked = false,
  onLinkedChange,
  showBuilding = false,
}: ProjectCardProps) => {
  const { t, language } = useT("genesis.console");
  // The card's own building: the same tower the city draws for this project.
  const group = useMemo<IProjectGroup>(
    () => ({
      tenantGroupId: project.tenantGroupId,
      projects,
      isShared,
      nonSharedProject: [],
    }),
    [project.tenantGroupId, projects, isShared],
  );
  const updated = latestUpdateLabel(projects, language);
  const lastUpdatedLabel = updated ?? t("PROJECT_LIST.NOT_UPDATED_YET");
  const trimmedDescription = description?.trim();
  return (
    <Card
      data-project-card={project.tenantGroupId}
      // `data-lift` / `data-linked`: frosted.css keeps the hover lift and the linked ring on glass.
      data-lift=""
      data-linked={linked || undefined}
      onPointerEnter={() => onLinkedChange?.(true)}
      onPointerLeave={() => onLinkedChange?.(false)}
      onFocus={() => onLinkedChange?.(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          onLinkedChange?.(false);
      }}
      className={cn(
        "group relative flex h-full min-w-0 flex-col rounded-sm border bg-card p-0 shadow-none transition-shadow duration-200 hover:shadow-md",
        linked && "shadow-md ring-2 ring-primary/35",
      )}
    >
      <div className="flex items-start gap-3 px-4 pt-4">
        {showBuilding ? (
          <MiniTower group={group} lifted={linked} className="-mt-1" />
        ) : (
          <Folder3D
            environments={projects.map(
              (environment) => environment.environment,
            )}
            className="-mt-1"
          />
        )}
        <div className="min-w-0 flex-1">
          <CardTitle
            role="heading"
            aria-level={2}
            title={project.name}
            className="line-clamp-2 break-words text-base font-semibold leading-5 text-high-emphasis"
          >
            {project.name}
          </CardTitle>
          <p
            title={trimmedDescription || undefined}
            className="mt-1 line-clamp-2 break-words text-xs leading-4 text-muted-foreground"
          >
            {trimmedDescription || t("PROJECT_CARD.NO_DESCRIPTION")}
          </p>
        </div>
        <ProjectActionButton
          project={project}
          isShared={isShared}
          canOpen={canOpen}
        />
      </div>

      {/* The label and count, then one line: the environment tags, and opposite them, access. */}
      <dl className="px-4 pb-4 pt-3.5">
        <div className="flex h-4 items-center gap-1.5">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            {t("PROJECT_CARD.ENVIRONMENTS")}
          </dt>
          <dd className="rounded-[4px] bg-muted px-1 text-[10px] font-semibold tabular-nums leading-4 text-high-emphasis">
            {projects.length}
          </dd>
        </div>
        <div className="mt-1.5 flex h-6 min-w-0 items-center justify-between gap-3">
          <dd className="flex min-w-0 items-center">
            <ProjectEnvironments
              projects={projects}
              compactOverflow
              inlineLimit={1}
              preventWrap
            />
          </dd>
          <dt className="sr-only">{t("PROJECT_CARD.ACCESS")}</dt>
          <dd className="flex shrink-0 items-center">
            <ProjectAccessBadge isShared={isShared} />
          </dd>
        </div>
      </dl>

      <dl className="mt-auto flex min-w-0 items-center gap-3 border-t border-border/60 px-4 py-2">
        <div className="min-w-0 flex-1">
          <dt className="sr-only">{t("PROJECT_CARD.REPOSITORIES")}</dt>
          <dd className="flex h-6 min-w-0 items-center gap-1.5 text-xs font-medium text-high-emphasis">
            <GitBranch
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <ProjectRepositories repositoryLinks={repositoryLinks} />
          </dd>
        </div>
        <div className="shrink-0">
          <dt className="sr-only">{t("PROJECT_CARD.UPDATED")}</dt>
          <dd
            className="flex h-6 items-center gap-1 text-[11px] text-muted-foreground"
            title={
              updated
                ? t("PROJECT_LIST.UPDATED", { time: updated })
                : lastUpdatedLabel
            }
          >
            <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">{lastUpdatedLabel}</span>
          </dd>
        </div>
      </dl>
    </Card>
  );
};
