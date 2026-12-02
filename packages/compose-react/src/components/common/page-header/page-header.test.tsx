import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "./page-header";
import { PageSkeleton } from "./page-skeleton";
import { SectionHeading } from "./section-heading";

describe("PageHeader", () => {
  it("renders the title, description and suffix without a toolbar row", () => {
    render(
      <PageHeader
        title="Environments"
        description="Manage the environments."
        titleSuffix={<span>3 of 8 used</span>}
      />,
    );
    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Environments",
    });
    expect(heading.parentElement).toContainElement(
      screen.getByText("3 of 8 used"),
    );
    expect(screen.getByText("Manage the environments.")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveClass("space-y-1");
  });

  it("puts actions on the right", () => {
    render(
      <PageHeader
        title="People"
        actions={<button type="button">Invite</button>}
      />,
    );
    expect(screen.getByRole("banner")).toHaveClass("flex", "justify-between");
    expect(screen.getByRole("button", { name: "Invite" })).toBeInTheDocument();
  });

  it("prefers a toolbar over actions", () => {
    render(
      <PageHeader
        title="Repositories"
        actions={<button type="button">Ignored</button>}
        toolbar={<div>toolbar</div>}
      />,
    );
    expect(screen.getByText("toolbar")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ignored" }),
    ).not.toBeInTheDocument();
  });
});

describe("SectionHeading", () => {
  it("renders an h2 with its description inline and actions", () => {
    render(
      <SectionHeading
        title="General Information"
        description="Project details at a glance."
        actions={<button type="button">Edit</button>}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "General Information" }),
    ).toHaveClass("uppercase");
    expect(
      screen.getByText("Project details at a glance."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });
});

describe("PageSkeleton", () => {
  it("is a busy main region named by its label", () => {
    render(<PageSkeleton label="Loading project" />);
    expect(
      screen.getByRole("main", { name: "Loading project" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("defaults its label", () => {
    render(<PageSkeleton />);
    expect(
      screen.getByRole("main", { name: "Loading..." }),
    ).toBeInTheDocument();
  });
});
