import { Fragment, useMemo } from "react";
import { Link, useLocation } from "react-router";
import { Home } from "lucide-react";
import { Logo } from "@/components/common/logo";
import { useLogo } from "@/hooks/use-logo";
import { useT } from "@/i18n";
import { type NavSection } from "@/lib/nav/nav.types";
import { findActiveItem } from "@/lib/nav/sidebar-layout";
import { cn } from "@/lib/utils";
import { useBreadcrumbTrail } from "./use-breadcrumb-trail";
import { CONSOLE_PATH } from "./constants";

export type TopbarBreadcrumbsProps = {
  /** From `useNavSections`. Empty on the console shell, where the first crumb is the logo. */
  sections: NavSection[];
  className?: string;
};

/**
 * The top bar's trail: home / group / current page, then any crumbs pages append with
 * `useSetBreadcrumbTrail`.
 *
 * Derived from the navigation model rather than from path segments: the URL carries opaque ids
 * (`/app/<itemId>/iam/user-detail/7`), while the active menu gives the group and page names.
 */
export function TopbarBreadcrumbs({
  sections,
  className,
}: TopbarBreadcrumbsProps) {
  const { t } = useT("genesis.shared");
  const { pathname } = useLocation();
  const appended = useBreadcrumbTrail();
  const { appLightLogo, appDarkLogo } = useLogo();
  const isConsoleShell = sections.length === 0;

  const active = useMemo(
    () => findActiveItem(sections, pathname),
    [sections, pathname],
  );

  const crumbs: { label: string; href?: string; key: string }[] = [];
  if (active?.section.label) {
    crumbs.push({
      label: active.section.label,
      key: `group:${active.section.id}`,
    });
  }
  if (active) {
    crumbs.push({
      label: active.item.name,
      href: active.item.path,
      key: `item:${active.item.path}`,
    });
  }
  appended.forEach((crumb, index) =>
    crumbs.push({ ...crumb, key: `extra:${index}:${crumb.label}` }),
  );

  return (
    <nav
      aria-label={t("BREADCRUMB.NAV_ARIA")}
      className={cn(
        "flex min-w-0 items-center gap-3 text-[13px] text-muted-foreground",
        className,
      )}
    >
      {/* The home icon and its separator are the first things to go on mobile. On the console
          shell the logo replaces the home icon. */}
      <Link
        to={CONSOLE_PATH}
        aria-label={
          isConsoleShell ? t("APP_TOPBAR.CONSOLE") : t("APP_TOPBAR.HOME")
        }
        className="hidden shrink-0 transition-colors hover:text-high-emphasis md:inline-flex"
      >
        {isConsoleShell ? (
          <Logo
            lightSrc={appLightLogo}
            darkSrc={appDarkLogo}
            alt={t("SIDEBAR.LOGO_ALT")}
            className="h-6 w-auto"
          />
        ) : (
          <Home aria-hidden="true" className="h-3.5 w-3.5" />
        )}
      </Link>
      {crumbs.length > 0 ? (
        <span aria-hidden="true" className="hidden text-low-emphasis md:inline">
          /
        </span>
      ) : null}

      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1;
        if (isLast) {
          return (
            <span
              key={crumb.key}
              aria-current="page"
              className="truncate font-medium text-high-emphasis"
            >
              {crumb.label}
            </span>
          );
        }
        return (
          <Fragment key={crumb.key}>
            {crumb.href ? (
              <Link
                to={crumb.href}
                className="hidden shrink-0 transition-colors hover:text-high-emphasis sm:inline"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="hidden shrink-0 sm:inline">{crumb.label}</span>
            )}
            <span
              aria-hidden="true"
              className="hidden text-low-emphasis sm:inline"
            >
              /
            </span>
          </Fragment>
        );
      })}
    </nav>
  );
}
