import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/core/popover/popover";
import { useT } from "@/i18n";
import { ExternalLink } from "lucide-react";

type ProjectRepositoriesProps = {
  repositoryLinks?: string[];
};

type RepositoryDetails = {
  href: string;
  label: string;
};

const getRepositoryDetails = (link: string): RepositoryDetails | null => {
  try {
    const url = new URL(link);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    return {
      href: url.toString(),
      label: url.pathname.replace(/^\//, "").replace(/\/$/, "") || url.hostname,
    };
  } catch {
    return null;
  }
};

const RepositoryLink = ({ repository }: { repository: RepositoryDetails }) => (
  <a
    href={repository.href}
    target="_blank"
    rel="noopener noreferrer"
    className="flex min-w-0 items-center gap-1 rounded-sm text-[11px] leading-4 text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    title={repository.href}
  >
    <span className="truncate">{repository.label}</span>
    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
  </a>
);

/**
 * A project's connected repositories: the first as a link, the rest behind a "+N" pill. Only
 * http(s) links are shown, each once; the label is the URL's path (`owner/repo`).
 */
export const ProjectRepositories = ({
  repositoryLinks,
}: ProjectRepositoriesProps) => {
  const { t } = useT("genesis.console");
  const seen = new Set<string>();
  const repositories = (repositoryLinks ?? []).reduce<RepositoryDetails[]>(
    (items, link) => {
      const repository = getRepositoryDetails(link);
      const key = repository?.href.toLocaleLowerCase();
      if (!repository || !key || seen.has(key)) return items;

      seen.add(key);
      items.push(repository);
      return items;
    },
    [],
  );

  const [primaryRepository, ...additionalRepositories] = repositories;

  if (!primaryRepository) {
    return (
      <span className="text-xs font-normal italic leading-relaxed text-muted-foreground">
        {t("PROJECT_REPOSITORIES.NOT_CONNECTED")}
      </span>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <div className="min-w-0">
        <RepositoryLink repository={primaryRepository} />
      </div>
      {additionalRepositories.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="shrink-0 rounded-full border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
              aria-label={t("PROJECT_REPOSITORIES.SHOW_MORE", {
                count: additionalRepositories.length,
              })}
            >
              +{additionalRepositories.length}
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-72 rounded-sm border-border bg-card p-1.5 text-[11px] shadow-md"
            align="start"
          >
            <p className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("PROJECT_REPOSITORIES.ALL_REPOSITORIES")}
            </p>
            <div className="space-y-0.5">
              {repositories.map((repository) => (
                <div
                  key={repository.href}
                  className="rounded-sm px-2 py-1.5 transition-colors hover:bg-muted"
                >
                  <RepositoryLink repository={repository} />
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
};
