import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConsolePage } from "./console-page";

const h = vi.hoisted(() => ({ selfProject: vi.fn(), reset: vi.fn() }));

vi.mock("./self-project", () => ({
  SelfProject: (props: Record<string, unknown>) => {
    h.selfProject(props);
    return <div data-testid="self-project" />;
  },
}));
vi.mock("./default-doc", () => ({
  DefaultDoc: () => <div data-testid="default-doc" />,
}));
vi.mock("@/store/project.store", () => ({
  useProjectStore: () => ({
    resetSelectedProject: h.reset,
    resetTenantGroup: h.reset,
  }),
}));

describe("ConsolePage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lays out the projects, then the resources, in the console column", () => {
    const { container } = render(<ConsolePage />);

    expect(container.firstElementChild?.firstElementChild).toHaveClass(
      "mx-auto",
      "max-w-[1280px]",
      "gap-10",
      "px-5",
      "sm:px-8",
    );
    expect(
      screen.getByRole("heading", { name: "Resources" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Guides and tools to build, deploy, and grow with Blocks.",
      ),
    ).toBeInTheDocument();
    const projects = screen.getByTestId("self-project");
    expect(
      projects.compareDocumentPosition(screen.getByTestId("default-doc")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("clears the selected project on arrival", () => {
    render(<ConsolePage />);
    expect(h.reset).toHaveBeenCalledTimes(2);
  });

  it("passes the host's greeting, filter, city and palette through", () => {
    const props = {
      greeting: "Hello",
      canCreateProject: true,
      environmentFilter: "prod",
      onEnvironmentFilterChange: vi.fn(),
      onClearEnvironmentFilter: vi.fn(),
      showCity: true,
      onHideCity: vi.fn(),
      onOpenCommands: vi.fn(),
    };
    render(<ConsolePage {...props} />);
    expect(h.selfProject).toHaveBeenLastCalledWith(props);
  });
});
