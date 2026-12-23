import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  closedAtStorageKey,
  closedStorageKey,
  isBannerClosed,
  msUntilBannerReopens,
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

  it("reopens a closed banner once its hours have passed", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const banner = { ...a1, reopenAfterHours: 2 };
    expect(msUntilBannerReopens(banner)).toBe(0);
    rememberBannerClosed(banner);
    expect(localStorage.getItem(closedAtStorageKey("a1"))).toBe("1000000");

    now.mockReturnValue(1_000_000 + 2 * 3_600_000 - 1);
    expect(isBannerClosed(banner)).toBe(true);
    expect(msUntilBannerReopens(banner)).toBe(1);
    now.mockReturnValue(1_000_000 + 2 * 3_600_000);
    expect(isBannerClosed(banner)).toBe(false);
    // Without hours, the same record keeps it closed.
    expect(isBannerClosed({ ...a1, reopenAfterHours: null })).toBe(true);
    expect(isBannerClosed(a1)).toBe(true);
  });

  it("shows a banner with hours when the close has no usable time", () => {
    localStorage.setItem("platform-banner:closed:a1", "3");
    expect(isBannerClosed({ ...a1, reopenAfterHours: 24 })).toBe(false);
    localStorage.setItem(
      "platform-banner:closed-at:a1",
      String(Date.now() + 60_000),
    );
    expect(isBannerClosed({ ...a1, reopenAfterHours: 24 })).toBe(false);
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
