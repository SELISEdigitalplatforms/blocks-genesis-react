import { useEffect, type ReactNode } from "react";
import { useT } from "@/i18n";
import { useProjectStore } from "@/store/project.store";
import { DefaultDoc } from "./default-doc";
import { SelfProject } from "./self-project";

export type ConsolePageProps = {
  /** The line above the page title, e.g. `<GreetingLine />`. Defaults to "Workspace console". */
  greeting?: ReactNode;
  /** Shows the Create project action and, with no projects yet, the welcome card. */
  canCreateProject?: boolean;
  /** One environment (`dev`, `prod`, …) to show only the projects that have it. */
  environmentFilter?: string;
  /** Sets the environment filter, for the city's environment chips. Omit to hide the chips. */
  onEnvironmentFilterChange?: (environment?: string) => void;
  /** Clears the environment filter, from the toolbar's filter chip and the no-match state. */
  onClearEnvironmentFilter?: () => void;
  /** Shows the workspace city above the projects. Hidden unless asked for. */
  showCity?: boolean;
  /** Puts the city away, from its own hide button. */
  onHideCity?: () => void;
  /**
   * Opens the host's command palette. Given, the search box opens it; left out, the search
   * box filters the projects by name.
   */
  onOpenCommands?: () => void;
};

/**
 * The console ("Your projects"): the greeting, title and summary, the optional workspace city,
 * the project grid or list (or the welcome card on first run), then the resources.
 *
 * Put it in a `frost-backdrop frost-scope` frame for the frosted look (see FROSTED_DESIGN.md).
 */
export const ConsolePage = ({
  greeting,
  canCreateProject = false,
  environmentFilter,
  onClearEnvironmentFilter,
  onEnvironmentFilterChange,
  onOpenCommands,
  showCity = false,
  onHideCity,
}: ConsolePageProps) => {
  const { t } = useT("genesis.console");
  const { resetSelectedProject, resetTenantGroup } = useProjectStore();
  useEffect(() => {
    resetSelectedProject();
    resetTenantGroup();
  }, [resetSelectedProject, resetTenantGroup]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-10 px-5 py-8 has-[[data-console-welcome]]:pt-0 sm:px-8 lg:py-10">
        <SelfProject
          greeting={greeting}
          canCreateProject={canCreateProject}
          environmentFilter={environmentFilter}
          onClearEnvironmentFilter={onClearEnvironmentFilter}
          onEnvironmentFilterChange={onEnvironmentFilterChange}
          showCity={showCity}
          onHideCity={onHideCity}
          onOpenCommands={onOpenCommands}
        />

        <section
          className="flex flex-col gap-3"
          aria-labelledby="console-resources-heading"
        >
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2
              id="console-resources-heading"
              className="text-[13px] font-bold uppercase tracking-[0.06em] text-high-emphasis"
            >
              {t("CONSOLE_PAGE.RESOURCES")}
            </h2>
            <p className="text-[13px] text-muted-foreground">
              {t("CONSOLE_PAGE.RESOURCES_DESCRIPTION")}
            </p>
          </div>
          <DefaultDoc />
        </section>
      </div>
    </div>
  );
};
