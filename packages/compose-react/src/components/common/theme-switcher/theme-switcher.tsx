import { useT, type TFunction } from "@/i18n";
import { ChevronDown, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/core/dropdown-menu/dropdown-menu";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";

type ThemeOption = "light" | "dark" | "system";

const OPTIONS = {
  system: { Icon: Monitor },
  light: { Icon: Sun },
  dark: { Icon: Moon },
} satisfies Record<ThemeOption, { Icon: LucideIcon }>;

const getLabel = (t: TFunction, option: ThemeOption) => {
  switch (option) {
    case "system":
      return t("THEME_SWITCHER.AUTO");
    case "light":
      return t("THEME_SWITCHER.LIGHT");
    default:
      return t("THEME_SWITCHER.DARK");
  }
};

const OPTION_ORDER: ThemeOption[] = ["system", "light", "dark"];

/** Layout, positioning and focus behavior — kept regardless of `className`. */
const TRIGGER_BASE_CLASSES =
  "relative z-50 inline-flex h-9 items-center justify-center gap-1 px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
/** Default typography, dropped entirely when the caller supplies its own `className`. */
const TRIGGER_DEFAULT_TYPOGRAPHY_CLASSES =
  "text-sm font-medium text-muted-foreground hover:text-foreground";

export type ThemeSwitcherProps = {
  /**
   * Replaces the default typography (font size/weight/color) so the trigger can match a
   * surrounding nav's own styling. Layout, positioning and the focus ring are unaffected.
   */
  className?: string;
  /** Set to false where the surrounding nav already reads as a menu (e.g. a bespoke navbar). */
  showChevron?: boolean;
  /**
   * `dropdown` (default): an icon button opening a menu. `segmented`: three inline icon buttons
   * (light, dark, system), the current one `aria-pressed`, as in Blocks One's sidebar footer.
   */
  variant?: "dropdown" | "segmented";
  /** `segmented` only: show each mode's name beside its icon. */
  showLabels?: boolean;
};

const SEGMENT_ORDER: ThemeOption[] = ["light", "dark", "system"];

const SEGMENT_KEYS = {
  light: {
    aria: "THEME_SWITCHER.USE_LIGHT",
    title: "THEME_SWITCHER.LIGHT_MODE",
  },
  dark: { aria: "THEME_SWITCHER.USE_DARK", title: "THEME_SWITCHER.DARK_MODE" },
  system: {
    aria: "THEME_SWITCHER.USE_SYSTEM",
    title: "THEME_SWITCHER.FOLLOW_SYSTEM",
  },
} satisfies Record<ThemeOption, { aria: string; title: string }>;

export function ThemeSwitcher({
  className,
  showChevron = true,
  variant = "dropdown",
  showLabels = false,
}: ThemeSwitcherProps = {}) {
  const { t } = useT("genesis.shared");
  const { theme, setTheme } = useTheme();
  const { Icon: ThemeIcon } = OPTIONS[theme];

  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label={t("THEME_SWITCHER.CHANGE_THEME")}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-0.5 rounded-sm border-0 bg-transparent p-0.5 shadow-none",
          showLabels &&
            "flex h-10 w-full gap-1 bg-[hsl(var(--surface-warm,var(--muted))/0.8)] p-1",
          className,
        )}
      >
        {SEGMENT_ORDER.map((value) => {
          const { Icon } = OPTIONS[value];
          const label = getLabel(t, value);
          const isActive = theme === value;
          return (
            <button
              key={value}
              type="button"
              aria-label={showLabels ? label : t(SEGMENT_KEYS[value].aria)}
              aria-pressed={isActive}
              title={t(SEGMENT_KEYS[value].title)}
              onClick={() => setTheme(value)}
              className={cn(
                "inline-flex h-6 w-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-high-emphasis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                showLabels &&
                  "h-8 w-auto min-w-0 flex-1 gap-1.5 rounded-[5px] px-1.5 text-xs font-medium",
                isActive
                  ? cn(
                      "bg-card text-high-emphasis",
                      showLabels && "text-primary shadow-sm",
                    )
                  : "hover:bg-card/60",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {showLabels && <span>{label}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("THEME_SWITCHER.CHANGE_THEME")}
          className={cn(
            TRIGGER_BASE_CLASSES,
            className ?? TRIGGER_DEFAULT_TYPOGRAPHY_CLASSES,
          )}
        >
          <ThemeIcon className="h-4 w-4" aria-hidden />
          {showChevron && (
            <ChevronDown
              className="h-3.5 w-3.5 text-muted-foreground"
              aria-hidden
            />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          {t("THEME_SWITCHER.APPEARANCE")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => setTheme(value as ThemeOption)}
        >
          {OPTION_ORDER.map((value) => {
            const { Icon } = OPTIONS[value];
            const label = getLabel(t, value);
            const isActive = value === theme;

            return (
              <DropdownMenuRadioItem
                key={value}
                value={value}
                className={cn(
                  "gap-2 border border-transparent py-2 hover:border-input",
                  isActive && "text-primary",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4",
                    isActive ? "text-foreground" : "text-muted-foreground",
                  )}
                  aria-hidden
                />
                <span className={cn(isActive && "text-foreground font-medium")}>
                  {label}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
