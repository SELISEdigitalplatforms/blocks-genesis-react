import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, useNavigate } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "@/components/core/sidebar";
import { type NavSection } from "@/lib/nav/nav.types";
import { useSidebarLayoutStore } from "@/store/sidebar-layout.store";
import { SidebarNavigation } from "./sidebar-nav-group";

const agent = { id: "separator-agents", name: "Agent" };
const os = { id: "separator-os", name: "OS" };

const sections: NavSection[] = [
  {
    id: "nav-leading",
    defaultOpen: true,
    items: [
      {
        id: "overview-project",
        type: "menu",
        name: "Overview",
        path: "/app/dashboard",
      },
    ],
  },
  {
    id: "iam",
    label: "Identity & Access",
    defaultOpen: true,
    app: agent,
    items: [
      { id: "users", type: "menu", name: "Users", path: "/app/iam/user" },
      { id: "roles", type: "menu", name: "Roles", path: "/app/iam/roles" },
    ],
  },
  {
    id: "storage",
    label: "Storage",
    defaultOpen: true,
    app: os,
    items: [
      {
        id: "secrets",
        type: "menu",
        name: "Secrets",
        path: "/app/os/secrets",
        paletteName: "OS Secrets",
        badge: "beta",
      },
    ],
  },
];

function NavigationControls() {
  const navigate = useNavigate();
  return (
    <>
      <Link to="/app/iam/user-detail/123">User detail</Link>
      <button type="button" onClick={() => void navigate(-1)}>
        Back
      </button>
    </>
  );
}

function setup(pathname: string, onNavigate = vi.fn()) {
  render(
    <MemoryRouter initialEntries={[pathname]}>
      <SidebarProvider>
        <SidebarNavigation sections={sections} onNavigate={onNavigate} />
      </SidebarProvider>
      <NavigationControls />
    </MemoryRouter>,
  );
  return { user: userEvent.setup(), onNavigate };
}

const groupButton = (name: string) => screen.getByRole("button", { name });

describe("SidebarNavigation", () => {
  beforeEach(() => {
    localStorage.clear();
    useSidebarLayoutStore.setState({
      favorites: [],
      appOrder: [],
      collapsedApps: [],
      pinnedCollapsed: false,
    });
  });

  it("keeps every group closed on a page outside them, despite defaultOpen", () => {
    setup("/app/dashboard");
    expect(screen.getByRole("link", { name: "Overview" })).toBeInTheDocument();
    expect(groupButton("Identity & Access")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(groupButton("Storage")).toHaveAttribute("aria-expanded", "false");
  });

  it("opens only the group holding the current page and marks its row active", () => {
    setup("/app/iam/user-detail/123");
    expect(groupButton("Identity & Access")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(groupButton("Storage")).toHaveAttribute("aria-expanded", "false");
    const users = screen.getByRole("link", { name: "Users" });
    expect(users).toHaveAttribute("aria-current", "page");
    expect(users).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("link", { name: "Roles" })).toHaveAttribute(
      "data-active",
      "false",
    );
  });

  it("opens as an accordion, and a manual toggle lasts until the next navigation", async () => {
    const { user, onNavigate } = setup("/app/os/secrets");
    expect(groupButton("Storage")).toHaveAttribute("aria-expanded", "true");

    await user.click(groupButton("Identity & Access"));
    expect(groupButton("Identity & Access")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(groupButton("Storage")).toHaveAttribute("aria-expanded", "false");

    await user.click(screen.getByRole("link", { name: "Users" }));
    expect(onNavigate).toHaveBeenCalledOnce();
    expect(groupButton("Identity & Access")).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(groupButton("Storage")).toHaveAttribute("aria-expanded", "true");
    expect(groupButton("Identity & Access")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("puts a divider under the Overview row", () => {
    setup("/app/dashboard");
    const overview = screen.getByRole("link", { name: "Overview" });
    expect(overview.closest("div.border-b")).not.toBeNull();
  });

  it("renders a menu badge translated", () => {
    setup("/app/os/secrets");
    expect(
      within(screen.getByRole("link", { name: /Secrets/ })).getByText("Beta"),
    ).toBeInTheDocument();
  });

  it("pins a page into Pinned (by its palette name) and unpins it back", async () => {
    const { user } = setup("/app/os/secrets");
    await user.click(screen.getByRole("button", { name: "Pin Secrets" }));

    expect(useSidebarLayoutStore.getState().favorites).toEqual([
      "separator-os/secrets",
    ]);
    expect(screen.getByRole("heading", { name: "Pinned" })).toBeInTheDocument();
    expect(screen.getByLabelText("1 pinned")).toHaveTextContent("1");
    expect(
      screen.getByRole("link", { name: /OS Secrets/ }),
    ).toBeInTheDocument();
    // Moved, not copied: the OS block had only this page, so it is gone.
    expect(
      screen.queryByRole("heading", { name: "OS" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reorder OS Secrets" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Unpin OS Secrets" }));
    expect(useSidebarLayoutStore.getState().favorites).toEqual([]);
    expect(
      screen.queryByRole("heading", { name: "Pinned" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "OS" })).toBeInTheDocument();
  });

  it("does not follow the row's link when the pin is clicked", async () => {
    const { user, onNavigate } = setup("/app/dashboard");
    await user.click(groupButton("Identity & Access"));
    await user.click(screen.getByRole("button", { name: "Pin Roles" }));
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("orders app blocks by the saved order and resets it from the first heading", async () => {
    useSidebarLayoutStore.setState({ appOrder: ["separator-os"] });
    const { user } = setup("/app/dashboard");
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(["OS", "Agent"]);

    await user.click(screen.getByRole("button", { name: "Reset order" }));
    expect(useSidebarLayoutStore.getState().appOrder).toEqual([]);
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Agent", "OS"]);
    expect(screen.getByRole("button", { name: "Reset order" })).toBeDisabled();
  });

  it("folds an app block to its heading", async () => {
    const { user } = setup("/app/dashboard");
    await user.click(screen.getByRole("button", { name: "Agent" }));
    expect(useSidebarLayoutStore.getState().collapsedApps).toEqual([
      "separator-agents",
    ]);
    expect(
      screen.queryByRole("button", { name: "Identity & Access" }),
    ).not.toBeInTheDocument();
  });
});
