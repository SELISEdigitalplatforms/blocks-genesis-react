import { useT } from "@/i18n";
import { useAuthStore } from "@/store/auth.store";
import { useUserStore } from "@/store/user.store";
import { Moon, Sun, Sunrise } from "lucide-react";

/** The greeting's key for an hour of the day: morning before 12, afternoon before 18. */
const greetingKey = (hour: number) => {
  if (hour < 12) return "GREETING.GOOD_MORNING";
  if (hour < 18) return "GREETING.GOOD_AFTERNOON";
  return "GREETING.GOOD_EVENING";
};

/**
 * The console's greeting, for `ConsolePage`'s `greeting`: a small time-of-day icon, the
 * greeting in a calm grey and the user's first name in the full text colour, so the name is
 * what catches the eye. The name is the profile's first name, else the first word of the
 * signed-in user's name; with neither, just the greeting.
 */
export function GreetingLine() {
  const { t } = useT("genesis.console");
  const userDetails = useUserStore((state) => state.userDetails);
  const user = useAuthStore((state) => state.user);
  const name = (
    userDetails?.firstName ||
    user?.name?.trim().split(/\s+/)[0] ||
    ""
  ).trim();
  const hour = new Date().getHours();
  const Icon = hour < 12 ? Sunrise : hour < 18 ? Sun : Moon;

  return (
    <span className="inline-flex items-center gap-2 text-[15px] leading-6">
      <Icon
        className="h-4 w-4 shrink-0 text-primary"
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span className="text-muted-foreground">
        {t(greetingKey(hour))}
        {name ? "," : ""}
      </span>
      {name && <span className="font-semibold text-high-emphasis">{name}</span>}
    </span>
  );
}
