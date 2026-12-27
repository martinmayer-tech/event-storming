import { cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlockEmailChangePage } from "../src/BlockEmailChangePage";

afterEach(cleanup);

describe("0000161 block email change page", () => {
  it("posts the token once and says the change is blocked", async () => {
    const block = vi.fn(async () => "blocked" as const);
    render(
      <StrictMode>
        <BlockEmailChangePage token="tok-1" block={block} />
      </StrictMode>,
    );
    expect(screen.getByRole("status").textContent).toBe("Blocking the change.");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The change is blocked. Your email address stays the same.",
    );
    expect(block).toHaveBeenCalledTimes(1);
    expect(block).toHaveBeenCalledWith("tok-1");
  });

  it("says the link no longer works when the server knows no such change", async () => {
    render(<BlockEmailChangePage token="used" block={vi.fn(async () => "gone" as const)} />);
    expect((await screen.findByRole("alert")).textContent).toBe("This link no longer works.");
  });

  it("says the link no longer works when it has no token, and posts nothing", () => {
    const block = vi.fn(async () => "blocked" as const);
    render(<BlockEmailChangePage token={null} block={block} />);
    expect(screen.getByRole("alert").textContent).toBe("This link no longer works.");
    expect(block).not.toHaveBeenCalled();
  });

  it("says something went wrong on any other failure", async () => {
    const block = vi.fn(async (): Promise<"blocked" | "gone"> => {
      throw new Error("offline");
    });
    render(<BlockEmailChangePage token="tok-1" block={block} />);
    expect((await screen.findByRole("alert")).textContent).toBe("Something went wrong. Try the link again later.");
  });
});

describe("0000163 REQ-002 block email change page design", () => {
  it("AC-6: the page shows the app header with no account controls", () => {
    render(<BlockEmailChangePage token={null} block={vi.fn(async () => "gone" as const)} />);
    const banner = screen.getByRole("banner");
    expect(banner.querySelector("a")?.textContent).toBe("Event Storming");
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Email change" })).toBeTruthy();
  });
});
