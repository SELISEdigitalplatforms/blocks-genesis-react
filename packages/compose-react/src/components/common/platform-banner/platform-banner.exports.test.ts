import { describe, expect, it } from "vitest";
import * as root from "@/index";
import * as components from "@/components";
import shared from "@/i18n/locales/genesis.shared.en.json";
import { PLATFORM_BANNER_TYPES } from "./platform-banner.types";

const EXPORTS = [
  "PlatformBannerStack",
  "PlatformBannerStrip",
  "PlatformBannerDetails",
  "PlatformBannerMarkdown",
  "isSafeBannerLink",
  "useActivePlatformBanners",
  "PLATFORM_BANNER_TYPES",
] as const;

describe("platform banner exports and texts (§6.1, §6.5)", () => {
  it.each(EXPORTS)(
    "exports %s from the components entry and the root (H14)",
    (name) => {
      expect(components[name]).toBeDefined();
      expect(root[name]).toBe(components[name]);
    },
  );

  it("lists the four server types", () => {
    expect(PLATFORM_BANNER_TYPES).toEqual([
      "Info",
      "Warning",
      "Critical",
      "Success",
    ]);
  });

  it("ships the six English texts in genesis.shared (H16, C18)", () => {
    const texts = Object.fromEntries(
      Object.entries(shared).filter(([key]) =>
        key.startsWith("PLATFORM_BANNER."),
      ),
    );
    expect(texts).toEqual({
      "PLATFORM_BANNER.CLOSE": "Close",
      "PLATFORM_BANNER.CLOSE_THIS_NOTICE": "Close this notice",
      "PLATFORM_BANNER.LEARN_MORE": "Learn more",
      "PLATFORM_BANNER.NOTE": "Note",
      "PLATFORM_BANNER.NOTICES": "Notices",
      "PLATFORM_BANNER.WARNING": "Warning",
    });
  });
});
