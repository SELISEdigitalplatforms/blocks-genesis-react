import { type ReactNode } from "react";
import { AppSwitcher } from "@/components/common/app-switcher";
import { Notification } from "@/components/common/notification";
import { UserDropdownMenu } from "@/components/common/user-dropdown-menu/user-dropdown-menu";
import { SidebarTrigger } from "@/components/core/sidebar";
import { type NavSection } from "@/lib/nav/nav.types";
import { cn } from "@/lib/utils";
import { TopbarBreadcrumbs } from "./topbar-breadcrumbs";

export type AppTopbarProps = {
  /** Drives the breadcrumb trail. Empty on the console shell. */
  sections?: NavSection[];
  /**
   * Whether this is the sidebar shell: renders the mobile drawer trigger (which needs a
   * `SidebarProvider`). False on the console shell, which instead gets the user menu on the right.
   */
  showSidebarTrigger?: boolean;
  /** Extra controls on the right, before the notifications bell. */
  actions?: ReactNode;
  className?: string;
};

/**
 * The 64px top bar: the mobile sidebar trigger and the breadcrumbs on the left; notifications and
 * the app switcher on the right (plus the user menu on the console shell, which has no sidebar
 * footer to hold it).
 */
export function AppTopbar({
  sections = [],
  showSidebarTrigger = true,
  actions,
  className,
}: AppTopbarProps) {
  return (
    <header
      className={cn(
        "relative flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-[hsl(var(--surface-app))] px-5 md:px-8",
        className,
      )}
    >
      <div className="relative z-[1] flex min-w-0 items-center gap-3">
        {showSidebarTrigger ? (
          <SidebarTrigger className="h-9 w-9 rounded-[16px] md:hidden" />
        ) : null}
        <TopbarBreadcrumbs sections={sections} />
      </div>

      <div className="relative z-[1] flex shrink-0 items-center gap-2">
        {actions}
        <Notification />
        <AppSwitcher />
        {showSidebarTrigger ? null : (
          <div className="ml-4">
            <UserDropdownMenu showThemeToggle />
          </div>
        )}
      </div>
    </header>
  );
}
