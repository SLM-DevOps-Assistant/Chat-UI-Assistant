import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CopyButton } from "./CopyButton";

describe("CopyButton", () => {
  it("copies text via clipboard API and shows Copied state", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<CopyButton text="docker build ." label="Copy cmd" />);
    const button = screen.getByRole("button", { name: "Copy cmd" });
    fireEvent.click(button);

    expect(writeText).toHaveBeenCalledWith("docker build .");
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("evaluates getter function at click time", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<CopyButton text={() => "dynamic-value"} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(writeText).toHaveBeenCalledWith("dynamic-value");
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });
});
