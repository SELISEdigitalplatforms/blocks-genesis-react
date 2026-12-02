import { describe, it, expect, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { RoadScrollbar } from "./road-scrollbar";

function Street({
  scrollWidth,
  clientWidth,
}: {
  scrollWidth: number;
  clientWidth: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div
        id="street"
        data-testid="street"
        ref={(node) => {
          ref.current = node;
          if (!node) return;
          // jsdom has no layout: give the street the sizes a real one would have.
          Object.defineProperty(node, "scrollWidth", {
            configurable: true,
            value: scrollWidth,
          });
          Object.defineProperty(node, "clientWidth", {
            configurable: true,
            value: clientWidth,
          });
          node.scrollTo = ((options: ScrollToOptions) => {
            node.scrollLeft = options.left ?? 0;
            node.dispatchEvent(new Event("scroll"));
          }) as typeof node.scrollTo;
          node.scrollBy = ((options: ScrollToOptions) => {
            node.scrollLeft += options.left ?? 0;
            node.dispatchEvent(new Event("scroll"));
          }) as typeof node.scrollBy;
        }}
      />
      <RoadScrollbar scrollerRef={ref} controls="street" />
    </>
  );
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("RoadScrollbar", () => {
  it("lays no road when the street fits", () => {
    render(<Street scrollWidth={800} clientWidth={800} />);
    expect(screen.queryByRole("scrollbar")).toBeNull();
  });

  it("drives the car along as the street scrolls, and the street with the arrow keys", () => {
    render(<Street scrollWidth={2000} clientWidth={1000} />);
    const road = screen.getByRole("scrollbar", {
      name: "Drive along the street",
    });
    expect(road.getAttribute("aria-controls")).toBe("street");
    expect(road.getAttribute("aria-valuenow")).toBe("0");

    const street = screen.getByTestId("street");
    street.scrollLeft = 500;
    fireEvent.scroll(street);
    expect(road.getAttribute("aria-valuenow")).toBe("50");

    fireEvent.keyDown(road, { key: "End" });
    expect(street.scrollLeft).toBeGreaterThan(500);
    fireEvent.keyDown(road, { key: "Home" });
    expect(street.scrollLeft).toBe(0);
  });
});
