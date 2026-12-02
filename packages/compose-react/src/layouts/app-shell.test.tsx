import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Home, Package, Users } from "lucide-react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Menu } from "@/types/menu.types";
import { useSidebarLayoutStore } from "@/store/sidebar-layout.store";
import { AppShell } from "./app-shell";

vi.mock("@/components/common/notification", () => ({
  Notification: () => <div data-testid="notification" />,
}));
vi.mock("@/components/common/app-switcher", () => ({
  AppSwitcher: () => <div data-testid="app-switcher" />,
}));
vi.mock("@/components/common/user-dropdown-menu/user-dropdown-menu", () => ({
  UserDropdownMenu: ({
    trigger,
    showThemeToggle,
  }: {
    trigger?: React.ReactNode;
    showThemeToggle?: boolean;
  }) => (
    <div
      data-testid={showThemeToggle ? "topbar-user-menu" : "sidebar-user-menu"}
    >
      {trigger}
    </div>
  ),
}));
vi.mock("@/hooks/use-project", () => ({
  useGetProject: () => ({ data: undefined }),
  useGetProjects: () => ({ data: undefined, isLoading: false }),
}));
vi.mock("@/hooks/use-logo", () => ({
  useLogo: () => ({ appLightLogo: "light.svg", appDarkLogo: "dark.svg" }),
}));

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
    id: "people",
    name: "People",
    path: "/app/project/people",
    icon: Users,
  },
  { type: "separator", id: "separator-iam", app: "Identity", label: "Access" },
  {
    type: "menu",
    id: "users",
    name: "Users",
    path: "/app/iam/user",
    icon: Users,
  },
];

const setWidth = (width: number) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
};

const renderShell = (
  path: string,
  props: Partial<React.ComponentProps<typeof AppShell>> = {},
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell {...props}>
        <span>page content</span>
      </AppShell>
    </MemoryRouter>,
  );

describe("AppShell", () => {
  beforeEach(() => {
    setWidth(1280);
    useSidebarLayoutStore.setState({
      favorites: [],
      appOrder: [],
      collapsedApps: [],
    });
  });
  afterEach(() => setWidth(1024));

  describe("with menus", () => {
    it("renders the sidebar, the top bar with breadcrumbs, and scrolling content", () => {
      renderShell("/app/iam/user", {
        navigationMenus: menus,
        topbarActions: <button type="button">Extra</button>,
      });

      expect(
        screen.getByText("page content").closest("[data-slot=dashboard-main]"),
      ).toHaveClass("overflow-y-auto");
      // Dashboard scope: the project-overview ids are dropped.
      expect(
        screen.queryByRole("link", { name: "People" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Overview" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(
        screen.getByRole("heading", { name: "Identity" }),
      ).toBeInTheDocument();

      const trail = screen.getByRole("navigation", { name: "breadcrumb" });
      expect(within(trail).getByRole("link", { name: "Home" })).toHaveAttribute(
        "href",
        "/app/console",
      );
      expect(within(trail).getByText("Access")).toBeInTheDocument();
      expect(within(trail).getByText("Users")).toHaveAttribute(
        "aria-current",
        "page",
      );

      expect(screen.getByRole("button", { name: "Extra" })).toBeInTheDocument();
      expect(screen.getByTestId("notification")).toBeInTheDocument();
      expect(screen.getByTestId("app-switcher")).toBeInTheDocument();
      // The user menu lives in the sidebar footer, not the top bar.
      expect(screen.getByTestId("sidebar-user-menu")).toBeInTheDocument();
      expect(screen.queryByTestId("topbar-user-menu")).not.toBeInTheDocument();
    });

    it("calls onOpenCommands from the search button", async () => {
      const onOpenCommands = vi.fn();
      renderShell("/app/dashboard", { navigationMenus: menus, onOpenCommands });
      await userEvent.click(
        screen.getByRole("button", { name: /Search or jump to/ }),
      );
      expect(onOpenCommands).toHaveBeenCalledOnce();
    });

    it("does not collapse on Cmd+B", () => {
      renderShell("/app/dashboard", { navigationMenus: menus });
      fireEvent.keyDown(window, { key: "b", metaKey: true });
      expect(document.querySelector("[data-state=expanded]")).not.toBeNull();
      expect(document.querySelector("[data-state=collapsed]")).toBeNull();
    });

    it("shows the project pages only on project routes", () => {
      renderShell("/app/project/tg-1/people", { navigationMenus: menus });
      expect(screen.getByRole("link", { name: "People" })).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Overview" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Users" }),
      ).not.toBeInTheDocument();
    });

    it("below 768px renders the sidebar as a sheet that a link closes", async () => {
      setWidth(500);
      const user = userEvent.setup();
      renderShell("/app/dashboard", { navigationMenus: menus });

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      const sheet = await screen.findByRole("dialog");
      expect(sheet).toHaveStyle({ "--sidebar-width": "17.5rem" });

      await user.click(within(sheet).getByRole("link", { name: "Overview" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });
  });

  describe("without menus (console shell)", () => {
    it("renders a top bar with the logo crumb and the user menu, and no sidebar", () => {
      renderShell("/app/console");

      expect(
        screen.getByText("page content").closest("main"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Search or jump to/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Toggle Sidebar" }),
      ).not.toBeInTheDocument();
      const trail = screen.getByRole("navigation", { name: "breadcrumb" });
      const logoCrumb = within(trail).getByRole("link", { name: "Console" });
      expect(within(logoCrumb).getAllByRole("img")[0]).toHaveAttribute(
        "src",
        "light.svg",
      );
      expect(screen.getByTestId("topbar-user-menu")).toBeInTheDocument();
      expect(screen.queryByTestId("sidebar-user-menu")).not.toBeInTheDocument();
    });
  });
});
