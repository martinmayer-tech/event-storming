// 0000191 REQ-008 AC-4: the Share panel copies the board id and the board name, each with its own button (ADR-0197).
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SharePanel } from "../src/SharePanel";
import type { CanvasAccessList, ShareApi } from "../src/shareApi";

const VIEW: CanvasAccessList = {
  canvasId: "checkout-flow",
  role: "editor",
  members: [{ subject: "sub-alice", email: "alice@example.test", role: "owner" }],
  invites: [],
};

/** The outline of the copy icon, which the token copy button also draws. */
const COPY_PATHS = ["M9 9h11v11H9z", "M15 9V4H4v11h5"];

function api(): ShareApi {
  return {
    listAgentTokens: vi.fn(async () => []),
    issueAgentToken: vi.fn(async () => {
      throw new Error("not used");
    }),
    revokeAgentToken: vi.fn(async () => undefined),
    rotateAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    renameAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    listAccess: vi.fn(async () => VIEW),
    putInvite: vi.fn(async () => undefined),
    deleteInvite: vi.fn(async () => undefined),
    removeMember: vi.fn(async () => undefined),
  };
}

let writeText: ReturnType<typeof vi.fn<(text: string) => Promise<void>>>;

beforeEach(() => {
  writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

afterEach(cleanup);

async function openDialog(): Promise<HTMLElement> {
  render(<SharePanel api={api()} canvasName="Checkout" canvasId="checkout-flow" />);
  fireEvent.click(screen.getByRole("button", { name: "Share" }));
  await screen.findByRole("list", { name: "Members" });
  return screen.getByRole("dialog");
}

function iconPaths(button: HTMLElement): string[] {
  return [...button.querySelectorAll("path")].map((path) => path.getAttribute("d") ?? "");
}

describe("0000191 REQ-008 AC-4: copy the board id", () => {
  it("shows the board id in code font beside a copy icon button, with no label text or hint", async () => {
    const dialog = await openDialog();
    const id = within(dialog).getByText("checkout-flow");
    expect(id.tagName).toBe("CODE");
    expect(getComputedStyle(id).userSelect).not.toBe("none");
    const button = within(dialog).getByRole("button", { name: "Copy board id" });
    expect(button.getAttribute("data-tooltip")).toBe("Copy board id");
    expect(button.textContent).toBe("");
    expect(button.classList.contains("es-icon-button")).toBe(true);
    expect(iconPaths(button)).toEqual(COPY_PATHS);
    // The id and its button sit side by side in one element, with nothing else in it.
    expect(button.parentElement).toBe(id.parentElement);
    expect(id.parentElement?.textContent).toBe("checkout-flow");
    expect(within(dialog).queryByText(/Board id:/)).toBeNull();
  });

  it("copies the id and announces Board id copied", async () => {
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Copy board id" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("checkout-flow"));
    expect(writeText).toHaveBeenCalledTimes(1);
    const notice = await within(dialog).findByText("Board id copied");
    expect(notice.closest("[aria-live]")).not.toBeNull();
  });
});

describe("0000191 REQ-008 AC-4: copy the board name", () => {
  it("puts a separate copy icon button beside the board name", async () => {
    const dialog = await openDialog();
    const button = within(dialog).getByRole("button", { name: "Copy board name" });
    expect(button.getAttribute("data-tooltip")).toBe("Copy board name");
    expect(button.textContent).toBe("");
    expect(iconPaths(button)).toEqual(COPY_PATHS);
    expect(button).not.toBe(within(dialog).getByRole("button", { name: "Copy board id" }));
  });

  it("copies the name, not the id, and announces Board name copied", async () => {
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Copy board name" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Checkout"));
    expect(writeText).not.toHaveBeenCalledWith("checkout-flow");
    expect(await within(dialog).findByText("Board name copied")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Copy board id" }));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith("checkout-flow"));
    expect(writeText.mock.calls.map(([text]) => text)).toEqual(["Checkout", "checkout-flow"]);
    expect(await within(dialog).findByText("Board id copied")).toBeTruthy();
  });
});
