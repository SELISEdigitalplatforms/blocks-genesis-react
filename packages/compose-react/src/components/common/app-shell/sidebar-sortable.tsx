import {
  createContext,
  useContext,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import {
  DndContext,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useReducedMotion } from "framer-motion";
import { GripVertical } from "lucide-react";
import { useT } from "@/i18n";
import { moveTo } from "@/lib/nav/sidebar-layout";
import { cn } from "@/lib/utils";

/**
 * Drops on what's under the pointer. The app blocks differ a lot in height, and measuring from the
 * dragged block's centre (the default) lands a tall block far past where it was let go. Keyboard
 * moves have no pointer, so they fall back to the closest centre.
 */
const underThePointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCenter(args);
};

/** The sidebar is one column: a dragged block moves up and down, never sideways. */
const alongTheColumn: Modifier = ({ transform }) => ({ ...transform, x: 0 });

export type SortableListProps = {
  ids: string[];
  /** What an entry is called, for what a screen reader hears while dragging. */
  nameOf: (id: string) => string;
  /** The whole new order, once an entry is dropped somewhere else. */
  onReorder: (ids: string[]) => void;
  children: ReactNode;
};

/**
 * A list the person can put in their own order by dragging, with a mouse, a finger, or the
 * keyboard (focus a handle, Space to lift, arrows to move, Space to drop, Escape to cancel). It
 * renders no element of its own; each entry is a {@link SortableEntry}.
 */
export function SortableList({
  ids,
  nameOf,
  onReorder,
  children,
}: SortableListProps) {
  const { t } = useT("genesis.shared");
  const sensors = useSensors(
    // A few pixels of travel before a drag starts, so a click on the handle stays a click.
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // A short press on touch, so swiping the sidebar still scrolls it.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const at = (id: string | number) => ({
    position: ids.indexOf(String(id)) + 1,
    total: ids.length,
  });
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      t("APP_SIDEBAR.DRAG_START", {
        name: nameOf(String(active.id)),
        ...at(active.id),
      }),
    onDragOver: ({ active, over }) =>
      over
        ? t("APP_SIDEBAR.DRAG_OVER", {
            name: nameOf(String(active.id)),
            ...at(over.id),
          })
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? t("APP_SIDEBAR.DRAG_END", {
            name: nameOf(String(active.id)),
            ...at(over.id),
          })
        : t("APP_SIDEBAR.DRAG_DROPPED", { name: nameOf(String(active.id)) }),
    onDragCancel: ({ active }) =>
      t("APP_SIDEBAR.DRAG_CANCEL", { name: nameOf(String(active.id)) }),
  };

  const drop = ({ active, over }: DragEndEvent) => {
    if (!over) return;
    const next = moveTo(ids, String(active.id), String(over.id));
    if (next !== ids) onReorder(next);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={underThePointer}
      modifiers={[alongTheColumn]}
      // An entry folds to its header while dragged (`FOLD_WHILE_DRAGGING`), so the drop targets
      // move up under it; keep measuring them through the drag.
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: t("APP_SIDEBAR.DRAG_INSTRUCTIONS"),
        },
      }}
      onDragEnd={drop}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

type Sortable = ReturnType<typeof useSortable>;
/** What an entry's handle needs from it. Only these: the rest of `useSortable` holds refs. */
type Handle = Pick<Sortable, "attributes" | "listeners" | "isDragging"> & {
  name: string;
  /** `setActivatorNodeRef`, for the handle element. */
  attachHandle: Sortable["setActivatorNodeRef"];
};
const HandleContext = createContext<Handle | null>(null);

export type SortableEntryProps = {
  id: string;
  /** What the entry is called, for its handle's label. */
  name: string;
  as?: ElementType;
  className?: string;
  children: ReactNode;
  [attribute: `data-${string}`]: string | undefined;
};

/**
 * One draggable entry of a {@link SortableList}. It moves as a whole, but only its
 * {@link DragHandle} starts a drag, so its links and buttons still click as usual.
 */
export function SortableEntry({
  id,
  name,
  as: Element = "div",
  className,
  children,
  ...rest
}: SortableEntryProps) {
  const reduceMotion = useReducedMotion();
  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    isDragging,
    transform,
    transition,
  } = useSortable({
    id,
    transition: reduceMotion
      ? null
      : { duration: 200, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" },
  });
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <HandleContext.Provider
      value={{
        attributes,
        listeners,
        attachHandle: setActivatorNodeRef,
        isDragging,
        name,
      }}
    >
      <Element
        ref={setNodeRef}
        style={style}
        data-dragging={isDragging ? "" : undefined}
        className={cn(
          className,
          // Lifted: above its neighbours as it passes them, on a card of its own.
          isDragging &&
            "relative z-10 rounded-sm bg-sidebar shadow-[0_4px_20px_hsl(var(--shadow-ink,219_34%_17%)/0.08),0_0_0_1px_hsl(var(--border))]",
        )}
        {...rest}
      >
        {children}
      </Element>
    </HandleContext.Provider>
  );
}

/**
 * The grip that drags its {@link SortableEntry}, in the sidebar's left gutter beside the row or
 * heading it's placed in. It shows with that row's other controls (`revealClassName`: hover,
 * keyboard focus, always at touch widths) and stays up while its entry is being dragged.
 */
export function DragHandle({ revealClassName }: { revealClassName: string }) {
  const { t } = useT("genesis.shared");
  const handle = useContext(HandleContext);
  if (!handle) return null;
  const { attachHandle, attributes, listeners, isDragging, name } = handle;
  const label = t("APP_SIDEBAR.REORDER", { name });

  return (
    <button
      type="button"
      ref={attachHandle}
      aria-label={label}
      title={label}
      {...attributes}
      {...listeners}
      // The row it sits in may be a link; a press here is for the drag, not for following it.
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      className={cn(
        "absolute -left-4 top-1/2 flex h-6 w-4 -translate-y-1/2 touch-none items-center justify-center",
        "rounded-sm text-muted-foreground transition-opacity duration-150 hover:text-high-emphasis",
        "cursor-grab active:cursor-grabbing",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "md:opacity-0",
        revealClassName,
        isDragging && "opacity-100 md:opacity-100",
      )}
    >
      <GripVertical aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  );
}
