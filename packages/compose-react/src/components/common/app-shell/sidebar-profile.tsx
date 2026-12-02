import { ChevronsUpDown, UserRound } from "lucide-react";
import { LanguageSelector } from "@/components/common/language-selector";
import { ThemeSwitcher } from "@/components/common/theme-switcher/theme-switcher";
import { UserDropdownMenu } from "@/components/common/user-dropdown-menu/user-dropdown-menu";
import { useLanguagesStore } from "@/i18n/languages";
import { useT } from "@/i18n/use-t";
import { useUserStore } from "@/store/user.store";

/**
 * The sidebar footer: Appearance (segmented theme switcher) and Language side by side, then the
 * account row that opens the user menu.
 */
export function SidebarProfile() {
  const { t } = useT("genesis.shared");
  const { userDetails } = useUserStore();
  // The selector hides itself with fewer than two languages; its label goes with it.
  const hasLanguageChoice = useLanguagesStore(
    (state) => state.languages.length > 1,
  );

  const initials =
    `${userDetails?.firstName?.[0] ?? ""}${userDetails?.lastName?.[0] ?? ""}`.toUpperCase();
  const fullName =
    [userDetails?.firstName, userDetails?.lastName].filter(Boolean).join(" ") ||
    "—";

  return (
    <div className="flex flex-col gap-3">
      {/* One row: fixed-width theme toggle, language fills the rest. */}
      <div className="flex items-end gap-2 px-1">
        <div
          role="group"
          aria-label={t("APP_SIDEBAR.APPEARANCE")}
          className="flex shrink-0 flex-col gap-1.5"
        >
          <p className="px-1 text-xs font-medium text-muted-foreground">
            {t("APP_SIDEBAR.APPEARANCE")}
          </p>
          <ThemeSwitcher
            variant="segmented"
            className="border-0 bg-transparent shadow-[0_0_0_1px_hsl(var(--border))] [&_button[aria-pressed=true]]:bg-primary/[0.12] [&_button[aria-pressed=true]]:text-primary"
          />
        </div>
        {hasLanguageChoice ? (
          <div
            role="group"
            aria-label={t("APP_SIDEBAR.LANGUAGE")}
            className="flex min-w-0 flex-1 flex-col gap-1.5"
          >
            <p className="px-1 text-xs font-medium text-muted-foreground">
              {t("APP_SIDEBAR.LANGUAGE")}
            </p>
            <LanguageSelector
              variant="sidebar"
              className="border border-border bg-transparent shadow-none hover:bg-transparent data-[state=open]:bg-transparent"
            />
          </div>
        ) : null}
      </div>
      <div className="border-t border-border/60 pt-2">
        <UserDropdownMenu
          align="start"
          trigger={
            <button
              type="button"
              aria-label={t("USER_DROPDOWN_MENU.OPEN_MENU")}
              className="flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left transition-colors duration-150 hover:bg-[hsl(var(--surface-warm,var(--muted)))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-[hsl(var(--surface-warm,var(--muted)))]"
            >
              {userDetails?.profileImageUrl ? (
                <img
                  src={userDetails.profileImageUrl}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-border"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  {initials || (
                    <UserRound aria-hidden="true" className="h-4 w-4" />
                  )}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-high-emphasis">
                  {fullName}
                </span>
                {userDetails?.email ? (
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {userDetails.email}
                  </span>
                ) : null}
              </span>
              <ChevronsUpDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-muted-foreground"
              />
            </button>
          }
        />
      </div>
    </div>
  );
}
