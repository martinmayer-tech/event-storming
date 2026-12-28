// REGRESSION-CANDIDATE: covers the edit form, delete, and focus rules of the sticky list, tagged for human review
import {
  addSticky,
  deleteSticky,
  listStickies,
  setFormat,
  updateSticky,
  type Sticky,
} from "@event-storming/board-model";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseKind, pickerValue } from "./kindPicker";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

function createSession(): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access: { state: "granted", readOnly: false },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

/** The "Kind: text" label of each item in the "Stickies" list. */
function stickyLabels(): string[] {
  const list = screen.getByRole("list", { name: "Stickies" });
  return within(list)
    .queryAllByRole("listitem")
    .map((item) => item.querySelector(".sticky-label")?.textContent ?? "");
}

function editForm(): HTMLElement {
  return screen.getByRole("form", { name: "Edit sticky" });
}

function field(name: string): HTMLInputElement {
  return within(editForm()).getByLabelText(name);
}

function renderWith(...stickies: Array<Parameters<typeof addSticky>[1]>): {
  session: CanvasSession;
  added: Sticky[];
} {
  const session = createSession();
  // Each sticky gets its own creation time, so list order is the given order.
  const clock = vi.spyOn(Date, "now");
  const added = stickies.map((input, index) => {
    clock.mockReturnValue(1_000 + index);
    return addSticky(session.doc, input);
  });
  clock.mockRestore();
  render(<CanvasPage canvasId="edit-canvas" session={session} />);
  openStickies();
  return { session, added };
}

afterEach(() => {
  cleanup();
});

describe("req-003-edit-move-delete", () => {
  it("each item names its sticky in its Edit and Delete buttons", () => {
    renderWith({ text: "Place order", kind: "command", x: 40, y: 40 });

    expect(
      screen.getByRole("button", { name: "Edit Command: Place order" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Delete Command: Place order" }),
    ).toBeTruthy();
  });

  it("the edit form starts with the values of the sticky", () => {
    renderWith({ text: "Order placed", x: 40, y: 40 });

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Domain event: Order placed" }),
    );

    expect(field("Text").value).toBe("Order placed");
    expect(pickerValue(field("Kind"))).toBe("domain-event");
    expect(field("X").value).toBe("40");
    expect(field("Y").value).toBe("40");
  });

  it("AC-1: Save writes text, kind, and position", () => {
    const { session } = renderWith({ text: "Order placed", x: 40, y: 40 });
    // Software Design offers policy in the kind select (0000010 ADR-0024).
    act(() => {
      setFormat(session.doc, "software-design");
    });
    const editButton = screen.getByRole("button", {
      name: "Edit Domain event: Order placed",
    });

    fireEvent.click(editButton);
    fireEvent.change(field("Text"), { target: { value: "Order shipped" } });
    chooseKind(field("Kind"), "policy");
    fireEvent.change(field("X"), { target: { value: "300" } });
    fireEvent.change(field("Y"), { target: { value: "200" } });
    fireEvent.click(within(editForm()).getByRole("button", { name: "Save" }));

    expect(stickyLabels()).toEqual(["Policy: Order shipped"]);
    const [sticky] = listStickies(session.doc);
    expect(sticky).toMatchObject({
      text: "Order shipped",
      kind: "policy",
      x: 300,
      y: 200,
    });
    expect(screen.queryByRole("form", { name: "Edit sticky" })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Edit Policy: Order shipped" }),
    );
  });

  it("Save writes only the changed fields", () => {
    const { session, added } = renderWith({
      text: "Order placed",
      x: 40,
      y: 40,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Domain event: Order placed" }),
    );
    act(() => {
      updateSticky(session.doc, added[0]!.id, { text: "Order taken" });
    });
    fireEvent.change(field("X"), { target: { value: "120" } });
    fireEvent.click(within(editForm()).getByRole("button", { name: "Save" }));

    expect(listStickies(session.doc)[0]).toMatchObject({
      text: "Order taken",
      x: 120,
      y: 40,
    });
  });

  it("Cancel closes the form and writes nothing", () => {
    const { session } = renderWith({ text: "Order placed", x: 40, y: 40 });
    const editButton = screen.getByRole("button", {
      name: "Edit Domain event: Order placed",
    });
    let updates = 0;
    session.doc.on("update", () => {
      updates += 1;
    });

    fireEvent.click(editButton);
    fireEvent.change(field("Text"), { target: { value: "Order shipped" } });
    fireEvent.click(within(editForm()).getByRole("button", { name: "Cancel" }));

    expect(updates).toBe(0);
    expect(stickyLabels()).toEqual(["Domain event: Order placed"]);
    expect(screen.queryByRole("form", { name: "Edit sticky" })).toBeNull();
    expect(document.activeElement).toBe(editButton);
  });

  it("Save stays disabled while X or Y holds no finite number", () => {
    renderWith({ text: "Order placed", x: 40, y: 40 });

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Domain event: Order placed" }),
    );
    const save = within(editForm()).getByRole("button", { name: "Save" });
    expect(save).toHaveProperty("disabled", false);

    fireEvent.change(field("X"), { target: { value: "" } });
    expect(save).toHaveProperty("disabled", true);

    fireEvent.change(field("X"), { target: { value: "10" } });
    fireEvent.change(field("Y"), { target: { value: "" } });
    expect(save).toHaveProperty("disabled", true);

    fireEvent.change(field("Y"), { target: { value: "20" } });
    expect(save).toHaveProperty("disabled", false);
  });

  it("the Text field caps input at 500 characters", () => {
    renderWith({ text: "Order placed", x: 40, y: 40 });

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Domain event: Order placed" }),
    );

    expect(field("Text").maxLength).toBe(500);
  });

  it("the form closes when another client deletes its sticky", () => {
    const { session, added } = renderWith({
      text: "Order placed",
      x: 40,
      y: 40,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Domain event: Order placed" }),
    );
    expect(editForm()).toBeTruthy();

    act(() => {
      deleteSticky(session.doc, added[0]!.id);
    });

    expect(screen.queryByRole("form", { name: "Edit sticky" })).toBeNull();
    expect(stickyLabels()).toEqual([]);
  });

  it("AC-3: Delete removes the sticky and moves focus to the next item", () => {
    const { session } = renderWith(
      { text: "Order placed", x: 40, y: 40 },
      { text: "Payment taken", x: 280, y: 40 },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Domain event: Order placed" }),
    );

    expect(stickyLabels()).toEqual(["Domain event: Payment taken"]);
    expect(listStickies(session.doc)).toHaveLength(1);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Edit Domain event: Payment taken" }),
    );
  });

  it("deleting the last item moves focus to the Sticky text box", () => {
    renderWith({ text: "Order placed", x: 40, y: 40 });

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Domain event: Order placed" }),
    );

    expect(stickyLabels()).toEqual([]);
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Sticky text" }),
    );
  });

  it("0000011 REQ-003: Escape in the Kind field acts as Cancel", () => {
    const { session } = renderWith({ text: "Order placed", x: 40, y: 40 });
    const editButton = screen.getByRole("button", {
      name: "Edit Domain event: Order placed",
    });
    let updates = 0;
    session.doc.on("update", () => {
      updates += 1;
    });

    fireEvent.click(editButton);
    fireEvent.change(field("Text"), { target: { value: "Order shipped" } });
    const kind = within(editForm()).getByLabelText("Kind");
    fireEvent.keyDown(kind, { key: "Escape" });

    expect(updates).toBe(0);
    expect(stickyLabels()).toEqual(["Domain event: Order placed"]);
    expect(screen.queryByRole("form", { name: "Edit sticky" })).toBeNull();
    expect(document.activeElement).toBe(editButton);
  });
});

/** Deletes a sticky in a second document, then applies that update here, as another client would. */
function deleteFromOtherClient(session: CanvasSession, id: string): void {
  const other = new Y.Doc();
  Y.applyUpdate(other, Y.encodeStateAsUpdate(session.doc));
  const before = Y.encodeStateVector(session.doc);
  deleteSticky(other, id);
  act(() => {
    Y.applyUpdate(session.doc, Y.encodeStateAsUpdate(other, before), "remote");
  });
  other.destroy();
}

function liveRegion(): string {
  return document.querySelector('[aria-live="polite"].visually-hidden')?.textContent ?? "";
}

describe("0000043 REQ-001 edit focus after a remote delete (ADR-0059)", () => {
  it("AC-1: the form closes, focus moves to the next Edit button, and the page names the sticky", () => {
    const { session, added } = renderWith(
      { text: "Order placed", x: 40, y: 40 },
      { text: "Order shipped", x: 80, y: 40 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    field("Text").focus();

    deleteFromOtherClient(session, added[0]!.id);

    expect(screen.queryByRole("form", { name: "Edit sticky" })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Edit Domain event: Order shipped" }),
    );
    expect(liveRegion()).toBe("Another person deleted Domain event: Order placed");
  });

  it("AC-2: with no next sticky, focus moves to Sticky text", () => {
    const { session, added } = renderWith({ text: "Order placed", x: 40, y: 40 });
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    field("Text").focus();

    deleteFromOtherClient(session, added[0]!.id);

    expect(document.activeElement).toBe(screen.getByLabelText("Sticky text"));
    expect(liveRegion()).toBe("Another person deleted Domain event: Order placed");
  });

  it("AC-2: focus on another control stays there, and a later edit form opens", () => {
    const { session, added } = renderWith(
      { text: "Order placed", x: 40, y: 40 },
      { text: "Order shipped", x: 80, y: 40 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    const kindSelect = screen.getByLabelText("Sticky kind");
    kindSelect.focus();

    deleteFromOtherClient(session, added[0]!.id);

    expect(document.activeElement).toBe(kindSelect);
    expect(liveRegion()).toBe("Another person deleted Domain event: Order placed");
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order shipped" }));
    expect(field("Text").value).toBe("Order shipped");
  });
});

describe("0000064 REQ-002 edit form range (ADR-0080)", () => {
  it("AC-2: Save turns off while X or Y lies past the coordinate range", () => {
    renderWith({ text: "Order placed", x: 40, y: 40 });
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    const save = within(editForm()).getByRole("button", { name: "Save" });
    expect(field("X").min).toBe("-100000000");
    expect(field("Y").max).toBe("100000000");

    fireEvent.change(field("X"), { target: { value: "1000000000" } });
    expect(save).toHaveProperty("disabled", true);
    fireEvent.change(field("X"), { target: { value: "100000000" } });
    fireEvent.change(field("Y"), { target: { value: "-100000001" } });
    expect(save).toHaveProperty("disabled", true);
    fireEvent.change(field("Y"), { target: { value: "-100000000" } });
    expect(save).toHaveProperty("disabled", false);
  });

  it("AC-2: a far sticky from an older canvas still saves a text edit", () => {
    const { session, added } = renderWith({ text: "Order placed", x: 40, y: 40 });
    const id = (added[0] as Sticky).id;
    // An older canvas may hold a sticky past the range. The document check still passes it.
    act(() => {
      (session.doc.getMap("stickies").get(id) as Y.Map<unknown>).set("x", 2e9);
    });
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    const save = within(editForm()).getByRole("button", { name: "Save" });
    expect(save).toHaveProperty("disabled", false);
    fireEvent.change(field("Text"), { target: { value: "Order paid" } });
    fireEvent.click(save);
    expect(listStickies(session.doc).map((s) => [s.text, s.x])).toEqual([["Order paid", 2e9]]);
  });
});

describe("0000075 REQ-001 fractional position save (ADR-0091)", () => {
  it("AC-1: a sticky at x 123.5 passes the form checks and saves a text edit", () => {
    const { session } = renderWith({ text: "Order placed", x: 123.5, y: 40.25 });
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    const form = editForm() as HTMLFormElement;
    // The browser blocks a submit on a step mismatch, so the fields must accept any fraction.
    expect(field("X").validity.stepMismatch).toBe(false);
    expect(field("Y").validity.stepMismatch).toBe(false);
    fireEvent.change(field("X"), { target: { value: "120.80000000000001" } });
    expect(field("X").validity.stepMismatch).toBe(false);
    expect(form.checkValidity()).toBe(true);
    fireEvent.change(field("Text"), { target: { value: "Order paid" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));
    expect(listStickies(session.doc).map((s) => [s.text, s.x, s.y])).toEqual([["Order paid", 120.80000000000001, 40.25]]);
  });
});
