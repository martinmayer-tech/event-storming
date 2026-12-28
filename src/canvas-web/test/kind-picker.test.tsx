// 0000171: the kind picker shows each kind's icon to the left of its name (ADR-0188).
import type { StickyKind } from "@event-storming/board-model";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KindPicker } from "../src/KindPicker";
import { listOf, pickerNames, pickerValue } from "./kindPicker";

const KINDS: readonly StickyKind[] = ["domain-event", "actor", "external-system", "hotspot", "opportunity"];

function Harness({ onChange, onEscape }: { onChange?: (kind: StickyKind) => void; onEscape?: () => void }) {
  const [kind, setKind] = useState<StickyKind>("domain-event");
  return (
    <form
      aria-label="Harness"
      onKeyDown={(event) => {
        if (event.key === "Escape") onEscape?.();
      }}
    >
      <label htmlFor="kind">Sticky kind</label>
      <KindPicker
        id="kind"
        label="Sticky kind"
        value={kind}
        kinds={KINDS}
        onChange={(next) => {
          setKind(next);
          onChange?.(next);
        }}
      />
    </form>
  );
}

function picker(): HTMLButtonElement {
  return screen.getByRole("combobox", { name: "Sticky kind" });
}

function key(name: string): void {
  fireEvent.keyDown(picker(), { key: name });
}

function active(): string | null {
  const id = picker().getAttribute("aria-activedescendant");
  return id ? (document.getElementById(id)?.dataset.kind ?? null) : null;
}

afterEach(() => cleanup());

describe("0000171 REQ-003 kind picker", () => {
  it("AC-1: the button and every option show the kind's swatch to the left of its name", () => {
    render(<Harness />);
    const button = picker();
    const [swatch, name] = Array.from(button.children);
    expect(swatch?.querySelector("svg polygon")?.getAttribute("fill")).toBe("#ff9f1c");
    expect(name?.textContent).toBe("Domain event");
    fireEvent.click(button);
    const options = within(listOf(button)).getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Domain event",
      "Actor",
      "External system",
      "Hotspot",
      "Opportunity",
    ]);
    for (const option of options) {
      expect(option.firstElementChild?.querySelector("svg polygon")).not.toBeNull();
    }
  });

  it("AC-2 and AC-5: arrows, Home, End, and Enter choose a kind, and the button keeps focus", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const button = picker();
    button.focus();
    expect(button.getAttribute("aria-haspopup")).toBe("listbox");
    expect(button.getAttribute("aria-expanded")).toBe("false");

    key("ArrowDown");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(listOf(button).getAttribute("role")).toBe("listbox");
    expect(listOf(button).getAttribute("aria-label")).toBe("Sticky kind");
    expect(active()).toBe("domain-event");
    key("ArrowDown");
    key("ArrowDown");
    expect(active()).toBe("external-system");
    key("ArrowUp");
    expect(active()).toBe("actor");
    key("End");
    expect(active()).toBe("opportunity");
    key("ArrowDown");
    expect(active()).toBe("opportunity");
    key("Home");
    expect(active()).toBe("domain-event");
    key("ArrowDown");
    key("Enter");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(onChange).toHaveBeenCalledWith("actor");
    expect(pickerValue(button)).toBe("actor");
    expect(button.textContent).toBe("Actor");
    expect(document.activeElement).toBe(button);
  });

  it("AC-2: type-ahead moves to the first kind whose name starts with the typed letters", () => {
    vi.useFakeTimers();
    try {
      render(<Harness />);
      picker().focus();
      key("h");
      expect(picker().getAttribute("aria-expanded")).toBe("true");
      expect(active()).toBe("hotspot");
      vi.advanceTimersByTime(1000);
      key("e");
      key("x");
      expect(active()).toBe("external-system");
      // Space within the type-ahead time joins the search, as in a select. Later it chooses.
      vi.advanceTimersByTime(1000);
      key(" ");
      expect(pickerValue(picker())).toBe("external-system");
    } finally {
      vi.useRealTimers();
    }
  });

  it("AC-3: Escape closes the list with no change, and the key goes no further", () => {
    const onChange = vi.fn();
    const onEscape = vi.fn();
    render(<Harness onChange={onChange} onEscape={onEscape} />);
    picker().focus();
    key("ArrowDown");
    key("ArrowDown");
    key("Escape");
    expect(picker().getAttribute("aria-expanded")).toBe("false");
    expect(picker().getAttribute("aria-controls")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(onEscape).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(picker());
    // A closed picker lets Escape through, so the form or panel around it still closes.
    key("Escape");
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it("AC-2: a press opens the list, a press on an option chooses it, and leaving closes it", () => {
    render(<Harness />);
    fireEvent.click(picker());
    const hotspot = within(listOf(picker())).getByRole("option", { name: "Hotspot" });
    expect(hotspot.getAttribute("aria-selected")).toBe("false");
    fireEvent.click(hotspot);
    expect(pickerValue(picker())).toBe("hotspot");
    expect(pickerNames(picker())).toHaveLength(5);
    fireEvent.click(picker());
    expect(within(listOf(picker())).getByRole("option", { name: "Hotspot" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.blur(picker());
    expect(picker().getAttribute("aria-expanded")).toBe("false");
  });
});
