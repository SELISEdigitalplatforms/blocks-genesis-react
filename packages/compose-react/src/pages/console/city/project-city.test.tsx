import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import type { IProjectGroup } from "@/models";

const navigate = vi.fn();
const openOverview = vi.hoisted(() => vi.fn());
vi.mock("@/pages/console/use-project-overview-redirect", () => ({
  useProjectOverviewRedirect: ({
    tenantGroupId,
  }: {
    tenantGroupId: string;
  }) => ({
    handleClick: () => openOverview(tenantGroupId),
    isDisabled: false,
    isFetching: false,
  }),
}));
vi.mock("react-router", async (imp) => ({
  ...(await imp<typeof import("react-router")>()),
  useNavigate: () => navigate,
}));

import { ProjectCity } from "@/pages/console/city/project-city";
import { useProjectStore } from "@/store/project.store";

const groups = [
  {
    tenantGroupId: "tg-acme",
    isShared: false,
    nonSharedProject: [],
    projects: [
      {
        itemId: "a-dev",
        tenantGroupId: "tg-acme",
        name: "Acme",
        environment: "dev",
        applications: [],
      },
      {
        itemId: "a-prod",
        tenantGroupId: "tg-acme",
        name: "Acme",
        environment: "prod",
        applications: [{ domain: "acme.com" }],
      },
      {
        itemId: "a-stg",
        tenantGroupId: "tg-acme",
        name: "Acme",
        environment: "stg",
        isDisabled: true,
        applications: [],
      },
    ],
  },
] as unknown as IProjectGroup[];

const renderCity = (props: Partial<Parameters<typeof ProjectCity>[0]> = {}) =>
  render(
    <MemoryRouter>
      <ProjectCity
        groups={groups}
        activeProjectId={null}
        onActiveProjectChange={() => {}}
        {...props}
      />
    </MemoryRouter>,
  );

const floor = (container: HTMLElement, environment: string) =>
  container.querySelector(`[data-floor="${environment}"]`) as Element;

beforeEach(() => {
  navigate.mockReset();
  openOverview.mockReset();
  useProjectStore.getState().resetProjectStore();
});

describe("ProjectCity", () => {
  it("enters an environment straight from its floor", () => {
    const { container } = renderCity();
    fireEvent.click(floor(container, "prod"));

    expect(navigate).toHaveBeenCalledWith("/app/a-prod/dashboard");
    expect(useProjectStore.getState().selectedProject?.itemId).toBe("a-prod");
  });

  it("opens the project overview from the building itself, but not from a floor", () => {
    const { container } = renderCity();
    fireEvent.click(floor(container, "prod"));
    expect(openOverview).not.toHaveBeenCalled();

    fireEvent.click(
      container.querySelector('[data-tower="tg-acme"]') as Element,
    );
    expect(openOverview).toHaveBeenCalledWith("tg-acme");
    expect(useProjectStore.getState().selectedTenantGroup).toBe("tg-acme");
  });

  it("opens the project overview from the 2D building and its name", async () => {
    const user = userEvent.setup();
    renderCity();
    await user.click(screen.getByRole("radio", { name: "2D view" }));
    await user.click(
      await screen.findByRole("button", { name: "Open Acme project" }),
    );
    expect(openOverview).toHaveBeenCalledWith("tg-acme");

    openOverview.mockReset();
    await user.click(
      screen.getByRole("button", { name: "Open Production in Acme, 1 domain" }),
    );
    expect(openOverview).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "3D view" }));
  });

  it("does not open a disabled environment's floor", () => {
    const { container } = renderCity();
    fireEvent.click(floor(container, "stg"));
    expect(navigate).not.toHaveBeenCalled();
  });

  it("keeps the footer still while the scene names the floor under the pointer", () => {
    const { container } = renderCity({ activeProjectId: "tg-acme" });
    const footer = () =>
      container.querySelector("figcaption")?.textContent ?? "";
    const before = footer();
    fireEvent.pointerEnter(floor(container, "prod"));

    expect(footer()).toBe(before);
    expect(before).toContain("A tower per project");
    const labels = Array.from(container.querySelectorAll("svg text")).map(
      (text) => text.textContent,
    );
    expect(labels).toContain("Production");
  });

  it("moves a nearer building aside, so a taller tower's lower floors stay reachable", () => {
    const district = ["a", "b", "c", "d"].map((id) => ({
      tenantGroupId: `tg-${id}`,
      isShared: false,
      nonSharedProject: [],
      projects: (id === "a" ? ["dev", "stg", "prod"] : ["dev"]).map(
        (environment) => ({
          itemId: `${id}-${environment}`,
          tenantGroupId: `tg-${id}`,
          name: id,
          environment,
          applications: [],
        }),
      ),
    })) as unknown as IProjectGroup[];
    const { container, rerender } = render(
      <MemoryRouter>
        <ProjectCity
          groups={district}
          activeProjectId={null}
          onActiveProjectChange={() => {}}
        />
      </MemoryRouter>,
    );
    expect(
      container
        .querySelector('[data-tower="tg-d"]')
        ?.getAttribute("data-occluding"),
    ).toBeNull();

    rerender(
      <MemoryRouter>
        <ProjectCity
          groups={district}
          activeProjectId="tg-a"
          onActiveProjectChange={() => {}}
        />
      </MemoryRouter>,
    );
    const front = container.querySelector('[data-tower="tg-d"]');
    expect(front?.getAttribute("data-occluding")).toBe("true");
    expect(front?.getAttribute("class")).toContain("pointer-events-none");
  });

  it("names the floor under the pointer with a tag beside it", () => {
    const { container } = renderCity({ activeProjectId: "tg-acme" });
    fireEvent.pointerEnter(floor(container, "prod"));
    const labels = Array.from(container.querySelectorAll("svg text")).map(
      (text) => text.textContent,
    );
    expect(labels).toContain("Production");
  });

  it("reports the hovered tower, so its card can highlight", () => {
    const onActiveProjectChange = vi.fn();
    const { container } = renderCity({ onActiveProjectChange });
    fireEvent.pointerEnter(
      container.querySelector('[data-tower="tg-acme"]') as Element,
    );
    expect(onActiveProjectChange).toHaveBeenCalledWith("tg-acme");
  });

  it("signs the active tower with its project's name", () => {
    const { container } = renderCity({ activeProjectId: "tg-acme" });
    expect(container.querySelector("svg text")?.textContent).toBe("Acme");
  });

  it("filters the console to one environment from its chip, and back to all", async () => {
    const user = userEvent.setup();
    const onEnvironmentFilterChange = vi.fn();
    renderCity({ environmentFilter: "prod", onEnvironmentFilterChange });

    expect(
      screen
        .getByRole("button", { name: "Production" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    await user.click(screen.getByRole("button", { name: "Development" }));
    expect(onEnvironmentFilterChange).toHaveBeenLastCalledWith("dev");
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(onEnvironmentFilterChange).toHaveBeenLastCalledWith(undefined);
  });

  it("switches to a flat plan of labelled floors, and remembers the choice", async () => {
    const user = userEvent.setup();
    const { container, unmount } = renderCity();
    await user.click(screen.getByRole("radio", { name: "2D view" }));

    expect(
      screen
        .getByRole("radio", { name: "2D view" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    // Real buttons: every environment is a named, keyboard-reachable target.
    await user.click(
      await screen.findByRole("button", {
        name: "Open Production in Acme, 1 domain",
      }),
    );
    expect(navigate).toHaveBeenCalledWith("/app/a-prod/dashboard");
    expect(container.querySelector('svg[role="img"]')).toBeNull();

    unmount();
    renderCity();
    expect(
      screen
        .getByRole("radio", { name: "2D view" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    await user.click(screen.getByRole("radio", { name: "3D view" }));
  });

  it("switches between golden hour and daylight, and remembers the choice", async () => {
    const user = userEvent.setup();
    const { unmount } = renderCity();
    const golden = screen.getByRole("radio", { name: "Golden hour" });
    expect(golden.getAttribute("aria-checked")).toBe("true");

    await user.click(screen.getByRole("radio", { name: "Daylight" }));
    expect(
      screen
        .getByRole("radio", { name: "Daylight" })
        .getAttribute("aria-checked"),
    ).toBe("true");

    unmount();
    renderCity();
    expect(
      screen
        .getByRole("radio", { name: "Daylight" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    await user.click(screen.getByRole("radio", { name: "Golden hour" }));
  });

  it("keeps a disabled environment shut in the plan too", async () => {
    const user = userEvent.setup();
    renderCity();
    await user.click(screen.getByRole("radio", { name: "2D view" }));
    const staging = await screen.findByRole("button", {
      name: "Staging in Acme, disabled",
    });
    expect(staging.getAttribute("aria-disabled")).toBe("true");
    await user.click(staging);
    expect(navigate).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "3D view" }));
  });

  it("is one labelled image, leaving keyboard access to the project cards", () => {
    const { container } = renderCity();
    expect(
      container.querySelector('svg[role="img"]')?.getAttribute("aria-label"),
    ).toContain(
      "The project cards below open the same projects and environments",
    );
    expect(container.querySelectorAll("svg [tabindex]")).toHaveLength(0);
  });
});
