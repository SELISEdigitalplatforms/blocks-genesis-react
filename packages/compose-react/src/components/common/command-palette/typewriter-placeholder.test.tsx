import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TypewriterPlaceholder } from "./typewriter-placeholder";

describe("TypewriterPlaceholder", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // Each step's timer is scheduled by an effect after the previous step commits, so time has to
  // move one act() at a time for the chain to keep going.
  const advance = (ms: number) => {
    for (let elapsed = 0; elapsed < ms; elapsed += 25) {
      act(() => void vi.advanceTimersByTime(25));
    }
  };

  it("types each phrase out, pauses, then moves to the next and wraps around", () => {
    const { container } = render(
      <TypewriterPlaceholder phrases={["Hi", "Yo"]} />,
    );
    const overlay = container.firstElementChild as HTMLElement;

    expect(overlay.getAttribute("aria-hidden")).toBe("true");
    expect(overlay.textContent).toBe("");
    advance(75);
    expect(overlay.textContent).toBe("H");
    advance(75);
    expect(overlay.textContent).toBe("Hi");

    // Holds the finished phrase before starting the next one from empty.
    advance(2000);
    expect(overlay.textContent).toBe("Hi");
    advance(200);
    expect(overlay.textContent).toBe("");
    advance(150);
    expect(overlay.textContent).toBe("Yo");

    advance(2200 + 150);
    expect(overlay.textContent).toBe("Hi");
  });
});
