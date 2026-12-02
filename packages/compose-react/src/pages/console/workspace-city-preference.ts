import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type WorkspaceCityPreference = {
  /** Whether the console shows the workspace city. Off until someone asks for it. */
  visible: boolean;
  setVisible: (visible: boolean) => void;
};

/** The localStorage key the preference is kept under (`{ state: { visible }, version }`). */
export const WORKSPACE_CITY_STORAGE_KEY = "console-workspace-city";

/**
 * Whether the workspace city is up on the console, for the host to pass as `showCity` (and
 * `onHideCity={() => setVisible(false)}`). Hidden by default; a command palette row and the
 * city's own hide button set it, and it is remembered per browser so a city you keep up stays up.
 */
export const useWorkspaceCityPreference = create<WorkspaceCityPreference>()(
  persist(
    (set) => ({
      visible: false,
      setVisible: (visible) => set({ visible }),
    }),
    {
      name: WORKSPACE_CITY_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
