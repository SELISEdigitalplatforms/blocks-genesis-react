import type * as React from "react";
import { ImpersonationChecker, ImpersonationTerminator } from "@/guards";
import { type Menu } from "@/types/menu.types";
import { AppShell, type AppShellProps } from "./app-shell";

export type ProjectOverviewLayoutProps = Pick<
  AppShellProps,
  "onOpenCommands" | "topbarActions" | "preferences" | "onEnterEnvironment"
> & {
  /**
   * The app's menu list (rewritten to `/app/project/{tenantGroupId}/…`). Only the project pages are
   * shown (environments, people, repositories, settings, under their "Project" separator). Pass
   * `[]` for an empty sidebar while the project and grants load.
   */
  navigationMenus: Menu[];
  /** The project (tenant group) in the URL. The sidebar's workspace block shows it. */
  tenantGroupId: string;
  children?: React.ReactNode;
  wrapper?: (content: React.ReactNode) => React.ReactNode;
};

/**
 * The frame for `/app/project/:tenantGroupId/*`: the impersonation guards, then `AppShell` with the
 * sidebar narrowed to the Project group, and the frosted page frame (`frost-backdrop frost-scope`)
 * behind the content. Access checks that call the host's APIs stay in the host's route.
 */
export function ProjectOverviewLayout({
  children,
  navigationMenus,
  tenantGroupId,
  wrapper,
  onOpenCommands,
  topbarActions,
  preferences,
  onEnterEnvironment,
}: ProjectOverviewLayoutProps) {
  const content = (
    <AppShell
      navigationMenus={navigationMenus}
      navScope="project"
      tenantGroupId={tenantGroupId}
      onOpenCommands={onOpenCommands}
      topbarActions={topbarActions}
      preferences={preferences}
      onEnterEnvironment={onEnterEnvironment}
    >
      <div className="frost-backdrop frost-scope min-h-full">{children}</div>
    </AppShell>
  );

  return (
    <ImpersonationChecker>
      <ImpersonationTerminator>
        {wrapper ? wrapper(content) : content}
      </ImpersonationTerminator>
    </ImpersonationChecker>
  );
}
