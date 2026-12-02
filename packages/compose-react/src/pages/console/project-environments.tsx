import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/core/popover/popover";
import {
  environmentFill,
  EnvironmentSwatch,
  getEnvironmentRank,
} from "@/components/core/folder-3d";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { IProject } from "@/models";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { MouseEvent } from "react";
import { getEnvironmentLabel, timeAgo } from "./project-list-utils";
import { useOpenEnvironment } from "./use-open-environment";

const DEFAULT_INLINE_LIMIT = 3;

/** How many hidden environments the overflow trigger previews as swatches. */
const OVERFLOW_SWATCHES = 3;

type ProjectEnvironmentsProps = {
  projects: IProject[];
  /** "+2" instead of "+2 more", for the card's single line. */
  compactOverflow?: boolean;
  /** Tags shown before the rest go behind the overflow trigger. */
  inlineLimit?: number;
  /** Keep the tags on one line, truncating labels, instead of wrapping. */
  preventWrap?: boolean;
};

/**
 * A project's environments as tags in their floor shades (`environmentFill`), each entering
 * that environment's dashboard, with the rest behind a "+N" trigger whose popover lists every
 * environment dev → prod.
 */
export const ProjectEnvironments = ({
  projects,
  compactOverflow = false,
  inlineLimit = DEFAULT_INLINE_LIMIT,
  preventWrap = false,
}: ProjectEnvironmentsProps) => {
  const { t, language } = useT("genesis.console");
  const openEnvironment = useOpenEnvironment();

  const onEnvironmentClick = (event: MouseEvent, project: IProject) => {
    event.stopPropagation();
    // A disabled environment has no dashboard to enter, here as in the city.
    if (!project.isDisabled) openEnvironment(project);
  };

  const environmentTitle = (label: string, disabled: boolean) =>
    disabled
      ? t("PROJECT_ENVIRONMENTS.DISABLED", { environment: label })
      : t("PROJECT_ENVIRONMENTS.OPEN", { environment: label });

  if (projects.length === 0) {
    return (
      <span className="text-xs italic text-muted-foreground">
        {t("PROJECT_ENVIRONMENTS.NO_ENVIRONMENTS")}
      </span>
    );
  }

  const visibleProjects = projects.slice(0, inlineLimit);
  const hiddenProjects = projects.slice(inlineLimit);
  // The full list reads dev → prod, the same order as the folder's pages.
  const sortedProjects = [...projects].sort(
    (a, b) =>
      getEnvironmentRank(a.environment) - getEnvironmentRank(b.environment),
  );

  return (
    <div
      className={cn(
        "flex min-w-0 max-w-full items-center gap-1",
        preventWrap ? "flex-nowrap" : "flex-wrap",
      )}
    >
      {visibleProjects.map((project) => {
        const label = getEnvironmentLabel(project.environment);
        const disabled = Boolean(project.isDisabled);
        // The tag is the environment's floor shade itself, so it needs no dot to say which.
        const fill = environmentFill(project.environment, disabled);
        return (
          <button
            key={project.itemId}
            type="button"
            aria-disabled={disabled || undefined}
            onClick={(event) => onEnvironmentClick(event, project)}
            style={{ backgroundColor: fill.top, color: fill.text }}
            className={cn(
              "group/chip inline-flex h-5 min-w-0 items-center gap-1 rounded-[5px] pl-2 pr-1.5 text-[11px] font-medium shadow-[inset_0_-1px_0_rgb(0_0_0/0.1)] transition-[box-shadow,filter] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              disabled
                ? "cursor-not-allowed"
                : "hover:shadow-[inset_0_-1px_0_rgb(0_0_0/0.1),0_2px_6px_-2px_hsl(218_60%_30%/0.45)] hover:brightness-[0.97]",
            )}
            title={environmentTitle(label, disabled)}
          >
            <span className={preventWrap ? "truncate" : undefined}>
              {label}
            </span>
            {!disabled && (
              <ChevronRight
                aria-hidden="true"
                className="h-3 w-3 shrink-0 opacity-70 transition-[opacity,transform] duration-150 group-hover/chip:opacity-100 motion-safe:group-hover/chip:translate-x-0.5"
              />
            )}
          </button>
        );
      })}
      {hiddenProjects.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              onClick={(event) => event.stopPropagation()}
              className="group/more inline-flex h-5 shrink-0 items-center gap-1.5 rounded-[5px] px-1.5 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-high-emphasis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted data-[state=open]:text-high-emphasis"
              aria-label={t("PROJECT_ENVIRONMENTS.SHOW_MORE", {
                count: hiddenProjects.length,
              })}
            >
              {/* A preview of what is hidden: one swatch per environment, overlapping. */}
              <span
                className="flex items-center -space-x-0.5"
                aria-hidden="true"
              >
                {hiddenProjects.slice(0, OVERFLOW_SWATCHES).map((project) => (
                  <EnvironmentSwatch
                    key={project.itemId}
                    environment={project.environment}
                    disabled={Boolean(project.isDisabled)}
                    className="h-2.5 w-2.5 ring-[1.5px] ring-card"
                  />
                ))}
              </span>
              <span className="tabular-nums">
                {compactOverflow
                  ? `+${hiddenProjects.length}`
                  : t("PROJECT_ENVIRONMENTS.MORE", {
                      count: hiddenProjects.length,
                    })}
              </span>
              <ChevronDown
                aria-hidden="true"
                className="h-3 w-3 shrink-0 transition-transform duration-200 group-data-[state=open]/more:rotate-180 motion-reduce:transition-none"
              />
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-64 rounded-sm border-0 bg-card p-1 shadow-md"
            align="start"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-baseline justify-between px-2.5 pb-1 pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-high-emphasis">
                {t("PROJECT_ENVIRONMENTS.ALL_ENVIRONMENTS")}
              </p>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {projects.length}
              </span>
            </div>
            <ul className="flex flex-col">
              {sortedProjects.map((project) => {
                const label = getEnvironmentLabel(project.environment);
                const disabled = Boolean(project.isDisabled);
                const timestamp = Date.parse(project.lastUpdatedDate);
                const updated = Number.isFinite(timestamp)
                  ? timeAgo(timestamp, language)
                  : null;
                return (
                  <li key={project.itemId}>
                    <button
                      type="button"
                      onClick={(event) => onEnvironmentClick(event, project)}
                      aria-label={label}
                      aria-disabled={disabled || undefined}
                      title={environmentTitle(label, disabled)}
                      className={cn(
                        "group/item flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left transition-colors duration-150 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
                        disabled && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <EnvironmentSwatch
                        environment={project.environment}
                        disabled={disabled}
                        className="h-3 w-3"
                      />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-high-emphasis">
                        {label}
                      </span>
                      {updated && (
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {updated}
                        </span>
                      )}
                      <ChevronRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-[color,transform] duration-150 group-hover/item:text-high-emphasis motion-safe:group-hover/item:translate-x-0.5"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
};
