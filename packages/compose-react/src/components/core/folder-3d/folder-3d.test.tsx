import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Folder3D } from "./folder-3d";

const sheetsOf = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-environment]")].map((sheet) =>
    sheet.getAttribute("data-environment"),
  );

describe("Folder3D", () => {
  it("is decorative", () => {
    const { container } = render(<Folder3D environments={["dev"]} />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("holds one sheet per environment, ordered dev to prod", () => {
    const { container } = render(
      <Folder3D environments={["prod", "dev", "stg"]} />,
    );
    expect(sheetsOf(container)).toEqual(["dev", "stg", "prod"]);
  });

  it("keeps an even spread, ends included, past four environments", () => {
    const { container } = render(
      <Folder3D
        environments={[
          "dev",
          "test",
          "stg",
          "iat",
          "uat",
          "prod-shadow",
          "pre-prod",
          "prod",
        ]}
      />,
    );
    // Positions 0, 2, 5, 7 of the eight.
    expect(sheetsOf(container)).toEqual(["dev", "stg", "prod-shadow", "prod"]);
  });

  it("is an empty folder for a project with no environments, and when adding", () => {
    expect(sheetsOf(render(<Folder3D environments={[]} />).container)).toEqual(
      [],
    );
    const adding = render(<Folder3D adding environments={["dev"]} />).container;
    expect(sheetsOf(adding)).toEqual([]);
    expect(adding.querySelector("[stroke-dasharray]")).not.toBeNull();
  });
});
