import { Link } from "react-router";
import { Logo } from "@/components/common/logo";
import { useLogo } from "@/hooks/use-logo";
import { useT } from "@/i18n";
import { CONSOLE_PATH } from "./constants";

/** The sidebar wordmark (the tenant's configured light/dark logo), linking back to the console. */
export function SidebarBrand() {
  const { t } = useT("genesis.shared");
  const { appLightLogo, appDarkLogo } = useLogo();

  return (
    <Link
      to={CONSOLE_PATH}
      aria-label={t("APP_SIDEBAR.GO_TO_CONSOLE")}
      className="flex items-center gap-3 px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Logo
        lightSrc={appLightLogo}
        darkSrc={appDarkLogo}
        alt={t("SIDEBAR.LOGO_ALT")}
        className="h-auto w-[72px]"
      />
    </Link>
  );
}
