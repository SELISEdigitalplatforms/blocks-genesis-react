import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlatformBannerStrip } from "./platform-banner-strip";
import type { IPlatformBanner } from "./platform-banner.types";

const base: Pick<
  IPlatformBanner,
  "type" | "message" | "isClosable" | "details"
> = {
  type: "Info",
  message: "A long message that must wrap in full and never be cut off.",
  isClosable: false,
  details: null,
};

const details = {
  linkText: "",
  title: "Planned work",
  content: "Body",
  autoOpen: false,
};

const strip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-banner-type]")!;

describe("PlatformBannerStrip (H3, H4, H13, §4)", () => {
  it.each([
    ["Info", "blue"],
    ["Warning", "amber"],
    ["Critical", "red"],
    ["Success", "emerald"],
  ] as const)("styles %s in %s for light and dark", (type, colour) => {
    const { container } = render(
      <PlatformBannerStrip banner={{ ...base, type }} />,
    );
    const element = strip(container);
    expect(element).toHaveAttribute("data-banner-type", type);
    expect(element).toHaveClass(
      "flex",
      "w-full",
      "items-start",
      "gap-2.5",
      "border-b",
      "px-4",
      "py-2",
      "text-sm",
      `border-${colour}-200`,
      `bg-${colour}-50`,
      `text-${colour}-800`,
      `dark:border-${colour}-900/30`,
      `dark:bg-${colour}-950/20`,
      `dark:text-${colour}-200`,
    );
    const icon = element.querySelector("svg")!;
    expect(icon).toHaveClass(
      "mt-0.5",
      "h-4",
      "w-4",
      "shrink-0",
      `text-${colour}-600`,
      `dark:text-${colour}-500`,
    );
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it.each([
    ["Info", "lucide-info"],
    ["Warning", "lucide-triangle-alert"],
    ["Critical", "lucide-octagon-alert"],
    ["Success", "lucide-circle-check"],
  ] as const)("shows the %s icon", (type, iconClass) => {
    const { container } = render(
      <PlatformBannerStrip banner={{ ...base, type }} />,
    );
    expect(strip(container).querySelector("svg")).toHaveClass(iconClass);
  });

  it("falls back to the info look for an unknown type", () => {
    const { container } = render(
      <PlatformBannerStrip
        banner={{ ...base, type: "Other" as IPlatformBanner["type"] }}
      />,
    );
    expect(strip(container)).toHaveClass("bg-blue-50");
    expect(strip(container).querySelector("svg")).toHaveClass("lucide-info");
  });

  it("shows the whole message, wrapping with no truncation (H3, H13)", () => {
    render(<PlatformBannerStrip banner={base} />);
    const message = screen.getByText(base.message);
    const paragraph = message.closest("p")!;
    expect(paragraph).toHaveClass(
      "min-w-0",
      "flex-1",
      "break-words",
      "[overflow-wrap:anywhere]",
    );
    expect(paragraph.className).not.toMatch(/truncate|line-clamp|ellipsis/);
  });

  it("has no link and no close button without details and when not closable (C7)", () => {
    render(<PlatformBannerStrip banner={base} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows Learn more when the link text is empty, and calls onOpenDetails (H4, H16)", async () => {
    const onOpenDetails = vi.fn();
    render(
      <PlatformBannerStrip
        banner={{ ...base, details }}
        onOpenDetails={onOpenDetails}
      />,
    );
    const link = screen.getByRole("button", { name: "Learn more" });
    expect(link).toHaveClass(
      "font-semibold",
      "underline",
      "underline-offset-2",
    );
    await userEvent.click(link);
    expect(onOpenDetails).toHaveBeenCalledTimes(1);
  });

  it("shows the trimmed link text when there is one (H4)", () => {
    render(
      <PlatformBannerStrip
        banner={{ ...base, details: { ...details, linkText: "  Read more  " } }}
      />,
    );
    expect(screen.getByRole("button", { name: "Read more" })).toHaveTextContent(
      /^Read more$/,
    );
  });

  it("has a 44 px close button on small screens and 36 px from sm (H13)", async () => {
    const onClose = vi.fn();
    render(
      <PlatformBannerStrip
        banner={{ ...base, isClosable: true }}
        onClose={onClose}
        className="extra"
      />,
    );
    const close = screen.getByRole("button", { name: "Close this notice" });
    expect(close).toHaveClass(
      "h-11",
      "w-11",
      "sm:h-9",
      "sm:w-9",
      "focus-visible:ring-2",
    );
    expect(close.querySelector("svg")).toHaveClass("h-[18px]", "w-[18px]");
    await userEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
