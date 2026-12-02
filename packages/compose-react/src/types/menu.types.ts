import { type LucideIcon } from "lucide-react";

export type Menu =
  | {
      type: "menu";
      id: string;
      name: string;
      path: string;
      icon?: LucideIcon;
      children?: Menu[];
      disabled?: boolean;
      badge?: "alpha" | "beta" | "new";
      desc?: string;
      /**
       * What the command palette (and the sidebar's Pinned list) calls this page, where `name`
       * only reads right under its sidebar heading — "Settings" inside an app. Defaults to `name`.
       */
      paletteName?: string;
    }
  | {
      type: "separator";
      id: string;
      /**
       * When set, this separator opens a labelled, collapsible nav group in `AppSidebar` that runs
       * until the next separator. Ignored by the older `SidebarMenuDesktop`.
       */
      label?: string;
      icon?: LucideIcon;
      /** Whether the group starts expanded. Defaults to true. */
      defaultOpen?: boolean;
      /**
       * Starts one embedded app's block of the sidebar ("Agent", "OS"), shown as a heading above
       * it. Sections after it belong to that app until a separator names another.
       */
      app?: string;
    };

/** A `Menu` narrowed to the navigable variant. */
export type MenuItem = Extract<Menu, { type: "menu" }>;
