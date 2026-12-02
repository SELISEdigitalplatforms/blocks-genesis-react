import { describe, expect, it } from "vitest";
import type { Menu } from "@/types/menu.types";
import { groupMenus } from "./group-menus";
import {
  arrangeSections,
  favoriteEntries,
  findActiveItem,
  moveTo,
  withVisibleOrder,
  withoutPinned,
} from "./sidebar-layout";

const menus: Menu[] = [
  {
    type: "menu",
    id: "overview-project",
    name: "Overview",
    path: "/app/dashboard",
  },
  { type: "separator", id: "separator-overview", label: "Project" },
  {
    type: "menu",
    id: "environments",
    name: "Environments",
    path: "/app/project/environments",
  },
  { type: "separator", id: "separator-agents", app: "Agent" },
  { type: "menu", id: "agents", name: "Agents", path: "/app/agents" },
  {
    type: "menu",
    id: "iam",
    name: "Identity & Access",
    path: "/app/iam",
    children: [
      { type: "menu", id: "users", name: "Users", path: "/app/iam/user" },
      { type: "menu", id: "roles", name: "Roles", path: "/app/iam/roles" },
    ],
  },
  {
    type: "menu",
    id: "agent-settings",
    name: "Settings",
    path: "/app/agents/settings",
  },
  { type: "separator", id: "separator-os", app: "OS", label: "Storage" },
  { type: "menu", id: "secrets", name: "Secrets", path: "/app/os/secrets" },
  { type: "separator", id: "separator-empty", label: "Nothing here" },
];

describe("groupMenus", () => {
  const sections = groupMenus(menus);

  it("puts leaves before any separator into a leading, unlabelled section", () => {
    expect(sections[0]?.id).toBe("nav-leading");
    expect(sections[0]?.label).toBeUndefined();
    expect(sections[0]?.items.map((item) => item.id)).toEqual([
      "overview-project",
    ]);
  });

  it("opens a labelled section at a separator with a label, defaulting defaultOpen to true", () => {
    expect(sections[1]).toMatchObject({
      id: "separator-overview",
      label: "Project",
      defaultOpen: true,
    });
    expect(sections[1]?.app).toBeUndefined();
  });

  it("promotes a menu with children to its own section without stealing following leaves", () => {
    const iam = sections.find((section) => section.id === "iam");
    expect(iam).toMatchObject({ label: "Identity & Access" });
    expect(iam?.items.map((item) => item.id)).toEqual(["users", "roles"]);
    const agents = sections.find(
      (section) => section.id === "separator-agents",
    );
    expect(agents?.items.map((item) => item.id)).toEqual([
      "agents",
      "agent-settings",
    ]);
  });

  it("tags every section after an app separator with that app until the next one", () => {
    const byId = Object.fromEntries(
      sections.map((section) => [section.id, section.app]),
    );
    expect(byId["separator-agents"]).toEqual({
      id: "separator-agents",
      name: "Agent",
    });
    expect(byId.iam).toEqual({ id: "separator-agents", name: "Agent" });
    expect(byId["separator-os"]).toEqual({ id: "separator-os", name: "OS" });
  });

  it("drops empty sections and emptied parents", () => {
    expect(sections.map((section) => section.id)).not.toContain(
      "separator-empty",
    );
    expect(
      groupMenus([
        {
          type: "menu",
          id: "parent",
          name: "Parent",
          path: "/p",
          children: [],
        },
      ]),
    ).toEqual([]);
  });
});

describe("arrangeSections", () => {
  const sections = groupMenus(menus);

  it("splits leading sections from app blocks in default order", () => {
    const { leading, apps } = arrangeSections(sections, []);
    expect(leading.map((section) => section.id)).toEqual([
      "nav-leading",
      "separator-overview",
    ]);
    expect(apps.map((block) => block.app.id)).toEqual([
      "separator-agents",
      "separator-os",
    ]);
    expect(apps[0]?.sections.map((section) => section.id)).toEqual([
      "separator-agents",
      "iam",
    ]);
  });

  it("orders the blocks by the saved order, unplaced apps after placed ones", () => {
    expect(
      arrangeSections(sections, ["separator-os"]).apps.map(
        (block) => block.app.id,
      ),
    ).toEqual(["separator-os", "separator-agents"]);
    expect(
      arrangeSections(sections, ["separator-gone"]).apps.map(
        (block) => block.app.id,
      ),
    ).toEqual(["separator-agents", "separator-os"]);
  });
});

describe("pins and order helpers", () => {
  const { apps } = arrangeSections(groupMenus(menus), []);

  it("resolves pinned keys on screen in the saved order and skips unknown keys", () => {
    const entries = favoriteEntries(apps, [
      "separator-os/secrets",
      "separator-agents/missing",
      "separator-agents/users",
    ]);
    expect(entries.map((entry) => entry.item.id)).toEqual(["secrets", "users"]);
  });

  it("takes pinned pages out of their block and drops sections left empty", () => {
    const os = apps[1];
    expect(os).toBeDefined();
    if (!os) return;
    expect(
      withoutPinned(os.sections, os.app, new Set(["separator-os/secrets"])),
    ).toEqual([]);
  });

  it("moves an entry to where another one was", () => {
    expect(moveTo(["a", "b", "c"], "a", "c")).toEqual(["b", "c", "a"]);
    const ids = ["a", "b"];
    expect(moveTo(ids, "a", "missing")).toBe(ids);
  });

  it("keeps saved entries that are not on screen after the visible ones", () => {
    expect(withVisibleOrder(["a", "hidden", "b"], ["b", "a"])).toEqual([
      "b",
      "a",
      "hidden",
    ]);
  });

  it("finds the longest-prefix active item", () => {
    const sections = groupMenus(menus);
    expect(findActiveItem(sections, "/app/agents/settings/keys")?.item.id).toBe(
      "agent-settings",
    );
    expect(findActiveItem(sections, "/app/iam/user-detail/7")?.item.id).toBe(
      "users",
    );
    expect(findActiveItem(sections, "/nowhere")).toBeNull();
  });
});
