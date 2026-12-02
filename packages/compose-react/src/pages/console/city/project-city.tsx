import { getEnvironmentRank } from "@/components/core/folder-3d";
import { useT, type TFunction } from "@/i18n";
import { cn } from "@/lib/utils";
import type { IProjectGroup } from "@/models";
import { createStorage } from "@/utils/storage";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Box, LayoutGrid, Sun, Sunset, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Skeleton } from "@/components/core/skeleton";
import { getEnvironmentLabel } from "../project-list-utils";
import { useOpenEnvironment } from "../use-open-environment";
import {
  cityLayout,
  environmentFill,
  occludersOf,
  toPoints,
  type CityFloor,
} from "./city-layout";
import { CityPlan } from "./city-plan";
import { ProjectOverviewAction } from "./project-overview-action";
import { LIT_WINDOW, SCENE, type CityMood } from "./city-mood";
import { CityCloud, CityPond, CitySun, CityTreeShape } from "./city-scenery";
import { TowerShape } from "./tower-shape";

export type CityView = "3d" | "2d";

const cityViewStorage = createStorage("local", { prefix: "console" });
const CITY_VIEW_KEY = "cityView";
const readCityView = (): CityView =>
  cityViewStorage.get<CityView>(CITY_VIEW_KEY) === "2d" ? "2d" : "3d";

const CITY_MOOD_KEY = "cityMood";
const readCityMood = (): CityMood =>
  cityViewStorage.get<CityMood>(CITY_MOOD_KEY) === "day" ? "day" : "golden";

type SwitchOption<T extends string> = {
  value: T;
  label: string;
  Icon: typeof Box;
};

const moods = (t: TFunction): SwitchOption<CityMood>[] => [
  { value: "day", label: t("CITY.DAYLIGHT"), Icon: Sun },
  { value: "golden", label: t("CITY.GOLDEN_HOUR"), Icon: Sunset },
];

const views = (t: TFunction): SwitchOption<CityView>[] => [
  { value: "3d", label: t("CITY.VIEW_3D"), Icon: Box },
  { value: "2d", label: t("CITY.VIEW_2D"), Icon: LayoutGrid },
];

/**
 * A two-option switch in the city's glass style: a see-through frame that lets the sky show
 * through, the chosen option on a frosted tab. Used for the time of day and for the view.
 */
function GlassSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SwitchOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex h-8 shrink-0 items-center gap-0.5 rounded-sm bg-white/25 p-0.5 ring-1 ring-white/50 backdrop-blur-sm dark:bg-white/[0.06] dark:ring-white/10"
    >
      {options.map(({ value: option, label: optionLabel, Icon }) => {
        const checked = value === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={optionLabel}
            title={optionLabel}
            onClick={() => onChange(option)}
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              checked
                ? "bg-card/85 text-high-emphasis shadow-sm"
                : "text-muted-foreground hover:bg-card/40 hover:text-high-emphasis",
            )}
          >
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}

const LABEL_MAX = 22;

const shortName = (name: string) =>
  name.length > LABEL_MAX ? `${name.slice(0, LABEL_MAX - 1).trimEnd()}…` : name;

type HoveredFloor = { towerId: string; floor: CityFloor };

type ProjectCityProps = {
  groups: IProjectGroup[];
  /** The project lifted in the city — shared with the cards, so hovering either finds the other. */
  activeProjectId: string | null;
  onActiveProjectChange: (tenantGroupId: string | null) => void;
  /** The console's environment filter; the chips set it and the city fades every other floor. */
  environmentFilter?: string;
  onEnvironmentFilterChange?: (environment?: string) => void;
  /** Puts the city away; it comes back from the command palette. */
  onHide?: () => void;
};

/**
 * The workspace as an isometric city on a ground slab, at the top of the console: a tower per
 * project, a floor per environment (dev at the base, prod at the top), a lit window per
 * domain, a beacon for production and a flag for a shared project.
 *
 * Every floor is a door: hover one and the caption names it, click and you are in that
 * environment's dashboard. Hovering a tower lifts it and highlights its card below, and
 * hovering a card lifts its tower. The chips filter the whole console to one environment.
 *
 * Pointer-only by design: the project cards right below are the keyboard and screen-reader
 * path to the same projects and environments, so nothing here is a second tab stop.
 */
export function ProjectCity({
  groups,
  activeProjectId,
  onActiveProjectChange,
  environmentFilter,
  onEnvironmentFilterChange,
  onHide,
}: ProjectCityProps) {
  const { t } = useT("genesis.console");
  const reducedMotion = useReducedMotion() ?? false;
  const openEnvironment = useOpenEnvironment();
  const layout = useMemo(() => cityLayout(groups), [groups]);
  const [hoveredFloor, setHoveredFloor] = useState<HoveredFloor | null>(null);
  // 3D is the skyline; 2D lays the same buildings flat as labelled, clickable floors.
  const [view, setView] = useState<CityView>(readCityView);
  // Golden hour by default; daylight is the same city at midday. Remembered per browser.
  const [mood, setMood] = useState<CityMood>(readCityMood);
  const scene = SCENE[mood];
  const changeMood = (next: CityMood) => {
    setMood(next);
    cityViewStorage.set(CITY_MOOD_KEY, next);
  };
  const changeView = (next: CityView) => {
    setView(next);
    setHoveredFloor(null);
    cityViewStorage.set(CITY_VIEW_KEY, next);
  };
  const active = layout.towers.find(
    (tower) => tower.group.tenantGroupId === activeProjectId,
  );
  // Buildings standing in front of the active one step aside: they fade and let the pointer
  // through, so a tall tower's lower floors stay reachable behind a shorter one.
  const occluding = useMemo(
    () =>
      new Set(
        active
          ? occludersOf(layout.towers, active).map(
              (tower) => tower.group.tenantGroupId,
            )
          : [],
      ),
    [active, layout.towers],
  );
  const { x, y, width, height } = layout.viewBox;

  const environments = useMemo(
    () =>
      [
        ...new Set(
          layout.towers.flatMap((tower) =>
            tower.floors.map((floor) => floor.environment.environment),
          ),
        ),
      ].sort((a, b) => getEnvironmentRank(a) - getEnvironmentRank(b)),
    [layout],
  );

  const leaveCity = () => {
    setHoveredFloor(null);
    onActiveProjectChange(null);
  };

  return (
    <figure
      data-card=""
      className="flex flex-col overflow-hidden rounded-sm border bg-card"
    >
      {/* In both views the sunset sky runs behind the header too, so the bar and the scene read as one
          surface with no rule between them: lavender high up, warming through rose to gold at the
          horizon, and in dark mode the same sky at dusk. */}
      <div
        className={cn(
          "flex flex-col transition-[background-image] duration-500",
          scene.sky,
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          {onEnvironmentFilterChange && environments.length > 1 ? (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={t("CITY.FILTER_ARIA")}
            >
              <button
                type="button"
                aria-pressed={!environmentFilter}
                onClick={() => onEnvironmentFilterChange(undefined)}
                className={cn(
                  "inline-flex h-5 items-center rounded-[5px] bg-muted px-2 text-[11px] font-medium text-high-emphasis transition-[opacity,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  !environmentFilter
                    ? "ring-2 ring-primary ring-offset-1 ring-offset-card"
                    : "opacity-60 hover:opacity-100",
                )}
              >
                {t("CITY.ALL")}
              </button>
              {environments.map((environment) => {
                const pressed = environmentFilter === environment;
                return (
                  <button
                    key={environment}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() =>
                      onEnvironmentFilterChange(
                        pressed ? undefined : environment,
                      )
                    }
                    // Filled with the environment's shade, like the cards' tags. The chosen one
                    // takes a ring; the rest step back, as every other floor does in the city.
                    style={{
                      backgroundColor: environmentFill(environment).top,
                      color: environmentFill(environment).text,
                    }}
                    className={cn(
                      "inline-flex h-5 items-center rounded-[5px] px-2 text-[11px] font-medium shadow-[inset_0_-1px_0_rgb(0_0_0/0.1)] transition-[opacity,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      pressed &&
                        "ring-2 ring-primary ring-offset-1 ring-offset-card",
                      environmentFilter &&
                        !pressed &&
                        "opacity-45 hover:opacity-100",
                    )}
                  >
                    {getEnvironmentLabel(environment)}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">
              {t("CITY.PROJECTS", { count: layout.towers.length })} ·{" "}
              {t("CITY.ENVIRONMENT_TYPES", { count: environments.length })}
            </span>
          )}
          <div className="flex shrink-0 items-center gap-2">
            <GlassSwitch
              label={t("CITY.TIME_OF_DAY")}
              options={moods(t)}
              value={mood}
              onChange={changeMood}
            />
            {/* 3D for the skyline, 2D for wide labelled floors that are easier to hit. */}
            <GlassSwitch
              label={t("CITY.CITY_VIEW")}
              options={views(t)}
              value={view}
              onChange={changeView}
            />
            {onHide && (
              <button
                type="button"
                onClick={onHide}
                aria-label={t("CITY.HIDE")}
                title={t("CITY.HIDE_HINT")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground ring-1 ring-white/50 backdrop-blur-sm transition-colors duration-150 hover:bg-card/50 hover:text-high-emphasis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:ring-white/10"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {view === "2d" ? (
            <motion.div
              key="2d"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
            >
              <CityPlan
                towers={layout.towers}
                activeProjectId={activeProjectId}
                onActiveProjectChange={onActiveProjectChange}
                pickedEnvironment={environmentFilter ?? null}
                onFloorHover={(tower, floor) =>
                  setHoveredFloor(
                    floor
                      ? { towerId: tower.group.tenantGroupId, floor }
                      : null,
                  )
                }
                onOpenEnvironment={openEnvironment}
                mood={mood}
              />
            </motion.div>
          ) : (
            <motion.div
              key="3d"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative h-[clamp(260px,34vw,440px)]"
            >
              <svg
                viewBox={`${x} ${y} ${width} ${height}`}
                preserveAspectRatio="xMidYMid meet"
                className="absolute inset-0 h-full w-full overflow-visible"
                role="img"
                aria-label={t("CITY.SCENE_ARIA", {
                  count: layout.towers.length,
                })}
                onPointerLeave={leaveCity}
              >
                <CitySun
                  at={
                    mood === "day"
                      ? [layout.sun[0] + 16, layout.sun[1] - 40]
                      : layout.sun
                  }
                  mood={mood}
                />

                {/* Ground slab, streets, then every lot, so no lot is painted over a nearer tower. */}
                <g aria-hidden="true">
                  <polygon
                    points={toPoints(layout.slab.left)}
                    className={scene.slabLeft}
                  />
                  <polygon
                    points={toPoints(layout.slab.right)}
                    className={scene.slabRight}
                  />
                  {/* The lawn ringing the district, then the paved district itself. */}
                  <polygon
                    points={toPoints(layout.slab.top)}
                    className={scene.lawn}
                  />
                  <polygon
                    points={toPoints(layout.pavement)}
                    className={scene.pavement}
                  />
                  {layout.ponds.map((pond) => (
                    <CityPond key={pond.join()} points={pond} mood={mood} />
                  ))}
                  {layout.streets.map(([from, to]) => (
                    <line
                      key={`${from.join()}-${to.join()}`}
                      x1={from[0]}
                      y1={from[1]}
                      x2={to[0]}
                      y2={to[1]}
                      className={scene.street}
                      strokeWidth={1.5}
                      strokeDasharray="6 5"
                      strokeLinecap="round"
                    />
                  ))}
                  {layout.towers.map((tower) => (
                    <polygon
                      key={`lot-${tower.group.tenantGroupId}`}
                      points={toPoints(tower.lot)}
                      className={cn(
                        scene.lot,
                        "transition-[stroke] duration-200",
                        tower.group.tenantGroupId === activeProjectId &&
                          "stroke-primary",
                      )}
                      strokeWidth={
                        tower.group.tenantGroupId === activeProjectId ? 1.5 : 1
                      }
                    />
                  ))}
                </g>

                {/* Towers and trees in one pass, back to front, so a nearer tree passes in front of
                  a tower and a nearer tower in front of a tree. */}
                {[
                  ...layout.towers.map((tower) => ({
                    kind: "tower" as const,
                    depth: tower.depth,
                    tower,
                  })),
                  ...layout.trees.map((tree, index) => ({
                    kind: "tree" as const,
                    depth: tree.depth,
                    tree,
                    index,
                  })),
                ]
                  .sort((a, b) => a.depth - b.depth)
                  .map((item) => {
                    if (item.kind === "tree") {
                      return (
                        <CityTreeShape
                          key={`tree-${item.index}`}
                          tree={item.tree}
                          reducedMotion={reducedMotion}
                          delay={
                            0.3 + Math.max(0, Math.min(item.depth, 9)) * 0.06
                          }
                          mood={mood}
                        />
                      );
                    }
                    const { tower } = item;
                    const id = tower.group.tenantGroupId;
                    const isActive = activeProjectId === id;
                    const isOccluding = occluding.has(id);
                    return (
                      <ProjectOverviewAction key={id} group={tower.group}>
                        {(openProject) => (
                          <g
                            data-tower={id}
                            data-occluding={isOccluding || undefined}
                            className={cn(
                              "transition-opacity duration-200",
                              openProject && "cursor-pointer",
                              activeProjectId !== null &&
                                !isActive &&
                                "opacity-40",
                              isOccluding &&
                                "pointer-events-none opacity-[0.18]",
                            )}
                            // The building itself — roof, plinth, the gaps between floors — opens the
                            // project; a floor's own click enters its environment instead.
                            onClick={openProject}
                            onPointerEnter={() => onActiveProjectChange(id)}
                            onPointerLeave={() => {
                              setHoveredFloor(null);
                              if (isActive) onActiveProjectChange(null);
                            }}
                          >
                            {/* One hit area for the whole building, so crossing the gaps between
                          floors never drops it. */}
                            <polygon
                              points={toPoints(tower.silhouette)}
                              fill="transparent"
                            />
                            <TowerShape
                              tower={tower}
                              reducedMotion={reducedMotion}
                              goldenHour={mood === "golden"}
                              entrance
                              lifted={isActive}
                              pickedEnvironment={environmentFilter ?? null}
                              hoveredFloorId={
                                hoveredFloor?.towerId === id
                                  ? hoveredFloor.floor.environment.itemId
                                  : null
                              }
                              onFloorEnter={(floor) =>
                                setHoveredFloor({ towerId: id, floor })
                              }
                              onFloorClick={openEnvironment}
                            />
                          </g>
                        )}
                      </ProjectOverviewAction>
                    );
                  })}

                {layout.clouds.map((cloud, index) => (
                  <CityCloud
                    key={cloud.at.join()}
                    at={cloud.at}
                    scale={cloud.scale}
                    index={index}
                    mood={mood}
                    reducedMotion={reducedMotion}
                  />
                ))}

                {/* The floor under the pointer names itself: a tag in its own shade, just left of it,
                  so neighbouring floors are easy to tell apart. */}
                {active &&
                  hoveredFloor?.towerId === active.group.tenantGroupId &&
                  (() => {
                    const { floor } = hoveredFloor;
                    const label = getEnvironmentLabel(
                      floor.environment.environment,
                    );
                    const lift = reducedMotion ? 0 : 7;
                    const [lx, ly0] = floor.left[0];
                    const [, ly1] = floor.left[3];
                    const y = (ly0 + ly1) / 2 - lift;
                    const width = label.length * 5.4 + 12;
                    const x = lx - 6 - width;
                    return (
                      <g aria-hidden="true" className="pointer-events-none">
                        <rect
                          x={x}
                          y={y - 7.5}
                          width={width}
                          height={15}
                          rx={3.5}
                          fill={floor.fill.top}
                          className="stroke-white/70 dark:stroke-black/40"
                          strokeWidth={1}
                        />
                        <text
                          x={x + width / 2}
                          y={y + 3.2}
                          textAnchor="middle"
                          fill={floor.fill.text}
                          className="text-[9px] font-semibold"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })()}

                {/* The active tower's name, as a sign above its roof. Only one at a time: in a dense
                  isometric city, a name on every roof reads as belonging to the wrong tower. */}
                {active && (
                  <text
                    aria-hidden="true"
                    x={active.label[0]}
                    y={active.label[1] - (reducedMotion ? 0 : 7)}
                    textAnchor="middle"
                    className="pointer-events-none fill-high-emphasis stroke-card text-[10px] font-semibold [paint-order:stroke]"
                    strokeWidth={4}
                    strokeLinejoin="round"
                  >
                    {shortName(active.name)}
                  </text>
                )}
              </svg>
            </motion.div>
          )}
        </AnimatePresence>
        <figcaption className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-xs text-muted-foreground">
          <CityLegend />
        </figcaption>
      </div>
    </figure>
  );
}

/**
 * The city's key, always the same: the footer stays still while you explore, and the scene
 * itself names whatever is under the pointer (the floor's tag, the tower's sign).
 */
function CityLegend() {
  const { t } = useT("genesis.console");
  return (
    <>
      <span>{t("CITY.LEGEND_KEY")}</span>
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-[2px]"
          style={{ backgroundColor: LIT_WINDOW }}
        />
        {t("CITY.LEGEND_WINDOW")}
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary" />
        {t("CITY.LEGEND_BEACON")}
      </span>
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="h-0 w-0 border-y-[4px] border-l-[7px] border-y-transparent border-l-medium-emphasis"
        />
        {t("CITY.LEGEND_FLAG")}
      </span>
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-[2px] bg-[hsl(218_12%_78%)]"
        />
        {t("CITY.LEGEND_DISABLED")}
      </span>
    </>
  );
}

/** Mirrors the section while projects load: the tag row and view switch, the scene, the key. */
export function ProjectCitySkeleton() {
  return (
    <div
      data-card=""
      className="flex flex-col overflow-hidden rounded-sm border bg-card"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {[28, 72, 52, 52, 36, 64].map((width, index) => (
            <Skeleton
              key={index}
              className="h-5 rounded-[5px]"
              style={{ width }}
            />
          ))}
        </div>
        <div className="flex items-center gap-0.5">
          <Skeleton className="h-7 w-7 rounded-[6px]" />
          <Skeleton className="h-7 w-7 rounded-[6px]" />
        </div>
      </div>
      <Skeleton className="h-[clamp(260px,34vw,440px)] rounded-none" />
      <div className="flex min-h-11 items-center gap-4 border-t border-border/60 px-4 py-2.5">
        <Skeleton className="h-3 w-72" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}
