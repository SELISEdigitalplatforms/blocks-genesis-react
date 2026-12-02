import { describe, expect, it } from "vitest";
import type { IProjectGroup } from "@/models/project.model";
import { canOpenProject, projectLandingPath } from "./project-landing";

const group = (overrides: Partial<IProjectGroup> = {}): IProjectGroup => ({
  tenantGroupId: "tg-1",
  projects: [],
  nonSharedProject: [],
  isShared: false,
  ...overrides,
});

describe("projectLandingPath", () => {
  it("lands an owner on environments", () => {
    expect(projectLandingPath(group({ accessPolicies: [] }))).toBe(
      "/app/project/tg-1/environments",
    );
  });

  it("lands a partial grant on the first granted page", () => {
    expect(
      projectLandingPath(
        group({
          isShared: true,
          accessPolicies: ["settings::view", "people::invite"],
        }),
      ),
    ).toBe("/app/project/tg-1/people");
  });

  it("prefers grants passed by the host, and null means everything", () => {
    expect(projectLandingPath(group(), ["repositories"])).toBe(
      "/app/project/tg-1/repositories",
    );
    expect(
      projectLandingPath(
        group({ isShared: true, accessPolicies: ["settings"] }),
        null,
      ),
    ).toBe("/app/project/tg-1/environments");
  });
});

describe("canOpenProject", () => {
  it("is false only for a shared group with nothing granted", () => {
    expect(canOpenProject(group())).toBe(true);
    expect(canOpenProject(group({ isShared: true }))).toBe(true);
    expect(canOpenProject(group({ isShared: true, accessPolicies: [] }))).toBe(
      false,
    );
  });
});
