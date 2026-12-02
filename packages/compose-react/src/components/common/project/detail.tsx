import { useT } from "@/i18n";
import {
  Button,
  DashboardSectionCard,
  ErrorDisplayWithCard,
} from "@/components";
import { environmentOptions } from "@/constants/environment-options";
import {
  CopyToClipboardButton,
  formatFullDate,
  MaskedText,
  Skeleton,
} from "@/index";
import type { IProject } from "@/models";
import type { ReactNode } from "react";

interface ProjectDetailItemProps {
  label: string;
  children: ReactNode;
}

const ProjectDetailItem = ({ label, children }: ProjectDetailItemProps) => (
  <div className="space-y-1.5">
    <div className="text-sm font-medium text-medium-emphasis">{label}</div>
    <div className="text-sm text-high-emphasis sm:text-base">{children}</div>
  </div>
);

const LoadingSkeleton = () => {
  return (
    <div data-card="" className="rounded-lg border border-border bg-card">
      <div className="px-3 py-2.5 sm:px-4 sm:py-3">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="grid grid-cols-1 gap-4 border-t border-border px-2 py-2 sm:px-4 sm:py-3 md:grid-cols-2 md:gap-6">
        {["sk-1", "sk-2", "sk-3", "sk-4", "sk-5", "sk-6"].map((itemKey) => (
          <div key={itemKey}>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-2 h-5 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProjectDetail = ({
  project,
  isLoading,
}: {
  project?: IProject;
  isLoading: boolean;
}) => {
  const { t } = useT("genesis.shared");
  if (isLoading) return <LoadingSkeleton />;
  if (!project)
    return (
      <ErrorDisplayWithCard
        text={t("PROJECT_DETAIL.ERROR")}
        containerClassName="min-h-[20dvh]"
      />
    );

  return (
    <DashboardSectionCard
      title={t("PROJECT_DETAIL.TITLE")}
      description={t("PROJECT_DETAIL.DESCRIPTION")}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        <ProjectDetailItem label={t("common:NAME")}>
          {project?.name}
        </ProjectDetailItem>
        <ProjectDetailItem label="X-Blocks-Key">
          <div className="flex h-6 items-center gap-2">
            <CopyToClipboardButton
              textToCopy={project?.tenantId || ""}
              isHoverable
            >
              <MaskedText
                text={project?.tenantId || ""}
                showFirstN={3}
                showLastN={3}
                length={20}
              />
            </CopyToClipboardButton>
          </div>
        </ProjectDetailItem>
        <ProjectDetailItem label={t("PROJECT_DETAIL.ENVIRONMENT")}>
          {project?.environment === "prod" ? (
            <Button className="h-6 rounded-xl" size="sm" variant="default">
              {t("ENVIRONMENT_OPTIONS.PROD_LABEL")}
            </Button>
          ) : (
            <Button
              className="h-6 rounded-xl bg-blocks-btn-secondary hover:bg-blocks-btn-secondary/80"
              size="sm"
              variant="secondary"
            >
              {
                environmentOptions.find(
                  (option) => option.value === project?.environment,
                )?.label
              }
            </Button>
          )}
        </ProjectDetailItem>
        {/* <ProjectDetailItem label="Blocks Microservices Url">
          <RenderProjectUrl project={project} />
        </ProjectDetailItem> */}
        <ProjectDetailItem label={t("PROJECT_DETAIL.LAST_UPDATED")}>
          {project?.lastUpdatedDate &&
            formatFullDate(new Date(project.lastUpdatedDate))}
        </ProjectDetailItem>
        <ProjectDetailItem label={t("PROJECT_DETAIL.CREATED")}>
          {project?.createdDate &&
            formatFullDate(new Date(project.createdDate))}
        </ProjectDetailItem>
      </div>
    </DashboardSectionCard>
  );
};
