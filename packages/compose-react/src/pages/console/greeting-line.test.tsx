import { useAuthStore } from "@/store/auth.store";
import { useUserStore } from "@/store/user.store";
import type { BaseUser, UserDetails } from "@/models";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GreetingLine } from "./greeting-line";

const at = (hour: number) => vi.setSystemTime(new Date(2026, 11, 2, hour, 30));

describe("GreetingLine", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    useUserStore.setState({ userDetails: null });
    useAuthStore.setState({ user: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [8, "Good morning"],
    [14, "Good afternoon"],
    [21, "Good evening"],
  ])("greets for the time of day at %i:30", (hour, greeting) => {
    at(hour);
    render(<GreetingLine />);
    expect(screen.getByText(greeting)).toBeInTheDocument();
  });

  it("names the user by their profile's first name, after a comma", () => {
    at(9);
    useUserStore.setState({
      userDetails: { firstName: "Ada" } as UserDetails,
    });
    useAuthStore.setState({ user: { name: "Someone Else" } as BaseUser });

    const { container } = render(<GreetingLine />);

    expect(screen.getByText("Good morning,")).toBeInTheDocument();
    expect(screen.getByText("Ada")).toHaveClass("font-semibold");
    expect(container).toHaveTextContent("Good morning,Ada");
  });

  it("falls back to the first word of the signed-in user's name", () => {
    at(15);
    useAuthStore.setState({ user: { name: "  Grace Hopper " } as BaseUser });

    render(<GreetingLine />);

    expect(screen.getByText("Good afternoon,")).toBeInTheDocument();
    expect(screen.getByText("Grace")).toBeInTheDocument();
  });

  it("is just the greeting, with no comma, when no name is known", () => {
    at(20);
    const { container } = render(<GreetingLine />);
    expect(container).toHaveTextContent(/^Good evening$/);
  });

  it("shows a decorative time-of-day icon", () => {
    at(8);
    const { container } = render(<GreetingLine />);
    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("text-primary");
  });
});
