import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppConfigStoreState } from "@/store/app-config.store";
import { BlocksAppLayout } from "./blocks-app-layout.provider";

vi.mock("@/components/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/core")>()),
  Toaster: () => <div data-testid="toaster" />,
}));
vi.mock("@/store/app-config.store", () => ({
  CreateAppConfigStore: () => ({}),
}));

const renderLayout = (name: string) =>
  render(
    <BlocksAppLayout config={{ name } as AppConfigStoreState["config"]}>
      <span>app content</span>
    </BlocksAppLayout>,
  );

type EnvWindow = { __BLOCKS_ENV__?: unknown };
const originalEnv = (window as unknown as EnvWindow).__BLOCKS_ENV__;

/**
 * vitest.setup.ts installs a Proxy for __BLOCKS_ENV__ whose get trap answers
 * every key with the same stub value, so a written key cannot be read back.
 * Swap in a plain object and re-import the provider, which captures the
 * window.__BLOCKS_ENV__ reference at module load.
 */
const renderWithEnv = async (name: string, env: Record<string, string>) => {
  (
    window as unknown as { __BLOCKS_ENV__: Record<string, string> }
  ).__BLOCKS_ENV__ = env;
  vi.resetModules();
  const { BlocksAppLayout: Reloaded } =
    await import("./blocks-app-layout.provider");
  render(
    <Reloaded config={{ name } as AppConfigStoreState["config"]}>
      <span>app content</span>
    </Reloaded>,
  );
};

afterEach(() => {
  (window as unknown as EnvWindow).__BLOCKS_ENV__ = originalEnv;
});

describe("BlocksAppLayout", () => {
  it("renders children and the toaster for the blocks-os app", () => {
    renderLayout("blocks-os");

    expect(screen.getByText("app content")).toBeInTheDocument();
    expect(screen.getByTestId("toaster")).toBeInTheDocument();
  });

  it("renders children and the toaster for a non-os app", () => {
    renderLayout("blocks-logic");

    expect(screen.getByText("app content")).toBeInTheDocument();
    expect(screen.getByTestId("toaster")).toBeInTheDocument();
  });

  it("renders no platform banners and asks for none without the option (C1)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderLayout("blocks-release");
    await Promise.resolve();

    expect(
      screen.queryByRole("region", { name: "Notices" }),
    ).not.toBeInTheDocument();
    expect(
      fetchSpy.mock.calls.some(([url]) =>
        String(url).includes("/PlatformBanners/"),
      ),
    ).toBe(false);
    expect(document.documentElement).not.toHaveAttribute(
      "data-platform-banners",
    );
    expect(
      document.head.querySelector("style[data-platform-banners]"),
    ).toBeNull();
    fetchSpy.mockRestore();
  });

  describe("userBaseUrl", () => {
    const iamBaseUrl = "https://dev-iam.blocksdevelopers.com";

    it("uses the serving origin when the host app is blocks-iam", async () => {
      // IAM's API is same-origin with its own SPA, so the injected value would
      // send a preview host's calls to the canonical host instead of itself.
      await renderWithEnv("blocks-iam", { BLOCKS_IAM_BASE_URL: iamBaseUrl });

      expect(window.process?.env.userBaseUrl).toBe(window.location.origin);
    });

    it("uses the configured IAM base URL for every other app", async () => {
      await renderWithEnv("blocks-os", { BLOCKS_IAM_BASE_URL: iamBaseUrl });

      expect(window.process?.env.userBaseUrl).toBe(iamBaseUrl);
    });

    it("falls back to an empty string when the IAM base URL is unset", async () => {
      await renderWithEnv("blocks-logic", {});

      expect(window.process?.env.userBaseUrl).toBe("");
    });
  });

  describe("projectBaseUrl and notificationBaseUrl (logic merged into os)", () => {
    const os = "https://dev-os.blocksdevelopers.com";
    const logic = "https://dev-logic.blocksdevelopers.com";

    it("use BLOCKS_LOGIC_BASE_URL while the app still sets it", async () => {
      await renderWithEnv("blocks-release", {
        BLOCKS_OS_BASE_URL: os,
        BLOCKS_LOGIC_BASE_URL: logic,
      });

      expect(window.process?.env.projectBaseUrl).toBe(logic);
      expect(window.process?.env.notificationBaseUrl).toBe(logic);
    });

    it("use BLOCKS_OS_BASE_URL once BLOCKS_LOGIC_BASE_URL is gone", async () => {
      await renderWithEnv("blocks-release", { BLOCKS_OS_BASE_URL: os });

      expect(window.process?.env.projectBaseUrl).toBe(os);
      expect(window.process?.env.notificationBaseUrl).toBe(os);
    });

    it("keeps BLOCKS_OS_BASE_URL as the project base for blocks-os", async () => {
      await renderWithEnv("blocks-os", {
        BLOCKS_OS_BASE_URL: os,
        BLOCKS_LOGIC_BASE_URL: logic,
      });

      expect(window.process?.env.projectBaseUrl).toBe(os);
      expect(window.process?.env.notificationBaseUrl).toBe(logic);
    });
  });
});
