import { describe, expect, it } from "vitest";
import type { IProject, IProjectGroup } from "@/models";
import {
  cityLayout,
  occludersOf,
  WINDOWS_PER_FACE,
  type CityTower,
} from "./city-layout";

const environment = (
  name: string,
  overrides: Partial<IProject> = {},
): IProject =>
  ({
    itemId: `env-${name}`,
    environment: name,
    applications: [],
    isDisabled: false,
    ...overrides,
  }) as IProject;

const group = (
  tenantGroupId: string,
  name: string,
  environments: IProject[],
  isShared = false,
): IProjectGroup =>
  ({
    tenantGroupId,
    isShared,
    nonSharedProject: [],
    projects: environments.map((item) => ({
      ...item,
      itemId: `${tenantGroupId}-${item.itemId}`,
      name,
    })),
  }) as IProjectGroup;

const domains = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    domain: `d${index}.example.com`,
  })) as IProject["applications"];

describe("cityLayout", () => {
  const groups = [
    group("z", "Zeta", [environment("prod"), environment("dev")], true),
    group("a", "Acme", [environment("dev")]),
    group("e", "Empty", []),
  ];

  it("builds one tower per project with environments, alphabetically from the back", () => {
    expect(cityLayout(groups).towers.map((tower) => tower.name)).toEqual([
      "Acme",
      "Zeta",
    ]);
  });

  it("stacks floors dev at the base to prod at the top, and marks production and sharing", () => {
    const zeta = cityLayout(groups).towers.find(
      (tower) => tower.name === "Zeta",
    )!;
    expect(zeta.floors.map((floor) => floor.environment.environment)).toEqual([
      "dev",
      "prod",
    ]);
    expect(zeta.hasProduction).toBe(true);
    expect(zeta.isShared).toBe(true);
    // Each floor sits above the one before it (smaller y is higher on screen).
    expect(zeta.floors[1]!.top[0][1]).toBeLessThan(zeta.floors[0]!.top[0][1]);
    const topCentre =
      (zeta.floors[1]!.top[0][1] + zeta.floors[1]!.top[2][1]) / 2;
    expect(zeta.roofCentre[1]).toBeLessThan(topCentre);
  });

  it("lights one window per domain, alternating faces, capped at the floor's slots", () => {
    const [tower] = cityLayout([
      group("a", "Acme", [
        environment("dev", { applications: domains(1) }),
        environment("stg", { applications: domains(3) }),
        environment("prod", { applications: domains(20) }),
      ]),
    ]).towers as [CityTower];
    const lit = tower.floors.map(
      (floor) => floor.windows.filter((window) => window.lit).length,
    );
    expect(lit).toEqual([1, 3, 2 * WINDOWS_PER_FACE]);
    // Three lit windows split across both faces, not crowded onto one.
    const stg = tower.floors[1]!.windows;
    expect(stg.slice(0, WINDOWS_PER_FACE).some((window) => window.lit)).toBe(
      true,
    );
    expect(stg.slice(WINDOWS_PER_FACE).some((window) => window.lit)).toBe(true);
  });

  it("leaves a disabled environment's floor grey and unlit", () => {
    const [tower] = cityLayout([
      group("a", "Acme", [
        environment("dev", { isDisabled: true, applications: domains(4) }),
      ]),
    ]).towers as [CityTower];
    expect(tower.floors[0]!.disabled).toBe(true);
    expect(tower.floors[0]!.windows.every((window) => !window.lit)).toBe(true);
  });

  it("draws a street between every pair of neighbouring lots", () => {
    const four = ["a", "b", "c", "d"].map((id) =>
      group(id, id, [environment("dev")]),
    );
    // A 2 × 2 district: one street between the columns, one between the rows.
    expect(cityLayout(four).streets).toHaveLength(2);
  });

  it("knows which buildings stand in front of a tower and overlap it", () => {
    // A 2 × 2 district: "a" at the back, "d" straight in front of it.
    const { towers } = cityLayout(
      ["a", "b", "c", "d"].map((id) =>
        group(
          id,
          id,
          id === "a"
            ? [environment("dev"), environment("stg"), environment("prod")]
            : [environment("dev")],
        ),
      ),
    );
    const byName = (name: string) =>
      towers.find((tower) => tower.name === name)!;
    const inFront = occludersOf(towers, byName("a")).map((tower) => tower.name);
    expect(inFront).toContain("d");
    // Nothing stands in front of the front building.
    expect(occludersOf(towers, byName("d"))).toEqual([]);
  });

  it("grows the same scenery for the same workspace", () => {
    const first = cityLayout(groups);
    const second = cityLayout(groups);
    expect(first.trees.length).toBeGreaterThan(0);
    expect(second.trees).toEqual(first.trees);
  });

  it("turns plots without a project into parks with a pond", () => {
    // Three projects on a 2 × 2 grid leave one plot empty.
    const three = ["a", "b", "c"].map((id) =>
      group(id, id, [environment("dev")]),
    );
    expect(cityLayout(three).ponds).toHaveLength(1);
    const four = ["a", "b", "c", "d"].map((id) =>
      group(id, id, [environment("dev")]),
    );
    expect(cityLayout(four).ponds).toHaveLength(0);
  });

  it("keeps a few clouds in the upper sky, never along the bottom or over a tower", () => {
    const { clouds, towers, viewBox } = cityLayout(groups);
    expect(clouds.length).toBeGreaterThanOrEqual(2);
    expect(clouds.length).toBeLessThanOrEqual(4);
    for (const {
      at: [, y],
    } of clouds)
      expect(y).toBeLessThan(viewBox.y + viewBox.height / 2);
    for (const {
      at: [x, y],
    } of clouds) {
      for (const { bounds } of towers) {
        const overTower =
          x > bounds.minX &&
          x < bounds.maxX &&
          y > bounds.minY &&
          y < bounds.maxY;
        expect(overTower).toBe(false);
      }
    }
  });

  it("keeps every tree and cloud inside the frame", () => {
    const { trees, clouds, viewBox } = cityLayout(groups);
    for (const [x, y] of [
      ...trees.map((tree) => tree.at),
      ...clouds.map((cloud) => cloud.at),
    ]) {
      expect(x).toBeGreaterThanOrEqual(viewBox.x);
      expect(x).toBeLessThanOrEqual(viewBox.x + viewBox.width);
      expect(y).toBeGreaterThanOrEqual(viewBox.y);
      expect(y).toBeLessThanOrEqual(viewBox.y + viewBox.height);
    }
  });

  it("frames the slab and every roof inside its view box", () => {
    const { towers, slab, viewBox } = cityLayout(groups);
    for (const [x, y] of [
      ...slab.top,
      ...slab.left,
      ...slab.right,
      ...towers.map((tower) => tower.roofCentre),
    ]) {
      expect(x).toBeGreaterThanOrEqual(viewBox.x);
      expect(x).toBeLessThanOrEqual(viewBox.x + viewBox.width);
      expect(y).toBeGreaterThanOrEqual(viewBox.y);
      expect(y).toBeLessThanOrEqual(viewBox.y + viewBox.height);
    }
  });
});
