import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IProject, IProjectGroup } from "@/models/project.model";
import { ProjectSwitcher } from "./sidebar-project-switcher";

const h = vi.hoisted(() => ({ useGetProjects: vi.fn() }));
vi.mock("@/hooks/use-project", () => ({
  useGetProjects: (options: unknown) => h.useGetProjects(options),
}));

const env = (itemId: string, environment: string, tenantGroupId: string) =>
  ({
    itemId,
    environment,
    tenantGroupId,
    name: "",
    isDisabled: false,
  }) as IProject;

const groups: IProjectGroup[] = [
  {
    tenantGroupId: "tg-b",
    isShared: false,
    nonSharedProject: [],
    projects: [
      { ...env("b-prod", "prod", "tg-b"), name: "Beta" },
      { ...env("b-dev", "dev", "tg-b"), name: "Beta" },
    ],
  },
  {
    tenantGroupId: "tg-a",
    isShared: true,
    accessPolicies: ["people::view"],
    nonSharedProject: [],
    projects: [{ ...env("a-dev", "dev", "tg-a"), name: "Alpha" }],
  },
];

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

const setup = (
  props: Partial<React.ComponentProps<typeof ProjectSwitcher>> = {},
) => {
  const onNavigate = vi.fn();
  const onEnterEnvironment = vi.fn();
  render(
    <MemoryRouter initialEntries={["/app/b-dev/dashboard"]}>
      <ProjectSwitcher
        projectName="Beta"
        currentTenantGroupId="tg-b"
        currentItemId="b-dev"
        currentEnvironment="dev"
        onNavigate={onNavigate}
        onEnterEnvironment={onEnterEnvironment}
        {...props}
      />
      <Location />
    </MemoryRouter>,
  );
  return { user: userEvent.setup(), onNavigate, onEnterEnvironment };
};

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    screen.getByRole("button", { name: "Switch project or environment" }),
  );
  return screen.findByRole("dialog");
};

describe("ProjectSwitcher", () => {
  beforeEach(() => {
    h.useGetProjects.mockReturnValue({ data: groups, isLoading: false });
  });

  it("shows the project name and the current environment's tag", () => {
    setup();
    const trigger = screen.getByRole("button", {
      name: "Switch project or environment",
    });
    expect(within(trigger).getByText("Beta")).toBeInTheDocument();
    expect(trigger.querySelector("[style]")).not.toBeNull();
  });

  it("lists the current project first, then the rest, with environments dev → prod", async () => {
    const { user } = setup();
    const popover = await open(user);
    const options = within(popover)
      .getAllByRole("option")
      .map((option) => option.getAttribute("aria-label"));
    expect(options[0]).toBe("Select Beta project");
    expect(options.indexOf("Select Alpha project")).toBeGreaterThan(2);
    expect(options[1]).toMatch(/in Beta$/);
    expect(
      within(popover).getByLabelText("Current project"),
    ).toBeInTheDocument();
    expect(
      within(popover).getByLabelText("Current environment"),
    ).toBeInTheDocument();
  });

  it("enters another environment through onEnterEnvironment", async () => {
    const { user, onEnterEnvironment, onNavigate } = setup();
    const popover = await open(user);
    const prod = within(popover)
      .getAllByRole("option")
      .find(
        (option) =>
          option.getAttribute("aria-label")?.endsWith("in Beta") &&
          !within(option).queryByLabelText("Current environment"),
      );
    expect(prod).toBeDefined();
    if (prod) await user.click(prod);
    expect(onNavigate).toHaveBeenCalled();
    expect(onEnterEnvironment).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: "b-prod" }),
    );
  });

  it("opens another project on its first granted page", async () => {
    const { user } = setup();
    const popover = await open(user);
    await user.click(
      within(popover).getByRole("option", { name: "Select Alpha project" }),
    );
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/app/project/tg-a/people",
    );
  });

  it("filters by name and says when nothing matches", async () => {
    const { user } = setup();
    const popover = await open(user);
    await user.type(
      within(popover).getByPlaceholderText("Find a project…"),
      "zzz",
    );
    expect(
      within(popover).getByText("No matching projects."),
    ).toBeInTheDocument();
  });

  it("lists projects only on project-overview, and browses all projects", async () => {
    const { user, onNavigate } = setup({
      showEnvironments: false,
      currentItemId: undefined,
      currentEnvironment: undefined,
    });
    const popover = await open(user);
    expect(
      within(popover)
        .getAllByRole("option")
        .map((option) => option.getAttribute("aria-label")),
    ).toEqual(["Select Beta project", "Select Alpha project"]);
    await user.click(
      within(popover).getByRole("button", { name: "Browse all projects" }),
    );
    expect(onNavigate).toHaveBeenCalled();
    expect(screen.getByTestId("location")).toHaveTextContent("/app/console");
  });

  it("says when there are no projects", async () => {
    h.useGetProjects.mockReturnValue({ data: [], isLoading: false });
    const { user } = setup();
    const popover = await open(user);
    expect(within(popover).getByText("No projects yet.")).toBeInTheDocument();
  });
});
