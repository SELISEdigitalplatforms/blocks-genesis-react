/**
 * Spec §10 Part 1: the scenario tests, through the real `BlocksAppLayout` with the app's QueryClient, as an app
 * that sets `config.platformBanners` renders it. `fetch` is stubbed; `vitest.setup.ts` resolves every runtime key
 * (including BLOCKS_OS_BASE_URL and BLOCKS_X_BLOCKS_KEY) to "https://test.local".
 */
// First: the Markdown parser's development build reads Node's `process` when it loads, and BlocksAppLayout's
// module replaces `window.process` with its browser shim. Browsers and app builds use the production build.
import "react-markdown";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
} from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RightSidePanel,
  RightSidePanelBody,
  RightSidePanelProvider,
} from "@/components/core/right-side-panel";
import { BlocksAppLayout } from "@/providers/blocks-app-layout.provider";
import type { AppConfig } from "@/store/app-config.store";
import { useAuthStore } from "@/store/auth.store";
import { useImpersonateStore } from "@/store/impersonate.store";
import { PLATFORM_BANNER_LAYOUT_RULES } from "./platform-banner-layout";
import { platformBannerDialogChunk } from "./platform-banner-dialog-chunk";
import { resetPlatformBannerPageView } from "./platform-banner-storage";
import type { IPlatformBanner } from "./platform-banner.types";

const GET_ACTIVE =
  "https://test.local/api/os/PlatformBanners/GetActive?service=blocks-release";

const details = (overrides: Partial<IPlatformBanner["details"]> = {}) => ({
  linkText: "",
  title: "Planned work",
  content: "Maintenance tonight.",
  autoOpen: false,
  ...overrides,
});

const a1: IPlatformBanner = {
  id: "a1",
  version: 3,
  type: "Warning",
  message: "Planned maintenance on Saturday.",
  isClosable: true,
  details: details(),
};
const b2: IPlatformBanner = {
  id: "b2",
  version: 1,
  type: "Success",
  message: "The new console is live.",
  isClosable: false,
  details: null,
};

const info = (id: string, overrides: Partial<IPlatformBanner> = {}) => ({
  id,
  version: 1,
  type: "Info" as const,
  message: `Notice ${id}`,
  isClosable: true,
  details: null,
  ...overrides,
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
const ok = (banners: unknown[]) =>
  json({ isSuccess: true, errors: {}, banners });

/** What the next GetActive call answers; read at call time. */
let answer: (init?: RequestInit) => Promise<Response>;
const fetchMock = vi.fn((url: RequestInfo | URL, init?: RequestInit) =>
  String(url).includes("/api/os/PlatformBanners/GetActive")
    ? answer(init)
    : Promise.resolve(json({}, 404)),
);
const answerWith = (banners: unknown[]) => {
  answer = () => Promise.resolve(ok(banners));
};
const activeCalls = () =>
  fetchMock.mock.calls.filter(([url]) =>
    String(url).includes("/api/os/PlatformBanners/GetActive"),
  );

const OPT_IN: Partial<AppConfig> = {
  name: "blocks-release",
  platformBanners: true,
};

const newClient = () =>
  new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });

const renderApp = ({
  config = OPT_IN,
  client = newClient(),
  children = <p>app</p>,
}: {
  config?: Partial<AppConfig>;
  client?: QueryClient;
  children?: ReactNode;
} = {}) => {
  const view = render(
    <QueryClientProvider client={client}>
      <BlocksAppLayout config={config}>{children}</BlocksAppLayout>
    </QueryClientProvider>,
  );
  return { ...view, client };
};

const notices = () => screen.queryByRole("region", { name: "Notices" });
const strips = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-banner-type]"));
const styleElements = () =>
  document.head.querySelectorAll("style[data-platform-banners]");
const html = document.documentElement;

const expectNoLayout = () => {
  expect(html).not.toHaveAttribute("data-platform-banners");
  expect(html.style.getPropertyValue("--platform-banner-height")).toBe("");
  expect(styleElements()).toHaveLength(0);
};

/** Lets pending fetches, query updates and effects settle (real timers). */
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 20)));

beforeEach(() => {
  localStorage.clear();
  resetPlatformBannerPageView();
  useAuthStore.setState({ isAuthenticated: true });
  useImpersonateStore.setState({ isInitialized: true, detachedReason: null });
  fetchMock.mockClear();
  answerWith([]);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  useAuthStore.setState({ isAuthenticated: false });
  useImpersonateStore.setState({ isInitialized: false, detachedReason: null });
  focusManager.setFocused(undefined);
});

describe("platform banners in BlocksAppLayout (§10 Part 1)", () => {
  it.each([
    ["missing", { name: "blocks-release" }],
    ["false", { name: "blocks-release", platformBanners: false }],
  ] as const)(
    "1. option %s: no request, no section, <html> and <head> unchanged (C1, E1)",
    async (_case, config) => {
      answerWith([a1, b2]);
      renderApp({ config });
      await settle();
      expect(activeCalls()).toHaveLength(0);
      expect(notices()).not.toBeInTheDocument();
      expect(screen.getByText("app")).toBeInTheDocument();
      expectNoLayout();
    },
  );

  it.each([
    ["signed out", () => useAuthStore.setState({ isAuthenticated: false })],
    [
      "session status not loaded (E8)",
      () => useImpersonateStore.setState({ isInitialized: false }),
    ],
    [
      "detached window",
      () => useImpersonateStore.setState({ detachedReason: "another-project" }),
    ],
  ])("2. %s: no request, no strips (C2)", async (_case, arrange) => {
    answerWith([a1, b2]);
    arrange();
    renderApp();
    await settle();
    expect(activeCalls()).toHaveLength(0);
    expect(notices()).not.toBeInTheDocument();
  });

  it("2. starts asking once the session status has answered (C2, A2)", async () => {
    answerWith([b2]);
    useImpersonateStore.setState({ isInitialized: false });
    renderApp();
    await settle();
    expect(activeCalls()).toHaveLength(0);
    act(() => useImpersonateStore.setState({ isInitialized: true }));
    expect(await screen.findByText(b2.message)).toBeInTheDocument();
    expect(activeCalls()).toHaveLength(1);
  });

  it("3. two banners: one exact request, strips in order with roles, icons, classes and controls (H1–H4, H13, E2)", async () => {
    answerWith([a1, b2]);
    renderApp();
    const section = await screen.findByRole("region", { name: "Notices" });

    expect(activeCalls()).toHaveLength(1);
    const [url, init] = activeCalls()[0] as [string, RequestInit];
    expect(url).toBe(GET_ACTIVE);
    expect(init.credentials).toBe("include");
    expect(new Headers(init.headers).get("X-Blocks-Key")).toBe(
      "https://test.local",
    );

    expect(section).toHaveClass(
      "sticky",
      "top-0",
      "z-[45]",
      "flex",
      "flex-col",
    );
    // Before the app's own content.
    expect(
      section.compareDocumentPosition(screen.getByText("app")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const [first, second] = strips();
    expect(strips()).toHaveLength(2);
    expect(first).toHaveAttribute("data-banner-type", "Warning");
    expect(first?.parentElement).toHaveAttribute("role", "alert");
    expect(first).toHaveClass("bg-amber-50", "dark:bg-amber-950/20");
    expect(first?.querySelector("svg")).toHaveClass("lucide-triangle-alert");
    expect(
      within(first!).getByRole("button", { name: "Learn more" }),
    ).toBeVisible();
    expect(
      within(first!).getByRole("button", { name: "Close this notice" }),
    ).toHaveClass("h-11", "w-11", "sm:h-9", "sm:w-9");

    expect(second).toHaveAttribute("data-banner-type", "Success");
    expect(second?.parentElement).toHaveAttribute("role", "status");
    expect(second).toHaveClass("bg-emerald-50");
    expect(second?.querySelector("svg")).toHaveClass("lucide-circle-check");
    expect(within(second!).queryByRole("button")).not.toBeInTheDocument();
  });

  it("3. Critical is an alert, Info a status", async () => {
    answerWith([
      info("i1"),
      { ...info("c1"), type: "Critical", isClosable: false },
    ]);
    renderApp();
    await screen.findByRole("region", { name: "Notices" });
    const [first, second] = strips();
    expect(first?.parentElement).toHaveAttribute("role", "status");
    expect(second?.parentElement).toHaveAttribute("role", "alert");
    expect(second?.querySelector("svg")).toHaveClass("lucide-octagon-alert");
  });

  it("4. Learn more loads the window on first open; Escape closes it and focus returns (H4, H12)", async () => {
    const load = vi.spyOn(platformBannerDialogChunk, "load");
    answerWith([a1]);
    renderApp();
    const link = await screen.findByRole("button", { name: "Learn more" });
    expect(load).not.toHaveBeenCalled();

    await userEvent.click(link);
    const dialog = await screen.findByRole("dialog", { name: "Planned work" });
    expect(load).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(dialog).toHaveTextContent("Maintenance tonight."),
    );
    expect(
      within(dialog).getAllByRole("button", { name: "Close" }),
    ).toHaveLength(2);

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(link).toHaveFocus());
  });

  it("4. the Close button also returns focus to the link (H4)", async () => {
    answerWith([{ ...a1, details: details({ linkText: "Details" }) }]);
    renderApp();
    const link = await screen.findByRole("button", { name: "Details" });
    await userEvent.click(link);
    const dialog = await screen.findByRole("dialog");
    const footerClose = within(dialog)
      .getAllByRole("button", { name: "Close" })
      .find((button) => !button.querySelector("svg"))!;
    await userEvent.click(footerClose);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(link).toHaveFocus());
  });

  it("5. closing stores the version, survives a reload, and a new version shows it again (H5, E3)", async () => {
    answerWith([a1, b2]);
    const first = renderApp();
    await userEvent.click(
      await screen.findByRole("button", { name: "Close this notice" }),
    );
    expect(screen.queryByText(a1.message)).not.toBeInTheDocument();
    expect(screen.getByText(b2.message)).toBeInTheDocument();
    expect(localStorage.getItem("platform-banner:closed:a1")).toBe("3");
    first.unmount();

    // Reload: a new page view, same answer.
    resetPlatformBannerPageView();
    const second = renderApp();
    expect(await screen.findByText(b2.message)).toBeInTheDocument();
    expect(screen.queryByText(a1.message)).not.toBeInTheDocument();

    answerWith([{ ...a1, version: 4 }, b2]);
    await act(() => second.client.refetchQueries());
    expect(await screen.findByText(a1.message)).toBeInTheDocument();
  });

  it("5. a closed banner comes back after its hours, in a tab that stays open", async () => {
    answerWith([{ ...a1, reopenAfterHours: 720 }, b2]);
    renderApp();
    const button = await screen.findByRole("button", {
      name: "Close this notice",
    });
    // Not setInterval: the 5-minute refresh is not under test, and 30 days hold thousands of them.
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    fireEvent.click(button);
    expect(screen.queryByText(a1.message)).not.toBeInTheDocument();

    // 30 days is past the longest browser timeout, so the wait takes two.
    act(() => vi.advanceTimersByTime(720 * 3_600_000 - 1));
    expect(screen.queryByText(a1.message)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText(a1.message)).toBeInTheDocument();
  });

  it("5. a non-closable banner has no close button and a closed record does not hide it (C7)", async () => {
    localStorage.setItem("platform-banner:closed:b2", "1");
    answerWith([b2]);
    renderApp();
    const strip = await screen.findByText(b2.message);
    expect(strip).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Close this notice" }),
    ).not.toBeInTheDocument();
  });

  it("6. auto-open: one window at a time, in order, once per version (H6, E6)", async () => {
    const x = {
      ...info("x", { isClosable: false }),
      details: details({ title: "Window x", autoOpen: true }),
    };
    const y = {
      ...info("y", { isClosable: false }),
      details: details({ title: "Window y", autoOpen: true }),
    };
    answerWith([x, y]);
    const first = renderApp();

    expect(
      await screen.findByRole("dialog", { name: "Window x" }),
    ).toBeVisible();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(localStorage.getItem("platform-banner:opened:x")).toBe("1");
    expect(localStorage.getItem("platform-banner:opened:y")).toBeNull();

    await userEvent.keyboard("{Escape}");
    expect(
      await screen.findByRole("dialog", { name: "Window y" }),
    ).toBeVisible();
    expect(localStorage.getItem("platform-banner:opened:y")).toBe("1");
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    first.unmount();

    resetPlatformBannerPageView();
    renderApp();
    await screen.findByText(x.message);
    await settle();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("7. the window renders example E7's Markdown safely (H7, C8)", async () => {
    answerWith([
      {
        ...a1,
        details: details({
          content:
            "> [!NOTE]\n> Read <b>this</b>\n\n[docs](https://docs.seliseblocks.com) [bad](javascript:alert(1)) ![logo](https://x/y.png)",
        }),
      },
    ]);
    renderApp();
    await userEvent.click(
      await screen.findByRole("button", { name: "Learn more" }),
    );
    const dialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(dialog.querySelector('[data-callout="note"]')).not.toBeNull(),
    );
    const note = dialog.querySelector('[data-callout="note"]')!;
    expect(note).toHaveTextContent("Note");
    expect(note).toHaveTextContent("Read <b>this</b>");
    const docs = within(dialog).getByRole("link", { name: "docs" });
    expect(docs).toHaveAttribute("target", "_blank");
    expect(docs).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(dialog).getByText("bad").closest("a")).toBeNull();
    expect(within(dialog).getByText("logo")).toBeInTheDocument();
    expect(document.querySelector("img, script, b")).toBeNull();
  });

  it("8. while strips show: attribute, height variable and exactly one created style element; then all removed (H8, H15, C16, E9)", async () => {
    const createElement = vi.spyOn(document, "createElement");
    let resize: ResizeObserverCallback | undefined;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    answerWith([a1, b2]);
    const { client } = renderApp();
    const section = await screen.findByRole("region", { name: "Notices" });

    expect(html).toHaveAttribute("data-platform-banners", "");
    expect(html.style.getPropertyValue("--platform-banner-height")).toBe("0px");
    expect(styleElements()).toHaveLength(1);
    expect(styleElements()[0]?.textContent).toBe(PLATFORM_BANNER_LAYOUT_RULES);
    expect(PLATFORM_BANNER_LAYOUT_RULES).toBe(
      "html[data-platform-banners] .fixed.left-0.right-0.top-0 { top: var(--platform-banner-height, 0px); }\n" +
        "html[data-platform-banners] .h-screen { height: calc(100vh - var(--platform-banner-height, 0px)); }",
    );
    const created = createElement.mock.results
      .map((result) => result.value as unknown)
      .filter((element) => element instanceof HTMLStyleElement);
    expect(created).toContain(styleElements()[0]);

    // The stack's height follows its size.
    vi.spyOn(section, "getBoundingClientRect").mockReturnValue({
      height: 72,
    } as DOMRect);
    act(() => resize?.([], {} as ResizeObserver));
    expect(html.style.getPropertyValue("--platform-banner-height")).toBe(
      "72px",
    );

    answerWith([]);
    await act(() => client.refetchQueries());
    await waitFor(() => expect(notices()).not.toBeInTheDocument());
    expectNoLayout();
  });

  it("8. an empty answer shows nothing and touches nothing (H15, E9)", async () => {
    answerWith([]);
    renderApp();
    await settle();
    expect(activeCalls()).toHaveLength(1);
    expect(notices()).not.toBeInTheDocument();
    expectNoLayout();
  });

  it("9. the open right side panel starts below the banners, and at 60px without them (H9, C1)", async () => {
    answerWith([b2]);
    const panelApp = (
      <RightSidePanelProvider defaultOpen topOffset={60}>
        <RightSidePanel ariaLabel="Assistant">
          <RightSidePanelBody>panel</RightSidePanelBody>
        </RightSidePanel>
      </RightSidePanelProvider>
    );
    const { client } = renderApp({ children: panelApp });
    const panel = () =>
      document.querySelector<HTMLElement>('[data-slot="right-side-panel"]')!;
    await screen.findByText(b2.message);
    expect(panel().style.top).toBe(
      "calc(60px + var(--platform-banner-height, 0px))",
    );

    answerWith([]);
    await act(() => client.refetchQueries());
    await waitFor(() => expect(panel().style.top).toBe("60px"));
  });

  it("10. refreshes every 5 minutes while visible, never while hidden, and on focus only after 60 s (H10, C14)", async () => {
    vi.useFakeTimers();
    answerWith([b2]);
    renderApp();
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(activeCalls()).toHaveLength(1);
    expect(screen.getByText(b2.message)).toBeInTheDocument();

    // Focus after 30 s: too soon.
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    act(() => focusManager.setFocused(true));
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(activeCalls()).toHaveLength(1);

    // Focus after 65 s: one request.
    await act(() => vi.advanceTimersByTimeAsync(35_000));
    act(() => focusManager.setFocused(false));
    act(() => focusManager.setFocused(true));
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(activeCalls()).toHaveLength(2);

    // The 5-minute refresh.
    await act(() => vi.advanceTimersByTimeAsync(300_000));
    expect(activeCalls()).toHaveLength(3);

    // Hidden tab: no interval request, and none on reconnect.
    act(() => focusManager.setFocused(false));
    await act(() => vi.advanceTimersByTimeAsync(900_000));
    act(() => {
      window.dispatchEvent(new Event("offline"));
      window.dispatchEvent(new Event("online"));
    });
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(activeCalls()).toHaveLength(3);
  });

  it("10. the newest answer replaces the banners (H10)", async () => {
    answerWith([b2]);
    const { client } = renderApp();
    await screen.findByText(b2.message);
    answerWith([a1]);
    await act(() => client.refetchQueries());
    expect(await screen.findByText(a1.message)).toBeInTheDocument();
    expect(screen.queryByText(b2.message)).not.toBeInTheDocument();
  });

  it("11. moving between pages keeps the stack and sends no request (H11)", async () => {
    answerWith([b2]);
    const client = newClient();
    const { rerender } = renderApp({ client, children: <p>page one</p> });
    await screen.findByText(b2.message);
    rerender(
      <QueryClientProvider client={client}>
        <BlocksAppLayout config={OPT_IN}>
          <p>page two</p>
        </BlocksAppLayout>
      </QueryClientProvider>,
    );
    await settle();
    expect(screen.getByText("page two")).toBeInTheDocument();
    expect(screen.getByText(b2.message)).toBeInTheDocument();
    expect(activeCalls()).toHaveLength(1);
  });

  it("12. a 401 refreshes nothing, signs nobody out and leaves the caches alone (C3, E4)", async () => {
    answer = () => Promise.resolve(json({}, 401));
    const client = newClient();
    client.setQueryData(["other"], "kept");
    const href = window.location.href;
    renderApp({ client });
    await settle();
    expect(activeCalls()).toHaveLength(1);
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("/oidc/token")),
    ).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(client.getQueryData(["other"])).toBe("kept");
    expect(window.location.href).toBe(href);
    expect(notices()).not.toBeInTheDocument();
  });

  it.each([
    ["400 unknown service", () => json({ errors: { Service: "x" } }, 400)],
    ["500", () => json({}, 500)],
    [
      "HTML",
      () =>
        new Response("<html></html>", {
          headers: { "content-type": "text/html" },
        }),
    ],
    ["isSuccess false", () => json({ isSuccess: false, banners: [] })],
    ["banners not an array", () => json({ isSuccess: true, banners: "x" })],
  ])(
    "13. %s keeps the last good banners, with no toast or error text (C4)",
    async (_case, failure) => {
      answerWith([b2]);
      const { client } = renderApp();
      await screen.findByText(b2.message);
      answer = () => Promise.resolve(failure());
      await act(() => client.refetchQueries());
      await settle();
      expect(activeCalls()).toHaveLength(2);
      expect(screen.getByText(b2.message)).toBeInTheDocument();
      expect(document.querySelector("[data-sonner-toast]")).toBeNull();
    },
  );

  it("13. a network error keeps the last good banners, and no retry follows (C4)", async () => {
    answerWith([b2]);
    const { client } = renderApp();
    await screen.findByText(b2.message);
    answer = () => Promise.reject(new TypeError("Failed to fetch"));
    await act(() => client.refetchQueries());
    await settle();
    expect(activeCalls()).toHaveLength(2);
    expect(screen.getByText(b2.message)).toBeInTheDocument();
  });

  it("13. a request with no answer is aborted at 5 s and the page never waits (C5, E10)", async () => {
    vi.useFakeTimers();
    answer = (init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        );
      });
    renderApp();
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(screen.getByText("app")).toBeInTheDocument();
    const init = activeCalls()[0]?.[1];
    expect(init?.signal?.aborted).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(5_000));
    expect(init?.signal?.aborted).toBe(true);
    expect(notices()).not.toBeInTheDocument();
    expect(activeCalls()).toHaveLength(1);
  });

  it("14. signing out hides every strip, closes the window and clears the layout (C6)", async () => {
    answerWith([a1, b2]);
    renderApp();
    await userEvent.click(
      await screen.findByRole("button", { name: "Learn more" }),
    );
    await screen.findByRole("dialog");
    act(() => useAuthStore.setState({ isAuthenticated: false }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(notices()).not.toBeInTheDocument();
    expectNoLayout();
  });

  it("15. shows at most the first three, applying closed records after the cut (C10, E5)", async () => {
    answerWith([info("n1"), info("n2"), info("n3"), info("n4")]);
    const first = renderApp();
    await screen.findByText("Notice n1");
    expect(strips().map((strip) => strip.textContent)).toEqual([
      "Notice n1",
      "Notice n2",
      "Notice n3",
    ]);
    first.unmount();

    localStorage.setItem("platform-banner:closed:n2", "1");
    renderApp();
    await screen.findByText("Notice n1");
    expect(strips().map((strip) => strip.textContent)).toEqual([
      "Notice n1",
      "Notice n3",
    ]);
  });

  it("16. a window chunk that fails to load shows nothing, and the next open tries again (C11)", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi
      .spyOn(platformBannerDialogChunk, "load")
      .mockRejectedValueOnce(new Error("chunk failed"));
    answerWith([a1]);
    renderApp();
    const link = await screen.findByRole("button", { name: "Learn more" });
    await userEvent.click(link);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    // React reports the failure it caught once its Suspense retry has run.
    await waitFor(() => expect(errors).toHaveBeenCalled(), { timeout: 3_000 });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(a1.message)).toBeInTheDocument();
    expect(screen.getByText("app")).toBeInTheDocument();

    await userEvent.click(link);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(
      await screen.findByRole("dialog", { name: "Planned work" }),
    ).toBeVisible();
  });

  it("17. the window stays open when its banner leaves the answer (C12)", async () => {
    answerWith([a1]);
    const { client } = renderApp();
    await userEvent.click(
      await screen.findByRole("button", { name: "Learn more" }),
    );
    await screen.findByRole("dialog");
    answerWith([]);
    await act(() => client.refetchQueries());
    await waitFor(() => expect(notices()).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "Planned work" })).toBeVisible();
  });

  it("18. without a QueryClientProvider the app and the toaster still render, with no banners (C13)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answerWith([a1]);
    render(
      <BlocksAppLayout config={OPT_IN}>
        <p>app</p>
      </BlocksAppLayout>,
    );
    await settle();
    expect(screen.getByText("app")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: /Notifications/ }),
    ).toBeInTheDocument();
    expect(notices()).not.toBeInTheDocument();
    expect(activeCalls()).toHaveLength(0);
  });

  it("19. with storage blocked, closing and auto-open still work for the page view (C9)", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const auto = {
      ...info("auto", { isClosable: false }),
      details: details({ title: "Auto", autoOpen: true }),
    };
    answerWith([a1, auto]);
    const { client } = renderApp();
    expect(await screen.findByRole("dialog", { name: "Auto" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Close this notice" }));
    expect(screen.queryByText(a1.message)).not.toBeInTheDocument();

    await act(() => client.refetchQueries());
    await settle();
    expect(screen.queryByText(a1.message)).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
