import type { ReactNode } from "react";
import { ChevronRight, GitBranch } from "lucide-react";
import { Button } from "@/components/core/button";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";

export type DeploymentHistoryAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
};

/** The host supplies status, formatted timing, and navigation from its own build data. */
export type DeploymentHistoryItem = {
  id: string;
  title: ReactNode;
  status: ReactNode;
  detail?: ReactNode;
  actions?: DeploymentHistoryAction[];
  startedAt: string;
  startedLabel: ReactNode;
  duration: ReactNode;
  openLabel: string;
  onOpen: () => void;
};

export type DeploymentHistoryProps = {
  items: DeploymentHistoryItem[];
  title?: string;
  description?: ReactNode;
  count?: number;
  /** An embedded latest-build section stays transparent and omits the table heading. */
  embedded?: boolean;
  footer?: ReactNode;
  footerActions?: ReactNode;
  className?: string;
};

/** Shared Blocks One history card. API calls, live timers, and paging stay in the host. */
export function DeploymentHistory({
  items,
  title,
  description,
  count,
  embedded = false,
  footer,
  footerActions,
  className,
}: DeploymentHistoryProps) {
  const { t } = useT("genesis.shared");
  return (
    <div
      data-card={embedded ? undefined : ""}
      className={cn(
        embedded
          ? "w-full bg-transparent"
          : "w-full overflow-hidden rounded-sm bg-card text-card-foreground shadow-[0_0_0_1px_hsl(var(--border))]",
        className,
      )}
    >
      {title && (
        <header className="space-y-1 px-5 py-5">
          <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.06em] text-[hsl(var(--high-emphasis))]">
            {title}
            {count !== undefined && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium tabular-nums tracking-normal text-primary">
                {count}
              </span>
            )}
          </h3>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </header>
      )}
      {!embedded && (
        <div
          aria-hidden="true"
          className="hidden grid-cols-[minmax(0,1fr)_auto_12rem_2rem] items-center gap-5 border-y border-border/60 px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-primary lg:grid"
        >
          <span>{t("DEPLOYMENT_HISTORY.DEPLOYMENT")}</span>
          <span className="w-56">{t("DEPLOYMENT_HISTORY.SECURITY_SCANS")}</span>
          <span>{t("DEPLOYMENT_HISTORY.STARTED")}</span>
          <span />
        </div>
      )}
      <div className="divide-y divide-border/50">
        {items.map((item) => (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            className="group grid cursor-pointer grid-cols-[minmax(0,1fr)_2rem] items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:grid-cols-[minmax(0,1fr)_auto_12rem_2rem] lg:gap-x-5"
            onClick={item.onOpen}
            onKeyDown={(event) => {
              if (
                event.target !== event.currentTarget ||
                (event.key !== "Enter" && event.key !== " ")
              )
                return;
              event.preventDefault();
              item.onOpen();
            }}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary"
              >
                <GitBranch className="h-4 w-4" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-medium capitalize text-[hsl(var(--high-emphasis))]">
                    {item.title}
                  </span>
                  <span className="[&>div]:rounded-full [&>div]:px-2 [&>div]:py-0.5 [&>div]:text-[11px] [&>div]:font-medium">
                    {item.status}
                  </span>
                </div>
                {item.detail && (
                  <span
                    title={item.id}
                    className="block truncate font-mono text-xs text-muted-foreground"
                  >
                    {item.detail}
                  </span>
                )}
              </div>
            </div>
            <div className="col-start-1 row-start-2 flex flex-wrap items-center gap-1.5 lg:col-start-auto lg:row-start-auto lg:w-56">
              {item.actions?.map((action) => (
                <Button
                  key={action.id}
                  type="button"
                  variant="outline"
                  className="h-7 gap-1 rounded-sm px-2.5 text-[11px] font-medium [&_img]:m-0 [&_img]:h-3.5 [&_img]:w-3.5"
                  onClick={(event) => {
                    event.stopPropagation();
                    action.onSelect();
                  }}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </Button>
              ))}
            </div>
            <div className="col-start-1 row-start-3 min-w-0 space-y-1 lg:col-start-auto lg:row-start-auto">
              <time
                dateTime={item.startedAt}
                className="block text-xs font-medium tabular-nums text-[hsl(var(--high-emphasis))]"
              >
                {item.startedLabel}
              </time>
              <span className="block text-xs tabular-nums text-muted-foreground">
                {item.duration}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="col-start-2 row-start-1 h-8 w-8 rounded-sm p-0 text-muted-foreground group-hover:text-primary lg:col-start-auto lg:row-start-auto"
              aria-label={item.openLabel}
              onClick={(event) => {
                event.stopPropagation();
                item.onOpen();
              }}
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      {(footer || footerActions) && (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-xs tabular-nums text-muted-foreground">
          {footer && <span>{footer}</span>}
          {footerActions}
        </footer>
      )}
    </div>
  );
}
