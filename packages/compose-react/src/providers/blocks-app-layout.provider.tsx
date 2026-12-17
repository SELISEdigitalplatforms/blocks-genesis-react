import { Toaster } from "@/components/core";
// Direct import (no barrel file), so the banner window and its Markdown view stay out of this module's chunk.
import { PlatformBannerStack } from "@/components/common/platform-banner/platform-banner-stack";
import { BlocksAppLayoutContext } from "@/contexts";
import {
  CreateAppConfigStore,
  type AppConfigStoreState,
} from "@/store/app-config.store";
import { useDocumentLanguage } from "@/i18n/use-t";
import { getMergedAreaBaseUrl } from "@/lib/merged-area";
import type { RuntimeKey } from "@/types";
import { useState } from "react";

type BlocksAppLayoutProps = {
  children: React.ReactNode;
  config: Partial<AppConfigStoreState["config"]>;
};

declare global {
  interface Window {
    __BLOCKS_ENV__?: Partial<Record<RuntimeKey, string>>;
    process?: { env: Partial<Record<RuntimeKey, string>> };
  }
}

// window is typed Window & typeof globalThis, and @types/node contributes a
// global `process` whose type this browser shim cannot satisfy. Assign through
// a plain Window reference so only the declaration above applies.
const browserWindow: Window = window;
browserWindow.process = {
  env: window.__BLOCKS_ENV__ as Partial<Record<RuntimeKey, string>>,
};

export const BlocksAppLayout = ({ children, config }: BlocksAppLayoutProps) => {
  const [store] = useState(() => CreateAppConfigStore(config));
  const env = browserWindow.process?.env;
  if (env && config) {
    // Logic is served by the os host now: getMergedAreaBaseUrl uses BLOCKS_LOGIC_BASE_URL while the app still sets
    // it, else BLOCKS_OS_BASE_URL.
    env.projectBaseUrl =
      config.name === "blocks-os"
        ? (env.BLOCKS_OS_BASE_URL ?? "")
        : getMergedAreaBaseUrl("BLOCKS_LOGIC_BASE_URL");

    // When the host app IS blocks-iam, the IAM API is same-origin with this SPA
    // (the client is built into server/Api/wwwroot and one Kestrel serves both),
    // so the browser origin is authoritative. BLOCKS_IAM_BASE_URL is baked into
    // wwwroot at container start, before the app can know which host it will be
    // served on, so it points at the canonical host even on a per-PR preview —
    // which would send the preview's own login/me/status calls to shared dev.
    // Every other app talks to IAM cross-origin and keeps using the config value.
    env["userBaseUrl"] =
      config.name === "blocks-iam"
        ? globalThis.location.origin
        : env["BLOCKS_IAM_BASE_URL"] || "";

    env["notificationBaseUrl"] = getMergedAreaBaseUrl("BLOCKS_LOGIC_BASE_URL");
  }
  return (
    <BlocksAppLayoutContext.Provider value={store}>
      <DocumentLanguage />
      {config?.platformBanners === true && <PlatformBannerStack />}
      {children}
      <Toaster />
    </BlocksAppLayoutContext.Provider>
  );
};

/** Keeps `<html lang>` on the UI language on every page, with or without a language selector. */
function DocumentLanguage() {
  useDocumentLanguage();
  return null;
}
