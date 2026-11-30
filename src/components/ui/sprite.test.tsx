import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { Sprite } from "./sprite";

const view = (src: string | null | undefined) => <Sprite src={src} size={56} fallback={<span>3</span>} />;

describe("Sprite", () => {
  it("shows the image", () => {
    const { container } = render(view("https://example.test/a.png"));
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.test/a.png");
    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  // A reused <img> keeps painting the old Pokémon until the new file arrives.
  it("starts a fresh image when the source changes", () => {
    const { container, rerender } = render(view("https://example.test/a.png"));
    const first = container.querySelector("img");
    rerender(view("https://example.test/b.png"));
    expect(container.querySelector("img")).not.toBe(first);
  });

  it("shows the placeholder without a source", () => {
    render(view(undefined));
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("falls back to the placeholder when the image is broken, until the source changes", () => {
    const { container, rerender } = render(view("https://example.test/broken.png"));
    fireEvent.error(container.querySelector("img")!);
    expect(screen.getByText("3")).toBeInTheDocument();
    rerender(view("https://example.test/b.png"));
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.test/b.png");
  });
});
