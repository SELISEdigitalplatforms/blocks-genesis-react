import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

const h = vi.hoisted(() => ({
  handleClick: vi.fn(),
  isDisabled: false,
  isFetching: false,
}));
const navigate = vi.fn();

vi.mock("@/pages/console/use-project-overview-redirect", () => ({
  useProjectOverviewRedirect: () => ({
    handleClick: h.handleClick,
    isDisabled: h.isDisabled,
    isFetching: h.isFetching,
  }),
}));
vi.mock("react-router", async (imp) => ({
  ...(await imp<typeof import("react-router")>()),
  useNavigate: () => navigate,
}));

import { TooltipProvider } from "@/components/core/tooltip/tooltip";
import { ProjectCard } from "@/pages/console/project-card";
import { useProjectStore } from "@/store/project.store";

const project = {
  name: "My Project",
  tenantGroupId: "tg1",
  itemId: "i1",
  environment: "prod",
};
const envA = {
  name: "A",
  tenantGroupId: "tg1",
  itemId: "iA",
  environment: "prod",
  isShared: false,
};

const wrap = (ui: ReactNode) =>
  render(
    <MemoryRouter>
      <TooltipProvider>{ui}</TooltipProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  navigate.mockReset();
  h.handleClick.mockReset();
  h.isDisabled = false;
  h.isFetching = false;
  useProjectStore.getState().resetProjectStore();
});

describe("ProjectCard", () => {
  it("renders the project name and environment badge", () => {
    wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared={false}
        description="Customer storefront"
        repositoryLinks={["https://github.com/selise/storefront"]}
      />,
    );
    expect(screen.getByText("My Project")).toBeInTheDocument();
    expect(screen.getByText("Customer storefront")).toBeInTheDocument();
    expect(screen.getByText("Repositories")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /selise\/storefront/ }),
    ).toHaveAttribute("href", "https://github.com/selise/storefront");
    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Production" }),
    ).toBeInTheDocument();
  });

  it("shows 'No environments' when there are none", () => {
    wrap(
      <ProjectCard project={project as never} projects={[]} isShared={false} />,
    );
    expect(screen.getByText("No environments")).toBeInTheDocument();
  });

  it("keeps multiple repositories compact and exposes all of them", async () => {
    const user = userEvent.setup();
    wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared={false}
        repositoryLinks={[
          "https://github.com/selise/storefront",
          "https://github.com/selise/api",
        ]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Show 1 more repository" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Show 1 more repository" }),
    );
    expect(screen.getByText("All repositories")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /selise\/api/ })).toHaveAttribute(
      "href",
      "https://github.com/selise/api",
    );
  });

  it("configures the project from the icon action and explains it in a tooltip", async () => {
    const user = userEvent.setup();
    wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared={false}
      />,
    );
    const configureButton = screen.getByRole("button", {
      name: "Configure project",
    });
    await user.hover(configureButton);
    expect(await screen.findByText("Configure Project")).toBeInTheDocument();
    fireEvent.click(configureButton);
    expect(h.handleClick).toHaveBeenCalled();
    expect(useProjectStore.getState().selectedTenantGroup).toBe("tg1");
  });

  it("configures a shared project and shows its access state", () => {
    wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared
      />,
    );

    // Upstream labels a shared project's action "Open shared project".
    fireEvent.click(
      screen.getByRole("button", { name: "Open shared project" }),
    );

    expect(h.handleClick).toHaveBeenCalled();
    expect(useProjectStore.getState().selectedTenantGroup).toBe("tg1");
    expect(screen.getByText("Shared")).toBeInTheDocument();
  });

  it("disables configuration for a shared project with nothing granted", () => {
    wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared
        canOpen={false}
      />,
    );

    expect(screen.getByText("Shared")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Project access unavailable" }),
    ).toBeDisabled();
  });

  it("navigates to an environment dashboard from its badge", async () => {
    const user = userEvent.setup();
    wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Production" }));
    expect(navigate).toHaveBeenCalledWith("/app/iA/dashboard");
  });

  it("fills each environment tag with its colour and keeps a disabled one shut", async () => {
    const user = userEvent.setup();
    wrap(
      <ProjectCard
        project={project as never}
        projects={[{ ...envA, isDisabled: true }] as never}
        isShared={false}
      />,
    );
    const production = screen.getByRole("button", { name: "Production" });
    expect(production.getAttribute("style")).toContain("background-color");
    expect(production.getAttribute("aria-disabled")).toBe("true");
    await user.click(production);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("draws the project's building only in city mode, and its folder otherwise", () => {
    const { container, rerender } = wrap(
      <ProjectCard
        project={project as never}
        projects={[envA] as never}
        isShared={false}
      />,
    );
    // The folder's pages carry data-environment; the building's floors carry data-floor.
    expect(container.querySelector("[data-environment]")).not.toBeNull();
    expect(container.querySelector("[data-floor]")).toBeNull();

    rerender(
      <MemoryRouter>
        <TooltipProvider>
          <ProjectCard
            project={project as never}
            projects={[envA] as never}
            isShared={false}
            showBuilding
          />
        </TooltipProvider>
      </MemoryRouter>,
    );
    expect(container.querySelector("[data-floor]")).not.toBeNull();
    expect(container.querySelector("[data-environment]")).toBeNull();
  });

  it("shows overflow environments behind a more badge", async () => {
    const user = userEvent.setup();
    const many = [
      envA,
      { ...envA, itemId: "i2", environment: "staging" },
      { ...envA, itemId: "i3", environment: "dev" },
      { ...envA, itemId: "i4", environment: "qa" },
    ];
    wrap(
      <ProjectCard
        project={project as never}
        projects={many as never}
        isShared={false}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Production" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Show 3 more environments" }),
    );
    expect(screen.getByText("All environments")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "qa" })).toBeInTheDocument();
  });
});
