import { environmentOptions } from "@/constants/environment-options";

/**
 * Environment shades: one hue (218), light (dev) to deep (prod). The project folder's pages,
 * the console's environment tags and the workspace city's floors all draw an environment in
 * these, so every marker of it reads as one key. The same in light and dark mode: they are
 * the environments' own colours, not theme tokens.
 */

/** The pages' hue and saturation. */
export const ENVIRONMENT_HUE = "218 78%";

/**
 * Page lightness per environment: the light-to-deep ramp the app's environment cards use
 * (`app/constants/environment-options.ts` → `environmentBackgrounds`), on this hue.
 */
export const ENVIRONMENT_LIGHTNESS: Record<string, number> = {
  dev: 90,
  test: 86,
  stg: 76,
  iat: 66,
  uat: 58,
  "prod-shadow": 44,
  "pre-prod": 36,
  prod: 28,
};
/** The lightness of an environment the ramp doesn't know. */
export const FALLBACK_LIGHTNESS = 86;

/** An environment's lightness on the ramp. */
export const environmentLightness = (environment: string) =>
  ENVIRONMENT_LIGHTNESS[environment] ?? FALLBACK_LIGHTNESS;

/**
 * An environment's shade on the folder's ramp, light (dev) to deep (prod), so anything that
 * marks an environment — the console's environment tags, for one — matches its page here.
 */
export const getEnvironmentShade = (environment: string) =>
  `hsl(${ENVIRONMENT_HUE} ${environmentLightness(environment)}%)`;

/**
 * An environment's colours wherever it is drawn as a floor — the city's faces, the 2D plan's
 * rows and the cards' strip: its folder shade on top, the same hue stepped darker for the
 * sides, a pane colour for unlit windows, and a text colour that reads on the shade.
 */
export const environmentFill = (environment: string, disabled = false) => {
  if (disabled) {
    return {
      top: "hsl(218 12% 84%)",
      left: "hsl(218 10% 72%)",
      right: "hsl(218 10% 62%)",
      unlit: "hsl(218 10% 40% / 0.18)",
      text: "hsl(218 14% 36%)",
    };
  }
  const lightness = environmentLightness(environment);
  return {
    top: `hsl(218 78% ${lightness}%)`,
    // Deep prod stays navy on every face, never black.
    left: `hsl(218 70% ${Math.max(lightness - 9, 22)}%)`,
    right: `hsl(218 64% ${Math.max(lightness - 16, 17)}%)`,
    // A dark pane on a light floor, a faint pale one on a deep floor.
    unlit:
      lightness >= 70 ? "hsl(218 60% 36% / 0.22)" : "rgb(255 255 255 / 0.14)",
    text: lightness >= 62 ? "hsl(218 64% 18%)" : "#fff",
  };
};

/** Ranks an environment dev → prod; unknown environments sort last. */
export const getEnvironmentRank = (environment: string) =>
  environmentOptions.find((option) => option.value === environment)?.index ??
  Infinity;
