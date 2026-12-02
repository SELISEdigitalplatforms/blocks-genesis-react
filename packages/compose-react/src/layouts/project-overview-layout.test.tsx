import { render, screen, within } from "@testing-library/react";
import { BookMinus, Home, Package, Settings, Users } from "lucide-react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Menu } from "@/types/menu.types";
import { useSidebarLayoutStore } from "@/store/sidebar-layout.store";
import { ProjectOverviewLayout } from "./project-overview-layout";

const h = vi.hoisted(() => ({ useGetProjects: vi.fn() }));

vi.mock("@/guards", () => ({
  ImpersonationChecker: ({ children }: { children: ReactNode }) => (
    <div data-testid="impersonation-checker">{children}</div>
  ),
  ImpersonationTerminator: ({ children }: { children: ReactNode }) => (
    <div data-testid="impersonation-terminator">{children}</div>
  ),
}));
vi.mock("@/components/common/notification", () => ({
  Notification: () => null,
}));
vi.mock("@/components/common/app-switcher", () => ({
  AppSwitcher: () => null,
}));
vi.mock("@/components/common/user-dropdown-menu/user-dropdown-menu", () => ({
  UserDropdownMenu: () => null,
}));
vi.mock("@/hooks/use-project", () => ({
  useGetProject: () => ({ data: undefined }),
  useGetProjects: (options: unknown) => h.useGetProjects(options),
}));
vi.mock("@/hooks/use-logo", () => ({
  useLogo: () => ({ appLightLogo: "light.svg", appDarkLogo: "dark.svg" }),
}));

const tg = "tg-1";
const menus: Menu[] = [
  {
    type: "menu",
    id: "overview-project",
    name: "Overview",
    path: "/app/dashboard",
    icon: Home,
  },
  {
    type: "separator",
    id: "separator-overview",
    label: "Project",
    icon: Package,
  },
  {
    type: "menu",
    id: "environments",
    name: "Environments",
    path: `/app/project/${tg}/environments`,
    icon: Package,
  },
  {
    type: "menu",
    id: "people",
    name: "People",
    path: `/app/project/${tg}/people`,
    icon: Users,
  },
  {
    type: "menu",
    id: "repositories",
    name: "Repositories",
    path: `/app/project/${tg}/repositories`,
    icon: BookMinus,
  },
  {
    type: "menu",
    id: "settings",
    name: "Project Settings",
    path: `/app/project/${tg}/settings`,
    icon: Settings,
  },
  {
    type: "menu",
    id: "subscription-usage",
    name: "Usage",
    path: `/app/project/${tg}/usage`,
    disabled: true,
  },
  { type: "separator", id: "separator-os", app: "OS", label: "Storage" },
  { type: "menu", id: "secrets", name: "Secrets", path: "/app/os/secrets" },
];

const renderLayout = (
  path: string,
  wrapper?: (content: ReactNode) => ReactNode,
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/app/project/:tenantGroupId/*"
          element={
            <ProjectOverviewLayout
              navigationMenus={menus}
              tenantGroupId={tg}
              wrapper={wrapper}
            >
              <main>project page</main>
            </ProjectOverviewLayout>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

describe("ProjectOverviewLayout", () => {
  beforeEach(() => {
    useSidebarLayoutStore.setState({
      favorites: [],
      appOrder: [],
      collapsedApps: [],
    });
    h.useGetProjects.mockReturnValue({
      data: [
        {
          tenantGroupId: tg,
          isShared: false,
          nonSharedProject: [],
          projects: [
            {
              itemId: "p-1",
              name: "Acme",
              environment: "dev",
              tenantGroupId: tg,
            },
          ],
        },
      ],
      isLoading: false,
    });
  });

  it("shows only the Project group, open on the current page", () => {
    renderLayout(`/app/project/${tg}/people`);

    const group = screen.getByRole("button", { name: "Project" });
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(
      ["Environments", "People", "Repositories", "Project Settings"].map(
        (name) => screen.getByRole("link", { name }).getAttribute("href"),
      ),
    ).toEqual([
      `/app/project/${tg}/environments`,
      `/app/project/${tg}/people`,
      `/app/project/${tg}/repositories`,
      `/app/project/${tg}/settings`,
    ]);
    expect(screen.getByRole("link", { name: "People" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    // No Overview, no app blocks, no pins, no drag handles.
    expect(
      screen.queryByRole("link", { name: "Overview" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Secrets" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Usage" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Pin / }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Reorder / }),
    ).not.toBeInTheDocument();
  });

  it("shows the project in the workspace block without an environment tag", () => {
    renderLayout(`/app/project/${tg}/environments`);
    expect(screen.getByText("Current Workspace")).toBeInTheDocument();
    const switcher = screen.getByRole("button", {
      name: "Switch project or environment",
    });
    expect(within(switcher).getByText("Acme")).toBeInTheDocument();
    expect(within(switcher).queryByText("Development")).not.toBeInTheDocument();
    expect(h.useGetProjects).toHaveBeenCalledWith({
      tenantGroupId: tg,
      enabled: true,
    });
  });

  it("reads Home / Project / page in the breadcrumbs", () => {
    renderLayout(`/app/project/${tg}/repositories`);
    const trail = screen.getByRole("navigation", { name: "breadcrumb" });
    expect(
      within(trail).getByRole("link", { name: "Home" }),
    ).toBeInTheDocument();
    expect(within(trail).getByText("Project")).toBeInTheDocument();
    expect(within(trail).getByText("Repositories")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("puts the content in the frosted frame inside the impersonation guards", () => {
    renderLayout(`/app/project/${tg}/settings`, (content) => (
      <div data-testid="wrapped">{content}</div>
    ));
    const frame = screen.getByText("project page").parentElement;
    expect(frame).toHaveClass("frost-backdrop", "frost-scope", "min-h-full");
    expect(screen.getByTestId("impersonation-terminator")).toContainElement(
      screen.getByTestId("wrapped"),
    );
    expect(screen.getByTestId("impersonation-checker")).toContainElement(
      screen.getByTestId("impersonation-terminator"),
    );
  });

  it("narrows to the project pages even off a /app/project route", () => {
    render(
      <MemoryRouter initialEntries={["/somewhere/people"]}>
        <ProjectOverviewLayout navigationMenus={menus} tenantGroupId={tg}>
          <main>project page</main>
        </ProjectOverviewLayout>
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: "Project" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Overview" }),
    ).not.toBeInTheDocument();
  });
});
