import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectToolbar } from "./project-toolbar";

const baseProps = {
  onOpenCommands: vi.fn(),
  onViewModeChange: vi.fn(),
  viewMode: "grid" as const,
};

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("ProjectToolbar", () => {
  it("opens the command palette from the search field", async () => {
    const user = userEvent.setup();
    render(<ProjectToolbar {...baseProps} />);

    const search = screen.getByRole("searchbox", {
      name: "Search projects, environments, and commands",
    });
    expect(search).toHaveAttribute(
      "placeholder",
      "Search projects, environments, and commands",
    );
    expect(search).toHaveAttribute("readonly");
    expect(
      screen.queryByRole("button", { name: "Open command palette" }),
    ).not.toBeInTheDocument();

    await user.click(search);
    expect(baseProps.onOpenCommands).toHaveBeenCalled();
  });

  it("switches between grid and list view", async () => {
    const user = userEvent.setup();
    render(<ProjectToolbar {...baseProps} />);

    await user.click(screen.getByRole("radio", { name: "List view" }));

    expect(baseProps.onViewModeChange).toHaveBeenCalledWith("list");
  });

  it("insets the selected controls inside the view switcher radius", () => {
    render(<ProjectToolbar {...baseProps} />);

    expect(
      screen.getByRole("radiogroup", { name: "Project view" }),
    ).toHaveClass("rounded-sm", "p-0.5");
    expect(screen.getByRole("radio", { name: "Grid view" })).toHaveClass(
      "rounded-[6px]",
    );
    expect(screen.getByRole("radio", { name: "List view" })).toHaveClass(
      "rounded-[6px]",
    );
  });

  it("filters by project name, debounced, when the host has no command palette", () => {
    vi.useFakeTimers();
    const onSearchTextChange = vi.fn();
    render(
      <ProjectToolbar
        onViewModeChange={vi.fn()}
        viewMode="grid"
        searchText=""
        onSearchTextChange={onSearchTextChange}
      />,
    );

    const search = screen.getByRole("searchbox", {
      name: "Search projects...",
    });
    expect(search).not.toHaveAttribute("readonly");
    expect(
      screen.queryByPlaceholderText(
        "Search projects, environments, and commands",
      ),
    ).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "acme" } });
    act(() => vi.advanceTimersByTime(299));
    expect(onSearchTextChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onSearchTextChange).toHaveBeenCalledWith("acme");
  });

  it("shows the active environment filter as a chip that clears it", async () => {
    const user = userEvent.setup();
    const onClearEnvironmentFilter = vi.fn();
    render(
      <ProjectToolbar
        {...baseProps}
        activeEnvironmentLabel="Production"
        onClearEnvironmentFilter={onClearEnvironmentFilter}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Clear Production environment filter",
      }),
    );
    expect(onClearEnvironmentFilter).toHaveBeenCalledOnce();
  });
});
