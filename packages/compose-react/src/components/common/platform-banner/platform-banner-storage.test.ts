import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  closedStorageKey,
  isBannerClosed,
  openedStorageKey,
  rememberBannerAutoOpened,
  rememberBannerClosed,
  resetPlatformBannerPageView,
  wasBannerAutoOpened,
} from "./platform-banner-storage";

const a1 = { id: "a1", version: 3 };

describe("platform banner records (§6.3)", () => {
  beforeEach(() => {
    localStorage.clear();
    resetPlatformBannerPageView();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the OS console's key names and values (A3)", () => {
    expect(closedStorageKey("a1")).toBe("platform-banner:closed:a1");
    expect(openedStorageKey("a1")).toBe("platform-banner:opened:a1");
    rememberBannerClosed(a1);
    rememberBannerAutoOpened(a1);
    expect(localStorage.getItem("platform-banner:closed:a1")).toBe("3");
    expect(localStorage.getItem("platform-banner:opened:a1")).toBe("3");
  });

  it("matches the record to the banner's current version only (H5)", () => {
    expect(isBannerClosed(a1)).toBe(false);
    rememberBannerClosed(a1);
    expect(isBannerClosed(a1)).toBe(true);
    expect(isBannerClosed({ id: "a1", version: 4 })).toBe(false);
    expect(wasBannerAutoOpened(a1)).toBe(false);
  });

  it("reads records a previous page view stored", () => {
    localStorage.setItem("platform-banner:opened:a1", "3");
    expect(wasBannerAutoOpened(a1)).toBe(true);
  });

  it("keeps the records in memory when storage throws (C9)", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(isBannerClosed(a1)).toBe(false);
    rememberBannerClosed(a1);
    rememberBannerAutoOpened(a1);
    expect(isBannerClosed(a1)).toBe(true);
    expect(wasBannerAutoOpened(a1)).toBe(true);
  });
});
