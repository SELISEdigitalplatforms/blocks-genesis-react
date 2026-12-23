import { render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { PlatformBannerMarkdown } from "./platform-banner-markdown";
import { platformBannerMarkdownChunk } from "./platform-banner-markdown-chunk";

// The first load of the Markdown renderer can take longer than a query's 1 s wait when the whole suite runs.
beforeAll(async () => {
  await platformBannerMarkdownChunk.load();
}, 30_000);

/** Renders, then waits for the lazily loaded renderer to fill the wrapper. */
const renderMarkdown = async (ui: ReactElement) => {
  const view = render(ui);
  await waitFor(() =>
    expect(view.container.firstElementChild?.childNodes.length).toBeGreaterThan(
      0,
    ),
  );
  return view;
};

const E7 =
  "> [!NOTE]\n> Read <b>this</b>\n\n[docs](https://docs.seliseblocks.com) [bad](javascript:alert(1)) ![logo](https://x/y.png)";

describe("PlatformBannerMarkdown (H7, C8)", () => {
  it("renders example E7 safely", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown content={E7} />,
    );
    const note = container.querySelector('[data-callout="note"]')!;
    expect(note).toHaveClass("rounded-md", "border", "p-3", "bg-blue-50");
    expect(note).toHaveTextContent("Note");
    expect(note).toHaveTextContent("Read <b>this</b>");
    expect(note.querySelector(".lucide-info")).not.toBeNull();

    const docs = screen.getByRole("link", { name: "docs" });
    expect(docs).toHaveAttribute("href", "https://docs.seliseblocks.com");
    expect(docs).toHaveAttribute("target", "_blank");
    expect(docs).toHaveAttribute("rel", "noopener noreferrer");
    expect(docs).toHaveClass("text-primary", "underline", "underline-offset-2");

    expect(screen.getByText("bad").closest("a")).toBeNull();
    expect(screen.getByText("logo").tagName).toBe("SPAN");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(container.querySelector("img, script, b")).toBeNull();
  });

  it("turns a [!WARNING] blockquote into a warning box", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown content={"> [!WARNING]\n> Downtime ahead"} />,
    );
    const box = container.querySelector('[data-callout="warning"]')!;
    expect(box).toHaveClass("bg-amber-50");
    expect(box).toHaveTextContent("Warning");
    expect(box).toHaveTextContent("Downtime ahead");
    expect(box.querySelector(".lucide-triangle-alert")).not.toBeNull();
  });

  it("drops a marker line that has nothing after it", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown content={"> [!note]\n>\n> Second paragraph"} />,
    );
    const box = container.querySelector('[data-callout="note"]')!;
    expect(box).toHaveTextContent("Second paragraph");
    expect(box).not.toHaveTextContent("[!note]");
  });

  it("keeps other blockquotes as quotes", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown content={"> Just a quote"} />,
    );
    expect(container.querySelector("blockquote")).toHaveClass(
      "border-l-2",
      "border-border",
      "pl-3",
      "text-muted-foreground",
    );
    expect(container.querySelector("[data-callout]")).toBeNull();
  });

  it("maps headings to h3 and h4, never larger than the title", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown
        content={
          "# One\n\n## Two\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six"
        }
      />,
    );
    expect(container.querySelectorAll("h1, h2, h5, h6")).toHaveLength(0);
    expect(container.querySelectorAll("h3")).toHaveLength(3);
    expect(container.querySelectorAll("h4")).toHaveLength(3);
    container.querySelectorAll("h3, h4").forEach((heading) => {
      expect(heading).toHaveClass(
        "text-sm",
        "font-semibold",
        "text-high-emphasis",
      );
    });
  });

  it("renders paragraphs, lists and emphasis", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown
        className="mt-3"
        content={
          "Some **bold** and *soft* text.\n\n- one\n- two\n\n1. first\n2. second"
        }
      />,
    );
    expect(container.firstElementChild).toHaveClass(
      "space-y-2",
      "text-sm",
      "leading-6",
      "mt-3",
    );
    expect(container.querySelector("strong")).toHaveTextContent("bold");
    expect(container.querySelector("em")).toHaveTextContent("soft");
    expect(container.querySelector("ul")).toHaveClass("list-disc", "pl-5");
    expect(container.querySelector("ol")).toHaveClass("list-decimal", "pl-5");
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it.each([
    "vbscript:msgbox(1)",
    "data:text/html;base64,PHNjcmlwdD4=",
    "/relative",
    "//evil.example.com",
    "",
  ])("keeps a %s link as text (C8)", async (href) => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown content={`[click](${href})`} />,
    );
    expect(container.querySelector("a")).toBeNull();
    expect(screen.getByText("click")).toBeInTheDocument();
  });

  it("links mailto addresses and GFM autolinks", async () => {
    await renderMarkdown(
      <PlatformBannerMarkdown
        content={"[mail](mailto:help@example.com) and https://example.com"}
      />,
    );
    expect(screen.getByRole("link", { name: "mail" })).toHaveAttribute(
      "href",
      "mailto:help@example.com",
    );
    expect(
      screen.getByRole("link", { name: "https://example.com" }),
    ).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows raw HTML blocks as text", async () => {
    const { container } = await renderMarkdown(
      <PlatformBannerMarkdown
        content={
          '<script>alert(1)</script>\n\n<img src="https://x/y.png" onerror="alert(1)">'
        }
      />,
    );
    expect(container.querySelector("script, img")).toBeNull();
    expect(container).toHaveTextContent("<script>alert(1)</script>");
  });

  it("loads the renderer on first use and shows nothing until then (C15)", () => {
    const load = vi
      .spyOn(platformBannerMarkdownChunk, "load")
      .mockReturnValue(new Promise(() => {}));
    const { container } = render(<PlatformBannerMarkdown content="Hello" />);
    expect(load).toHaveBeenCalledTimes(1);
    expect(container.firstElementChild).toBeEmptyDOMElement();
    load.mockRestore();
  });
});
