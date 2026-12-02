import type { IProjectGroup } from "@/models";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SelfProject } from "./self-project";

const h = vi.hoisted(() => ({ getProjects: vi.fn(), createClick: vi.fn() }));

vi.mock("@/hooks/use-project", () => ({
  useGetProjects: () => h.getProjects(),
}));
vi.mock("@/components/common/project", () => ({
  ProjectCardLoadingSkeleton: () => <div data-testid="skeleton" />,
  ProjectListRowLoadingSkeleton: () => <div data-testid="list-skeleton" />,
}));
vi.mock("@/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks")>()),
  useIsMobile: () => false,
  usePopoverWidth: () => [{ current: null }, undefined],
}));
vi.mock("./project-card", () => ({
  ProjectCard: ({
    project,
    canOpen,
  }: {
    project: { name: string };
    canOpen?: boolean;
  }) => (
    <div data-testid="project-card" data-can-open={String(canOpen)}>
      {project.name}
    </div>
  ),
}));
vi.mock("./use-create-project-redirect", () => ({
  useCreateProjectRedirect: () => ({
    handleClick: h.createClick,
    isDisabled: false,
    isFetching: false,
  }),
}));
vi.mock("./city/project-city", () => ({
  ProjectCitySkeleton: () => <div data-testid="project-city-skeleton" />,
  ProjectCity: ({
    groups,
    environmentFilter,
  }: {
    groups: IProjectGroup[];
    environmentFilter?: string;
  }) => (
    <div data-testid="project-city" data-filter={environmentFilter ?? ""}>
      {groups.length} towers
    </div>
  ),
}));
vi.mock("./project-list", () => ({
  ProjectList: ({ projectGroups }: { projectGroups: IProjectGroup[] }) => (
    <div data-testid="project-list">
      {projectGroups.map((projectGroup) => (
        <div key={projectGroup.tenantGroupId} data-testid="list-project">
          {projectGroup.projects[0]?.name}
        </div>
      ))}
    </div>
  ),
}));

const group = (
  id: string,
  name: string,
  environment = "dev",
  lastUpdatedDate = "2026-09-01T00:00:00.000Z",
) => ({
  tenantGroupId: id,
  projects: [
    {
      environment,
      itemId: `${id}-${environment}`,
      lastUpdatedDate,
      name,
      tenantGroupId: id,
      tenantId: id,
    },
  ],
  nonSharedProject: [],
  isShared: false,
});

const sharedGroup = (id: string, name: string, accessPolicies?: string[]) => ({
  ...group(id, name),
  isShared: true,
  accessPolicies,
});

describe("SelfProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("shows the grid loading skeletons while fetching in grid view, keeping static chrome visible", () => {
    h.getProjects.mockReturnValue({ isLoading: true, isFetching: true });

    render(<SelfProject onOpenCommands={vi.fn()} />);

    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("list-skeleton")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your projects" }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Search projects, environments, and commands",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Grid view" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("project-card")).not.toBeInTheDocument();
  });

  it("shows the list loading skeletons while fetching in list view", () => {
    localStorage.setItem(
      "console:projectsViewMode",
      JSON.stringify({ value: "list" }),
    );
    h.getProjects.mockReturnValue({ isLoading: true, isFetching: true });

    render(<SelfProject onOpenCommands={vi.fn()} />);

    expect(screen.getAllByTestId("list-skeleton").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("skeleton")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your projects" }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Search projects, environments, and commands",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "List view" }),
    ).toBeInTheDocument();
  });

  it("renders the welcome card when empty and creation is allowed", () => {
    h.getProjects.mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
    });

    render(
      <MemoryRouter>
        <SelfProject canCreateProject />
      </MemoryRouter>,
    );

    expect(screen.getByText("Welcome to SELISE Blocks")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create a project" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Workspace console")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your projects" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Create, configure, and manage your Blocks projects in one place.",
      ),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Total projects")).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText(
        "Search projects, environments, and commands",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("radio", { name: "List view" }),
    ).not.toBeInTheDocument();
  });

  it("renders a plain empty state with no create action when creation isn't allowed", () => {
    h.getProjects.mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject onOpenCommands={vi.fn()} />);

    expect(screen.getByText("No projects yet")).toBeInTheDocument();
    expect(
      screen.queryByText("Welcome to SELISE Blocks"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Create a project" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Workspace console")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your projects" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Total projects")).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Search projects, environments, and commands",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("radio", { name: "Grid view" }),
    ).not.toBeInTheDocument();
  });

  it("defaults to the grid with compact project stats and a create action", () => {
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha"), group("g2", "Beta")],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject onOpenCommands={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Your projects" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "All projects" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByTestId("project-card")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Create project" }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Search projects, environments, and commands",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Environment" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Grid view" })).toHaveAttribute(
      "data-state",
      "on",
    );
  });

  it("counts production and shared projects once even with multiple environments", () => {
    const production = group("g1", "Alpha", "prod");
    production.projects.push({
      ...production.projects[0]!,
      itemId: "g1-dev",
      environment: "dev",
    });
    h.getProjects.mockReturnValue({
      data: [production, sharedGroup("g2", "Beta")],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);

    expect(screen.getByText("Total projects").parentElement).toHaveTextContent(
      "2",
    );
    expect(screen.getByText("Production").parentElement).toHaveTextContent("1");
    expect(screen.getByText("Shared").parentElement).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));
    expect(h.createClick).toHaveBeenCalledOnce();
  });

  it("opens the command palette from the project search field", async () => {
    const user = userEvent.setup();
    const onOpenCommands = vi.fn();
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha Portal"), group("g2", "Beta Service")],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject onOpenCommands={onOpenCommands} />);
    await user.click(
      screen.getByRole("searchbox", {
        name: "Search projects, environments, and commands",
      }),
    );

    expect(onOpenCommands).toHaveBeenCalled();
    expect(screen.getAllByTestId("project-card")).toHaveLength(2);
  });

  it("shows and clears an environment filter selected from the palette", async () => {
    const user = userEvent.setup();
    const onClearEnvironmentFilter = vi.fn();
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha", "prod"), group("g2", "Beta", "dev")],
      isLoading: false,
      isFetching: false,
    });

    render(
      <SelfProject
        canCreateProject
        environmentFilter="prod"
        onClearEnvironmentFilter={onClearEnvironmentFilter}
      />,
    );

    expect(screen.getAllByTestId("project-card")).toHaveLength(1);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: "Clear Production environment filter",
      }),
    );
    expect(onClearEnvironmentFilter).toHaveBeenCalledOnce();
  });

  it("keeps the workspace city hidden unless it has been asked for", () => {
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha", "prod")],
      isLoading: false,
      isFetching: false,
    });
    render(<SelfProject canCreateProject />);
    expect(screen.queryByTestId("project-city")).toBeNull();
  });

  it("leads with the workspace city above the cards, sharing the environment filter", () => {
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha", "prod"), group("g2", "Beta", "dev")],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject environmentFilter="prod" showCity />);

    const city = screen.getByTestId("project-city");
    // The city shows the whole workspace even while the grid below is filtered.
    expect(city).toHaveTextContent("2 towers");
    expect(city.getAttribute("data-filter")).toBe("prod");
    const [card] = screen.getAllByTestId("project-card");
    expect(
      city.compareDocumentPosition(card as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("persists list view", async () => {
    const user = userEvent.setup();
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha"), group("g2", "Beta", "test")],
      isLoading: false,
      isFetching: false,
    });

    const first = render(<SelfProject canCreateProject />);
    await user.click(screen.getByRole("radio", { name: "List view" }));
    expect(screen.getAllByTestId("list-project")).toHaveLength(2);
    first.unmount();

    render(<SelfProject canCreateProject />);
    expect(screen.getByTestId("project-list")).toBeInTheDocument();
    expect(screen.getAllByTestId("list-project")).toHaveLength(2);
    expect(
      JSON.parse(localStorage.getItem("console:projectsViewMode") || ""),
    ).toMatchObject({ value: "list" });
  });

  it("orders both views by most recently updated by default", () => {
    localStorage.setItem(
      "console:projectsViewMode",
      JSON.stringify({ value: "list" }),
    );
    h.getProjects.mockReturnValue({
      data: [
        group("g1", "Alpha", "dev", "2026-08-01T00:00:00.000Z"),
        group("g2", "Beta", "test", "2026-09-01T00:00:00.000Z"),
      ],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);
    expect(
      screen.getAllByTestId("list-project").map((row) => row.textContent),
    ).toEqual(["Beta", "Alpha"]);

    fireEvent.click(screen.getByRole("radio", { name: "Grid view" }));
    expect(
      screen.getAllByTestId("project-card").map((card) => card.textContent),
    ).toEqual(["Beta", "Alpha"]);
  });

  it("disables the create action and explains the project limit in a tooltip", async () => {
    const user = userEvent.setup();
    const groups = Array.from({ length: 10 }, (_v, i) =>
      group(`g${i}`, `P${i}`),
    );
    h.getProjects.mockReturnValue({
      data: groups,
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);

    const createButton = screen.getByRole("button", { name: "Create project" });
    expect(createButton).toBeDisabled();
    // It lives in the toolbar, just left of the grid/list switcher.
    const toolbar = screen.getByLabelText("Project search and view");
    expect(toolbar).toContainElement(createButton);
    const viewSwitcher = screen.getByRole("radiogroup", {
      name: "Project view",
    });
    expect(
      createButton.compareDocumentPosition(viewSwitcher) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.queryByText(
        "Please delete an existing project to create a new one.",
      ),
    ).not.toBeInTheDocument();

    await user.hover(createButton.parentElement as HTMLElement);
    expect(
      await screen.findByText(
        "Please delete an existing project to create a new one.",
      ),
    ).toBeInTheDocument();
  });

  it("keeps the ten-group limit in list view", async () => {
    const user = userEvent.setup();
    const groups = Array.from({ length: 10 }, (_value, index) =>
      group(`g${index}`, `P${index}`, index < 3 ? "dev" : "test"),
    );
    h.getProjects.mockReturnValue({
      data: groups,
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);
    await user.click(screen.getByRole("radio", { name: "List view" }));

    expect(screen.getAllByTestId("list-project")).toHaveLength(10);
    expect(
      screen.getByRole("button", { name: "Create project" }),
    ).toBeDisabled();
    expect(
      screen.queryByText(
        "Please delete an existing project to create a new one.",
      ),
    ).not.toBeInTheDocument();
  });

  it("does not count shared projects toward the ten-project creation limit", () => {
    const ownedGroups = Array.from({ length: 9 }, (_value, index) =>
      group(`owned-${index}`, `Owned ${index}`),
    );
    const sharedGroups = Array.from({ length: 3 }, (_value, index) =>
      sharedGroup(`shared-${index}`, `Shared ${index}`),
    );
    h.getProjects.mockReturnValue({
      data: [...ownedGroups, ...sharedGroups],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);

    expect(
      screen.getByRole("button", { name: "Create project" }),
    ).toBeEnabled();
  });

  it("lets a card be opened unless it is shared with nothing granted", () => {
    h.getProjects.mockReturnValue({
      data: [
        group("g1", "Owned"),
        sharedGroup("g2", "Granted", ["people::view"]),
        sharedGroup("g3", "Grantless", []),
        sharedGroup("g4", "Unknown"),
      ],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);

    const canOpen = screen
      .getAllByTestId("project-card")
      .map((card) => card.getAttribute("data-can-open"));

    // The last is an API older than `accessPolicies`: unknown reads as open, not as denied.
    expect(canOpen).toEqual(["true", "true", "false", "true"]);
  });

  it("greets with the host's line, or names the console without one", () => {
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha")],
      isLoading: false,
      isFetching: false,
    });

    const { unmount } = render(<SelfProject />);
    expect(screen.getByText("Workspace console")).toBeInTheDocument();
    unmount();

    render(<SelfProject greeting="Good morning, Ada" />);
    expect(screen.getByText("Good morning, Ada")).toBeInTheDocument();
    expect(screen.queryByText("Workspace console")).not.toBeInTheDocument();
  });

  it("searches project names itself when the host has no command palette", async () => {
    const user = userEvent.setup();
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha Portal"), group("g2", "Beta Service")],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);
    await user.type(
      screen.getByRole("searchbox", { name: "Search projects..." }),
      "Alpha",
    );

    await waitFor(() =>
      expect(screen.getAllByTestId("project-card")).toHaveLength(1),
    );
    expect(screen.getByText("Alpha Portal")).toBeInTheDocument();
  });

  it("explains a name search with no matches and clears it", async () => {
    const user = userEvent.setup();
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha Portal"), group("g2", "Beta Service")],
      isLoading: false,
      isFetching: false,
    });

    render(<SelfProject canCreateProject />);
    await user.type(
      screen.getByRole("searchbox", { name: "Search projects..." }),
      "zzzz",
    );

    expect(
      await screen.findByText("No projects match your search"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getAllByTestId("project-card")).toHaveLength(2);
    expect(
      screen.getByRole("searchbox", { name: "Search projects..." }),
    ).toHaveValue("");
  });

  it("explains an environment filter with no matches and offers to clear it", async () => {
    const user = userEvent.setup();
    const onClearEnvironmentFilter = vi.fn();
    h.getProjects.mockReturnValue({
      data: [group("g1", "Alpha", "dev")],
      isLoading: false,
      isFetching: false,
    });

    render(
      <SelfProject
        canCreateProject
        environmentFilter="prod"
        onClearEnvironmentFilter={onClearEnvironmentFilter}
        onOpenCommands={vi.fn()}
      />,
    );

    expect(
      screen.getByText("No projects have a Production environment."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(onClearEnvironmentFilter).toHaveBeenCalledOnce();
  });
});
