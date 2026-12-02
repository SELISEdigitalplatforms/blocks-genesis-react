import { Link } from "react-router";
import { SidebarMenuButton } from "@/components/core/sidebar";
import { useIsActiveMenu } from "@/hooks/use-menus";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { type MenuItem } from "@/types/menu.types";

const BADGE_KEYS = {
  alpha: "APP_SIDEBAR.BADGE_ALPHA",
  beta: "APP_SIDEBAR.BADGE_BETA",
  new: "APP_SIDEBAR.BADGE_NEW",
} as const;

export type SidebarNavLinkProps = {
  item: MenuItem;
  /** Called after navigating, so the mobile drawer can close itself. */
  onNavigate?: () => void;
};

/**
 * One sidebar row. Quiet at rest (muted icon, medium-emphasis text), a warm tint on hover, and for
 * the current page (matched by path prefix) a soft primary tint with the name in primary.
 */
export function SidebarNavLink({ item, onNavigate }: SidebarNavLinkProps) {
  const { t } = useT("genesis.shared");
  const { isActivePath } = useIsActiveMenu(item.path);
  const Icon = item.icon;

  return (
    <SidebarMenuButton
      asChild
      isActive={isActivePath}
      tooltip={item.desc}
      className={cn(
        "relative h-8 w-full gap-2.5 rounded-sm px-2.5 text-[13px] text-medium-emphasis",
        "transition-colors duration-150 ease-in-out",
        "[&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
        "hover:bg-[hsl(var(--surface-warm,var(--muted)))] hover:text-high-emphasis hover:[&>svg]:text-high-emphasis",
        "data-[active=true]:bg-primary/10 data-[active=true]:font-medium data-[active=true]:text-primary",
        "data-[active=true]:[&>svg]:text-primary",
        "data-[active=true]:hover:bg-primary/15 data-[active=true]:hover:text-primary",
      )}
    >
      <Link
        to={item.path}
        onClick={onNavigate}
        aria-current={isActivePath ? "page" : undefined}
      >
        {Icon ? <Icon aria-hidden="true" /> : null}
        <span className="flex-1 truncate">{item.name}</span>
        {item.badge ? (
          <span className="rounded-full bg-[hsl(var(--lavender-soft,var(--muted)))] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-medium-emphasis">
            {t(BADGE_KEYS[item.badge])}
          </span>
        ) : null}
      </Link>
    </SidebarMenuButton>
  );
}
