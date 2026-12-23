import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/core/dialog/dialog";
import { PlatformBannerDetails } from "./platform-banner-details";
import PlatformBannerDialog from "./platform-banner-dialog";
import { platformBannerMarkdownChunk } from "./platform-banner-markdown-chunk";

const details = { title: "Planned work", content: "Maintenance **tonight**." };

// The first load of the Markdown renderer can take longer than a query's 1 s wait when the whole suite runs.
beforeAll(async () => {
  await platformBannerMarkdownChunk.load();
}, 30_000);

describe("PlatformBannerDetails (H4, H13, §4)", () => {
  it("renders the inline card for an admin preview", async () => {
    const { container } = render(
      <PlatformBannerDetails details={details} inline className="extra" />,
    );
    expect(container.firstElementChild).toHaveClass(
      "rounded-lg",
      "bg-background",
      "p-5",
      "extra",
    );
    const title = screen.getByRole("heading", {
      level: 3,
      name: "Planned work",
    });
    expect(title).toHaveClass(
      "pr-6",
      "text-lg",
      "font-semibold",
      "leading-7",
      "text-high-emphasis",
    );
    expect((await screen.findByText("tonight")).tagName).toBe("STRONG");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(container.querySelector("button")).toHaveTextContent("Close");
    expect(container.querySelector("button")).toHaveAttribute("tabindex", "-1");
  });

  it("shows the placeholder for an empty title", () => {
    render(
      <PlatformBannerDetails
        details={{ title: "  ", content: "" }}
        inline
        titlePlaceholder="Title"
      />,
    );
    expect(screen.getByRole("heading", { name: "Title" })).toHaveClass(
      "italic",
      "text-muted-foreground",
    );
  });

  it("is a window named by its title with a Close button, sized for small screens (H4, H13)", async () => {
    const onClose = vi.fn();
    render(<PlatformBannerDialog details={details} onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { name: "Planned work" });
    expect(dialog).toHaveClass(
      "w-[calc(100%-2rem)]",
      "max-w-[560px]",
      "max-h-[calc(100dvh-2rem)]",
      "overflow-y-auto",
    );
    expect(dialog).not.toHaveClass("w-full", "max-w-lg");
    // The footer's Close and the dialog's own corner button, which keeps its own label.
    const buttons = screen.getAllByRole("button", { name: "Close" });
    expect(buttons).toHaveLength(2);
    const footerClose = buttons.find((button) => !button.querySelector("svg"))!;
    expect(footerClose).toHaveTextContent(/^Close$/);
    await userEvent.click(footerClose);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape", async () => {
    const onClose = vi.fn();
    render(<PlatformBannerDialog details={details} onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("can be used inside a caller's Dialog", () => {
    render(
      <Dialog open>
        <PlatformBannerDetails details={details} />
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Planned work" })).toBeVisible();
  });
});
