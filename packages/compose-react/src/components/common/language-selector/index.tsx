import { ChevronDown, Languages } from "lucide-react";
import { useLanguageSwitcher } from "@/hooks/use-language-switcher";
import { useLanguagesStore } from "@/i18n/languages";
import { useDocumentLanguage, useT } from "@/i18n/use-t";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/core/dropdown-menu/dropdown-menu";

export type LanguageSelectorProps = {
  /**
   * `default`: the compact code-and-chevron trigger for top bars and login headers.
   * `sidebar`: Blocks One's sidebar control, a framed row (language icon, the language's name,
   * chevron) opening upwards into a list that shows each language's code.
   */
  variant?: "default" | "sidebar";
  /** Replaces the default appearance (`default`) or extends it (`sidebar`). */
  className?: string;
};

/**
 * Switches the UI language among the languages of the project (from the localization
 * service). Hidden while the project offers only one language.
 */
export function LanguageSelector({
  variant = "default",
  className,
}: LanguageSelectorProps = {}) {
  const { t } = useT("genesis.shared");
  const { changeLanguage } = useLanguageSwitcher();
  const language = useDocumentLanguage();
  const languages = useLanguagesStore((state) => state.languages);

  if (languages.length < 2) return null;

  if (variant === "sidebar") {
    const languageName =
      languages.find((lang) => lang.code === language)?.title ??
      language?.toUpperCase();
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t("LANGUAGE_SELECTOR.CHANGE_LANGUAGE")}
            title={languageName}
            className={cn(
              "group relative inline-flex h-8 w-full min-w-0 shrink-0 items-center gap-1.5 rounded-sm bg-card px-2 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_hsl(var(--border))] transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-primary/[0.06] data-[state=open]:text-primary",
              className,
            )}
          >
            <Languages
              className="h-4 w-4 shrink-0 text-muted-foreground group-data-[state=open]:text-primary"
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-left">
              {languageName}
            </span>
            <ChevronDown
              className="h-3 w-3 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:duration-150 group-data-[state=open]:rotate-180 group-data-[state=open]:text-primary"
              aria-hidden
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          side="top"
          sideOffset={8}
          collisionPadding={12}
          className="sidebar-language-menu w-[var(--radix-dropdown-menu-trigger-width)] min-w-52 p-1.5 motion-reduce:animate-none"
        >
          <DropdownMenuRadioGroup
            value={language}
            onValueChange={changeLanguage}
          >
            {languages.map((lang) => {
              const isCurrent = lang.code === language;
              return (
                <DropdownMenuRadioItem
                  key={lang.code}
                  value={lang.code}
                  lang={lang.code}
                  className={cn(
                    "min-h-10 gap-3 py-2 pr-2.5 text-[13px]",
                    isCurrent &&
                      "bg-primary/[0.08] font-medium text-primary focus:bg-primary/[0.12] focus:text-primary",
                  )}
                >
                  <span className="flex-1">{lang.title}</span>
                  <span
                    aria-hidden
                    className="text-[10px] uppercase tracking-wide text-muted-foreground"
                  >
                    {lang.code}
                  </span>
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("LANGUAGE_SELECTOR.CHANGE_LANGUAGE")}
          className={cn(
            "relative z-50 inline-flex h-9 shrink-0 items-center justify-center gap-1 px-2.5 uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            className ??
              "rounded-full border border-transparent text-sm font-medium text-muted-foreground hover:border-input hover:bg-accent hover:text-accent-foreground hover:shadow-sm",
          )}
        >
          <span>{language}</span>
          <ChevronDown className="h-4 w-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={language} onValueChange={changeLanguage}>
          {languages.map((lang) => (
            <DropdownMenuRadioItem
              key={lang.code}
              value={lang.code}
              lang={lang.code}
              className={lang.code === language ? "font-semibold" : ""}
            >
              {lang.title}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
