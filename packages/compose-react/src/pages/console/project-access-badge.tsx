import { Badge } from "@/components/core/badge";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { LockKeyhole, UsersRound } from "lucide-react";

/** A project's access: "Shared" in a primary tint, or a quiet "Private". */
export const ProjectAccessBadge = ({ isShared }: { isShared: boolean }) => {
  const { t } = useT("genesis.console");
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        isShared
          ? "border-primary/20 bg-primary/[0.06] text-primary"
          : "text-muted-foreground",
      )}
    >
      {isShared ? (
        <UsersRound className="h-3 w-3" aria-hidden="true" />
      ) : (
        <LockKeyhole className="h-3 w-3" aria-hidden="true" />
      )}
      {isShared ? t("PROJECT_CARD.SHARED") : t("PROJECT_CARD.PRIVATE")}
    </Badge>
  );
};
