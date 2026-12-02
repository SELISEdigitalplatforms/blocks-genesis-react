import { ToggleGroup, ToggleGroupItem } from "@/components/core/toggle-group";
import { useT } from "@/i18n";
import { isApplePlatform } from "@/lib/keyboard-platform";
import { debounce } from "@/utils/functions";
import { LayoutGrid, List, Search } from "lucide-react";
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import type { ProjectViewMode } from "./use-project-list-state";

const SEARCH_DEBOUNCE_MS = 300;

/**
 * The search box's frame: a field in the frosted look (`frost-field`, and frosted.css's
 * `div.border.bg-background:has(> input)`), the input inside it see-through.
 */
const SEARCH_FIELD =
  "frost-field flex h-9 w-full min-w-0 items-center gap-2 rounded-sm border bg-background px-3 focus-within:ring-2 focus-within:ring-ring sm:w-[26rem] lg:w-[32rem]";
const SEARCH_INPUT =
  "h-full min-w-0 flex-1 bg-transparent text-sm text-high-emphasis outline-none placeholder:text-muted-foreground";
const VIEW_ITEM =
  "h-8 w-8 min-w-0 rounded-[6px] border-0 px-0 data-[state=on]:bg-muted";

type ProjectToolbarProps = {
  /** The page's primary action (Create project), placed just left of the view switcher. */
  actions?: ReactNode;
  activeEnvironmentLabel?: string;
  onClearEnvironmentFilter?: () => void;
  /**
   * Opens the host's command palette. Given, the search box is a read-only entry to it
   * (projects, environments and commands in one place); left out, it filters projects by name.
   */
  onOpenCommands?: () => void;
  /** The name filter, for hosts without a command palette. */
  searchText?: string;
  onSearchTextChange?: (value: string) => void;
  onViewModeChange: (value: ProjectViewMode) => void;
  showViewToggle?: boolean;
  viewMode: ProjectViewMode;
};

/** A plain project-name search, debounced, for hosts without a command palette. */
const ProjectSearchField = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => {
  const { t } = useT("genesis.console");
  const [text, setText] = useState(value);
  const debounced = useMemo(
    () => debounce(onChange, SEARCH_DEBOUNCE_MS),
    [onChange],
  );

  useEffect(() => setText(value), [value]);
  useEffect(() => () => debounced.cancel(), [debounced]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value);
    debounced(event.target.value);
  };

  return (
    <div className={SEARCH_FIELD}>
      <Search
        className="h-4 w-4 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        type="search"
        value={text}
        onChange={handleChange}
        placeholder={t("PROJECT_TOOLBAR.SEARCH_PLACEHOLDER")}
        aria-label={t("PROJECT_TOOLBAR.SEARCH_PLACEHOLDER")}
        className={SEARCH_INPUT}
      />
    </div>
  );
};

export const ProjectToolbar = ({
  actions,
  activeEnvironmentLabel,
  onClearEnvironmentFilter,
  onOpenCommands,
  searchText = "",
  onSearchTextChange,
  onViewModeChange,
  showViewToggle = true,
  viewMode,
}: ProjectToolbarProps) => {
  const { t } = useT("genesis.console");
  const commandSearchLabel = t("PROJECT_TOOLBAR.COMMAND_SEARCH_PLACEHOLDER");

  let search: ReactNode = null;
  if (onOpenCommands) {
    search = (
      <div className={SEARCH_FIELD}>
        <Search
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          readOnly
          value=""
          onFocus={onOpenCommands}
          onClick={onOpenCommands}
          placeholder={commandSearchLabel}
          aria-label={commandSearchLabel}
          aria-haspopup="dialog"
          className={`${SEARCH_INPUT} cursor-pointer`}
        />
        <kbd className="hidden shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
          {isApplePlatform() ? "⌘K" : "Ctrl+K"}
        </kbd>
      </div>
    );
  } else if (onSearchTextChange) {
    search = (
      <ProjectSearchField value={searchText} onChange={onSearchTextChange} />
    );
  }

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3"
      aria-label={t("PROJECT_TOOLBAR.FILTERS_ARIA")}
    >
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
        {search}
        {activeEnvironmentLabel && onClearEnvironmentFilter && (
          <button
            type="button"
            onClick={onClearEnvironmentFilter}
            aria-label={t("PROJECT_TOOLBAR.CLEAR_ENVIRONMENT_FILTER", {
              environment: activeEnvironmentLabel,
            })}
            className="inline-flex h-9 items-center gap-2 rounded-sm bg-primary/10 px-3 text-sm font-medium text-primary hover:bg-primary/15"
          >
            {activeEnvironmentLabel}
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        {actions}
        {showViewToggle && (
          <ToggleGroup
            type="single"
            variant="default"
            size="sm"
            value={viewMode}
            onValueChange={(value) => {
              if (value === "grid" || value === "list") onViewModeChange(value);
            }}
            aria-label={t("PROJECT_TOOLBAR.VIEW_ARIA")}
            className="frost-field h-9 rounded-sm border bg-background p-0.5"
          >
            <ToggleGroupItem
              value="grid"
              aria-label={t("PROJECT_TOOLBAR.GRID_VIEW")}
              className={VIEW_ITEM}
            >
              <LayoutGrid className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="list"
              aria-label={t("PROJECT_TOOLBAR.LIST_VIEW")}
              className={VIEW_ITEM}
            >
              <List className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>
    </div>
  );
};
