import { describe, expect, it } from "vitest";
import { isSafeBannerLink } from "./platform-banner-link";

describe("isSafeBannerLink (§6.8, C8)", () => {
  it.each([
    "https://docs.seliseblocks.com",
    "http://example.com/path?q=1",
    "mailto:support@example.com",
    "  HTTPS://example.com  ",
  ])("lets %s open", (href) => {
    expect(isSafeBannerLink(href)).toBe(true);
  });

  it.each([
    undefined,
    "",
    "   ",
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "vbscript:msgbox(1)",
    "data:text/html,<script>alert(1)</script>",
    "/relative/path",
    "relative",
    "//evil.example.com",
    "#anchor",
    "https://",
    "http//missing-colon.example.com",
  ])("keeps %s as text", (href) => {
    expect(isSafeBannerLink(href)).toBe(false);
  });
});
