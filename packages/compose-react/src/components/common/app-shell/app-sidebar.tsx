import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/core/sidebar";
import { useSidebar } from "@/components/core/sidebar/use-sidebar";
import { type NavSection } from "@/lib/nav/nav.types";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarCommandButton } from "./sidebar-command-button";
import { SidebarNavigation } from "./sidebar-nav-group";
import { SidebarProfile } from "./sidebar-profile";
import { type EnterEnvironment } from "./sidebar-project-switcher";
import { SidebarWorkspace } from "./sidebar-workspace";

/** Blocks One's drawer width below 768px. */
const MOBILE_WIDTH = "17.5rem";

export type AppSidebarProps = {
  /** From `useNavSections(menus)`. */
  sections: NavSection[];
  /** The "Search or jump to…" button. The host opens its command palette here. */
  onOpenCommands?: () => void;
  /** The project-overview project, when the route's `:tenantGroupId` isn't it. */
  tenantGroupId?: string;
  /** How the workspace switcher enters an environment; see `ProjectSwitcher`. */
  onEnterEnvironment?: EnterEnvironment;
};

/**
 * The application sidebar: brand, command button, workspace scope, nav groups, and the profile
 * block with theme and language controls.
 *
 * Fixed at 256px on desktop (`collapsible="offcanvas"` with no desktop trigger) and a 280px
 * slide-over sheet below 768px. Must sit inside a `SidebarProvider` (as `AppShell` does).
 */
export function AppSidebar({
  sections,
  onOpenCommands,
  tenantGroupId,
  onEnterEnvironment,
}: AppSidebarProps) {
  const { isMobile, setOpenMobile } = useSidebar();

  // Following a link inside the drawer should dismiss it.
  const closeOnNavigate = isMobile ? () => setOpenMobile(false) : undefined;

  return (
    <Sidebar
      collapsible="offcanvas"
      mobileWidth={MOBILE_WIDTH}
      className="border-r border-border/70"
    >
      <SidebarHeader className="gap-4 px-4 pb-3 pt-4">
        <SidebarBrand />
        <SidebarCommandButton onClick={onOpenCommands} />
      </SidebarHeader>

      {/* The list fades at its scrolling edges rather than being cut off by the header and
          footer. The 16px side padding is the gutter the drag handles sit in. */}
      <SidebarContent className="gap-0.5 px-4 pb-3 pt-0 [mask-image:linear-gradient(to_bottom,transparent,black_10px,black_calc(100%-16px),transparent)]">
        <SidebarWorkspace
          onNavigate={closeOnNavigate}
          tenantGroupId={tenantGroupId}
          onEnterEnvironment={onEnterEnvironment}
        />
        <SidebarNavigation sections={sections} onNavigate={closeOnNavigate} />
      </SidebarContent>

      <SidebarFooter className="shrink-0 gap-0 border-t border-border/70 px-3 pb-3 pt-2">
        <SidebarProfile />
      </SidebarFooter>
    </Sidebar>
  );
}
