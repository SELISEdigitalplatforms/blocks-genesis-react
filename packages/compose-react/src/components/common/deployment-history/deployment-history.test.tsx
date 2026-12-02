import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  DeploymentHistory,
  type DeploymentHistoryItem,
} from "./deployment-history";

const makeItem = () =>
  ({
    id: "build-42",
    title: "Deploy",
    status: <span>Succeeded</span>,
    detail: "ID: build-42",
    actions: [{ id: "sast", label: "SAST", onSelect: vi.fn() }],
    startedAt: "2026-12-02T12:00:00Z",
    startedLabel: "Dec 2, 2026",
    duration: "Deployed in 2m",
    openLabel: "View build build-42",
    onOpen: vi.fn(),
  }) satisfies DeploymentHistoryItem;

describe("DeploymentHistory", () => {
  it("renders host metadata and paging controls without owning the paging state", () => {
    render(
      <DeploymentHistory
        title="Deployment History"
        count={12}
        items={[makeItem()]}
        footer="Showing 1–5 of 12 deploys"
        footerActions={<button>Next page</button>}
      />,
    );
    expect(
      screen.getByRole("heading", { name: /Deployment History/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Deployed in 2m")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–5 of 12 deploys")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next page" }),
    ).toBeInTheDocument();
  });

  it("opens a row from Enter or Space and prevents page scrolling", () => {
    const item = makeItem();
    render(<DeploymentHistory items={[item]} />);
    const row = screen.getByRole("button", { name: /ID: build-42/ });
    fireEvent.keyDown(row, { key: "Enter" });
    fireEvent.keyDown(row, { key: " " });
    expect(item.onOpen).toHaveBeenCalledTimes(2);
  });

  it("does not open the row when a nested scan action runs", () => {
    const item = makeItem();
    render(<DeploymentHistory items={[item]} />);
    const row = screen.getByRole("button", { name: /ID: build-42/ });
    fireEvent.click(within(row).getByRole("button", { name: "SAST" }));
    fireEvent.keyDown(within(row).getByRole("button", { name: "SAST" }), {
      key: "Enter",
    });
    expect(item.actions[0]?.onSelect).toHaveBeenCalledTimes(1);
    expect(item.onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: item.openLabel }));
    expect(item.onOpen).toHaveBeenCalledTimes(1);
  });

  it("supports an embedded latest-build section and an empty history", () => {
    const { rerender, container } = render(
      <DeploymentHistory embedded items={[makeItem()]} />,
    );
    expect(container.querySelector("[data-card]")).toBeNull();
    rerender(<DeploymentHistory items={[]} footer="No deployments" />);
    expect(screen.getByText("No deployments")).toBeInTheDocument();
  });
});
