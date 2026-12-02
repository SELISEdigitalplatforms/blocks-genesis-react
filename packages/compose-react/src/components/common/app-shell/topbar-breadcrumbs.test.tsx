import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { type NavSection } from "@/lib/nav/nav.types";
import { BreadcrumbTrailProvider } from "./breadcrumb-trail-context";
import { useSetBreadcrumbTrail, type TrailCrumb } from "./use-breadcrumb-trail";
import { TopbarBreadcrumbs } from "./topbar-breadcrumbs";

vi.mock("@/hooks/use-logo", () => ({
  useLogo: () => ({ appLightLogo: "light.svg", appDarkLogo: "dark.svg" }),
}));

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
    items: [
      { id: "users", type: "menu", name: "Users", path: "/app/iam/user" },
      {
        id: "user-roles",
        type: "menu",
        name: "User roles",
        path: "/app/iam/user-roles",
      },
    ],
  },
];

function Publisher({
  crumbs,
  keyed,
}: {
  crumbs: TrailCrumb[];
  keyed?: boolean;
}) {
  if (keyed) {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- fixed per render in these tests
    useSetBreadcrumbTrail("detail", crumbs);
  } else {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- fixed per render in these tests
    useSetBreadcrumbTrail(crumbs);
  }
  return null;
}

function Toggle({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setShown(false)}>
        hide
      </button>
      {shown ? children : null}
    </>
  );
}

const renderTrail = (
  path: string,
  extra?: React.ReactNode,
  navSections = sections,
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <BreadcrumbTrailProvider>
        <TopbarBreadcrumbs sections={navSections} />
        {extra}
      </BreadcrumbTrailProvider>
    </MemoryRouter>,
  );

const trail = () => screen.getByRole("navigation", { name: "breadcrumb" });

describe("TopbarBreadcrumbs", () => {
  it("reads home / group / page from the nav model, longest prefix winning", () => {
    renderTrail("/app/iam/user-roles/7");
    expect(within(trail()).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/app/console",
    );
    expect(within(trail()).getByText("Identity & Access")).toBeInTheDocument();
    expect(within(trail()).getByText("User roles")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(trail()).queryByText("Users")).not.toBeInTheDocument();
  });

  it("shows no group crumb for an unlabelled section", () => {
    renderTrail("/app/dashboard");
    expect(within(trail()).getByText("Overview")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(trail()).getAllByText("/")).toHaveLength(1);
  });

  it("appends crumbs a page publishes, linking the page crumb, and withdraws them on unmount", async () => {
    renderTrail(
      "/app/iam/user-detail/7",
      <Toggle>
        <Publisher crumbs={[{ label: "Ada Lovelace" }]} />
      </Toggle>,
    );
    expect(
      within(trail()).getByRole("link", { name: "Users" }),
    ).toHaveAttribute("href", "/app/iam/user");
    expect(within(trail()).getByText("Ada Lovelace")).toHaveAttribute(
      "aria-current",
      "page",
    );

    await userEvent.click(screen.getByRole("button", { name: "hide" }));
    expect(within(trail()).queryByText("Ada Lovelace")).not.toBeInTheDocument();
    expect(within(trail()).getByText("Users")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("accepts an explicit publisher key", () => {
    renderTrail(
      "/app/iam/user",
      <Publisher keyed crumbs={[{ label: "Roles", href: "/r" }]} />,
    );
    expect(within(trail()).getByText("Roles")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows the logo as the first crumb on the console shell", () => {
    renderTrail("/app/console", null, []);
    const logo = within(trail()).getByRole("link", { name: "Console" });
    expect(within(logo).getAllByRole("img")[0]).toHaveAttribute(
      "src",
      "light.svg",
    );
  });

  it("is a no-op outside a provider", () => {
    render(<Publisher crumbs={[{ label: "x" }]} />);
    expect(screen.queryByText("x")).not.toBeInTheDocument();
  });
});
