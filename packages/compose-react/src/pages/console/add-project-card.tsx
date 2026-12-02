import { ProjectCardLoadingSkeleton } from "@/components";
import { Card, CardContent } from "@/components/core/card/card";
import { cn } from "@/lib";
import { Folder3D } from "@/components/core/folder-3d";
import { useT } from "@/i18n";
import { useCreateProjectRedirect } from "./use-create-project-redirect";

export const AddProjectCard = () => {
  const { t } = useT("genesis.console");
  const { handleClick, isDisabled, isFetching } = useCreateProjectRedirect();

  if (isFetching) {
    return <ProjectCardLoadingSkeleton />;
  }

  return (
    <Card
      data-lift=""
      onClick={handleClick}
      className={cn(
        "group flex h-40 items-center justify-center rounded-sm border bg-card shadow-none transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-muted hover:shadow-md md:py-4",
        isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
      )}
      style={{ pointerEvents: isDisabled ? "none" : "auto" }}
    >
      <CardContent className="p-0 text-center">
        <div className="flex justify-center">
          <Folder3D size="lg" adding />
        </div>
        <p className="text-primary mt-2 font-bold">
          {t("ADD_PROJECT_CARD.ADD_PROJECT")}
        </p>
      </CardContent>
    </Card>
  );
};
