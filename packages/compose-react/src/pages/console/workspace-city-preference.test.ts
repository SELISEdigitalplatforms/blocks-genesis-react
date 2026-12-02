import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  useWorkspaceCityPreference,
  WORKSPACE_CITY_STORAGE_KEY,
} from "./workspace-city-preference";

describe("useWorkspaceCityPreference", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkspaceCityPreference.setState({ visible: false });
  });

  it("keeps the city hidden until asked for", () => {
    expect(useWorkspaceCityPreference.getState().visible).toBe(false);
  });

  it("remembers the choice in localStorage under console-workspace-city", () => {
    expect(WORKSPACE_CITY_STORAGE_KEY).toBe("console-workspace-city");

    act(() => useWorkspaceCityPreference.getState().setVisible(true));

    expect(useWorkspaceCityPreference.getState().visible).toBe(true);
    const stored = JSON.parse(
      localStorage.getItem("console-workspace-city") ?? "null",
    );
    expect(stored).toMatchObject({ state: { visible: true } });
  });

  it("restores a stored choice", async () => {
    localStorage.setItem(
      "console-workspace-city",
      JSON.stringify({ state: { visible: true }, version: 0 }),
    );

    await useWorkspaceCityPreference.persist.rehydrate();

    expect(useWorkspaceCityPreference.getState().visible).toBe(true);
  });
});
