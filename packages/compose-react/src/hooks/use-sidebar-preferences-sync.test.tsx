import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/auth.store";
import { useSidebarLayoutStore } from "@/store/sidebar-layout.store";
import {
  SIDEBAR_PREFERENCES_SAVE_DELAY_MS,
  useSidebarPreferencesSync,
  type SidebarPreferencesAdapter,
} from "./use-sidebar-preferences-sync";

const signIn = (sub: string) =>
  useAuthStore.setState({
    isAuthenticated: true,
    user: {
      sub,
      name: sub,
      preferred_username: sub,
      email: `${sub}@x.io`,
    } as never,
  });

const setLocal = (
  state: Partial<ReturnType<typeof useSidebarLayoutStore.getState>>,
) =>
  useSidebarLayoutStore.setState({
    favorites: [],
    appOrder: [],
    collapsedApps: [],
    pinnedCollapsed: false,
    owner: undefined,
    ...state,
  });

const adapter = (
  loaded: Awaited<ReturnType<SidebarPreferencesAdapter["load"]>>,
) => {
  const save = vi.fn<SidebarPreferencesAdapter["save"]>(() =>
    Promise.resolve(),
  );
  const load = vi.fn<SidebarPreferencesAdapter["load"]>(() =>
    Promise.resolve(loaded),
  );
  return { load, save };
};

/** Lets the load promise chain settle. */
const settle = () => act(async () => {});

describe("useSidebarPreferencesSync", () => {
  beforeEach(() => {
    localStorage.clear();
    setLocal({});
    signIn("user-1");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("without an adapter, tags the browser copy with the user and keeps it local", () => {
    setLocal({ favorites: ["app/a"] });
    renderHook(() => useSidebarPreferencesSync());
    expect(useSidebarLayoutStore.getState()).toMatchObject({
      owner: "user-1",
      favorites: ["app/a"],
    });
  });

  it("wipes a browser copy another user left behind", () => {
    setLocal({
      owner: "someone-else",
      favorites: ["app/a"],
      appOrder: ["app"],
      collapsedApps: ["app"],
      pinnedCollapsed: true,
    });
    renderHook(() => useSidebarPreferencesSync());
    expect(useSidebarLayoutStore.getState()).toMatchObject({
      owner: "user-1",
      favorites: [],
      appOrder: [],
      collapsedApps: [],
      pinnedCollapsed: false,
    });
  });

  it("lets the server copy win over the browser's", async () => {
    setLocal({ owner: "user-1", favorites: ["local/a"] });
    const server = adapter({ favorites: ["server/b"], appOrder: ["os"] });
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    expect(useSidebarLayoutStore.getState()).toMatchObject({
      favorites: ["server/b"],
      appOrder: ["os"],
    });
    expect(server.save).not.toHaveBeenCalled();
  });

  it("ignores a server value that isn't a layout", async () => {
    setLocal({ owner: "user-1", favorites: ["local/a"] });
    const server = adapter({ favorites: "nope" } as never);
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    expect(useSidebarLayoutStore.getState().favorites).toEqual(["local/a"]);
  });

  it("uploads this user's local copy when the server has none", async () => {
    setLocal({ owner: "user-1", favorites: ["local/a"], appOrder: ["os"] });
    const server = adapter(null);
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    expect(server.save).toHaveBeenCalledWith({
      favorites: ["local/a"],
      appOrder: ["os"],
    });
  });

  it("uploads nothing when the server and the (wiped) local copy are both empty", async () => {
    setLocal({ owner: "someone-else", favorites: ["theirs/a"] });
    const server = adapter(null);
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    expect(server.save).not.toHaveBeenCalled();
    expect(useSidebarLayoutStore.getState().favorites).toEqual([]);
  });

  it("saves a change once, after the debounce", async () => {
    const server = adapter({ favorites: [], appOrder: [] });
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    vi.useFakeTimers();
    act(() => {
      useSidebarLayoutStore.getState().toggleFavorite("os/secrets");
      useSidebarLayoutStore.getState().toggleFavorite("os/keys");
    });
    expect(server.save).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(SIDEBAR_PREFERENCES_SAVE_DELAY_MS);
    });
    expect(server.save).toHaveBeenCalledTimes(1);
    expect(server.save).toHaveBeenCalledWith({
      favorites: ["os/secrets", "os/keys"],
      appOrder: [],
    });
  });

  it("does not save browser-only changes (folding)", async () => {
    const server = adapter({ favorites: [], appOrder: [] });
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    vi.useFakeTimers();
    act(() => useSidebarLayoutStore.getState().toggleAppCollapsed("os"));
    await act(async () => {
      vi.advanceTimersByTime(SIDEBAR_PREFERENCES_SAVE_DELAY_MS);
    });
    expect(server.save).not.toHaveBeenCalled();
  });

  it("flushes a pending save on unmount", async () => {
    const server = adapter({ favorites: [], appOrder: [] });
    const { unmount } = renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    act(() => useSidebarLayoutStore.getState().reorderApps(["os", "agents"]));
    unmount();
    expect(server.save).toHaveBeenCalledWith({
      favorites: [],
      appOrder: ["os", "agents"],
    });
  });

  it("keeps the local copy when the server can't be reached", async () => {
    setLocal({ owner: "user-1", favorites: ["local/a"] });
    const server = {
      load: vi.fn(() => Promise.reject(new Error("offline"))),
      save: vi.fn(() => Promise.resolve()),
    };
    renderHook(() => useSidebarPreferencesSync(server));
    await settle();
    expect(useSidebarLayoutStore.getState().favorites).toEqual(["local/a"]);
  });

  it("does nothing while signed out", () => {
    useAuthStore.setState({ isAuthenticated: false, user: null });
    setLocal({ owner: "someone-else", favorites: ["theirs/a"] });
    const server = adapter(null);
    renderHook(() => useSidebarPreferencesSync(server));
    expect(server.load).not.toHaveBeenCalled();
    expect(useSidebarLayoutStore.getState().favorites).toEqual(["theirs/a"]);
  });
});
