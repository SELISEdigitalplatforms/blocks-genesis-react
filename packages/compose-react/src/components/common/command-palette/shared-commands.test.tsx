import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const theme = vi.hoisted(() => ({
  current: "light" as string,
  setTheme: vi.fn(),
}));
vi.mock("@/hooks/use-theme", () => ({
  useTheme: () => ({ theme: theme.current, setTheme: theme.setTheme }),
}));

import {
  SHARED_COMMANDS,
  resolveSharedCommands,
  useThemePaletteActions,
} from "./shared-commands";
import type { CommandDef } from "./types";

const ids = (rows: { def: { id: string } }[]) => rows.map((row) => row.def.id);

describe("SHARED_COMMANDS", () => {
  it("defines the console and profile jumps, needing nothing in scope", () => {
    expect(SHARED_COMMANDS.map((def) => [def.id, def.needs])).toEqual([
      ["goto-console", "none"],
      ["goto-profile", "none"],
    ]);
    const paths = SHARED_COMMANDS.map(
      (def) => def.kind === "navigate" && def.path(""),
    );
    expect(paths).toEqual(["/app/console", "/app/profile"]);
  });
});

describe("resolveSharedCommands", () => {
  it("offers View Console from an environment and keeps View Profile search-only there", () => {
    const { all, elsewhere } = resolveSharedCommands("dashboard");
    expect(ids(all)).toEqual(["goto-console"]);
    expect(ids(elsewhere)).toEqual(["goto-profile"]);
    expect(all[0]).toMatchObject({ scopeId: "", isCurrentLayer: false });
  });

  it("drops View Console on the console itself and offers View Profile there", () => {
    const { all, elsewhere } = resolveSharedCommands("console");
    expect(ids(all)).toEqual(["goto-profile"]);
    expect(elsewhere).toEqual([]);
  });

  it("skips commands that need a project or environment", () => {
    const scoped = {
      ...SHARED_COMMANDS[1]!,
      id: "scoped",
      needs: "environment",
    } as CommandDef;
    expect(ids(resolveSharedCommands("console", [scoped]).all)).toEqual([]);
  });
});

describe("useThemePaletteActions", () => {
  beforeEach(() => {
    theme.current = "light";
    theme.setTheme.mockReset();
  });

  it("offers the two themes that aren't active, under Appearance", () => {
    const { result } = renderHook(() => useThemePaletteActions());
    expect(result.current.map((action) => action.name)).toEqual([
      "Switch to Dark Theme",
      "Use System Theme",
    ]);
    expect(
      result.current.every((action) => action.group === "Appearance"),
    ).toBe(true);
  });

  it("follows the active theme", () => {
    theme.current = "dark";
    const { result } = renderHook(() => useThemePaletteActions());
    expect(result.current.map((action) => action.id)).toEqual([
      "theme-light",
      "theme-system",
    ]);
  });

  it("switches the theme when run", () => {
    const { result } = renderHook(() => useThemePaletteActions());
    act(() => result.current[0]!.run({ layer: "console", navigate: vi.fn() }));
    expect(theme.setTheme).toHaveBeenCalledWith("dark");
  });
});
