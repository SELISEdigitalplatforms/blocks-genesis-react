import { type ReactNode } from "react";
import { AppSidebar } from "@/components/common/app-shell/app-sidebar";
import { AppTopbar } from "@/components/common/app-shell/app-topbar";
import { BreadcrumbTrailProvider } from "@/components/common/app-shell/breadcrumb-trail-context";
import { type EnterEnvironment } from "@/components/common/app-shell/sidebar-project-switcher";
import { SidebarInset, SidebarProvider } from "@/components/core/sidebar";
import { useNavSections, type NavScope } from "@/hooks/use-nav-sections";
import {
  useSidebarPreferencesSync,
  type SidebarPreferencesAdapter,
} from "@/hooks/use-sidebar-preferences-sync";
import { type Menu } from "@/types/menu.types";

export type AppShellProps = {
  /**
   * The flat menu list the sidebar is built from. Omit it for the console shell: a top bar with
   * the logo crumb and the user menu, no sidebar, and the window scrolls. An empty array still
   * gives the sidebar shell (an empty sidebar, e.g. while a project's access loads).
   */
  navigationMenus?: Menu[];
  children: ReactNode;
  /**
   * Called by the sidebar's "Search or jump to…" button. The shell mounts no palette and binds no
   * ⌘K: the host's palette provider does both.
   */
  onOpenCommands?: () => void;
  /** Extra controls on the top bar's right, before the notifications bell. */
  topbarActions?: ReactNode;
  /** Keeps pins and app order on the host's server. Without it they stay in this browser. */
  preferences?: SidebarPreferencesAdapter;
  /**
   * Which half of the menus to show (`useNavSections`). Defaults to the route: the project pages on
   * `/app/project*`, the rest elsewhere.
   */
  navScope?: NavScope;
  /** The project-overview project, when the route's `:tenantGroupId` isn't it. */
  tenantGroupId?: string;
  /** How the sidebar's workspace switcher enters an environment; see `ProjectSwitcher`. */
  onEnterEnvironment?: EnterEnvironment;
};

/**
 * Blocks One's chrome for every authenticated screen.
 *
 * With menus: a 256px sidebar (a 280px sheet below 768px) and a 64px top bar with breadcrumbs from
 * the nav model; the content area scrolls under a fixed bar. Without menus: the console shell.
 * Both provide `useSetBreadcrumbTrail` and keep the sidebar layout tied to the signed-in user.
 */
export function AppShell({
  navigationMenus,
  children,
  onOpenCommands,
  topbarActions,
  preferences,
  navScope,
  tenantGroupId,
  onEnterEnvironment,
}: AppShellProps) {
  const sections = useNavSections(navigationMenus ?? [], { scope: navScope });
  // On the console shell too: it has no sidebar, but a sign-in there still loads the layout.
  useSidebarPreferencesSync(preferences);

  if (!navigationMenus) {
    return (
      <BreadcrumbTrailProvider>
        <div className="flex min-h-screen flex-col bg-[hsl(var(--surface-app))]">
          <AppTopbar showSidebarTrigger={false} actions={topbarActions} />
          <main className="flex-1">{children}</main>
        </div>
      </BreadcrumbTrailProvider>
    );
  }

  return (
    <BreadcrumbTrailProvider>
      {/* No ⌘B: there is no desktop trigger or rail to bring a hidden sidebar back. */}
      <SidebarProvider keyboardShortcut={false}>
        <AppSidebar
          sections={sections}
          onOpenCommands={onOpenCommands}
          tenantGroupId={tenantGroupId}
          onEnterEnvironment={onEnterEnvironment}
        />
        <SidebarInset className="flex h-svh min-w-0 flex-col overflow-hidden bg-[hsl(var(--surface-app))]">
          <AppTopbar sections={sections} actions={topbarActions} />
          <div
            data-slot="dashboard-main"
            className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
          >
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </BreadcrumbTrailProvider>
  );
}
