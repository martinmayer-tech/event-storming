// 0000171: each kind button on the rail explains its kind in a tooltip (ADR-0188).
import { STICKY_KINDS } from "@event-storming/board-model";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KIND_GUIDES } from "../src/kindGuide";
import { STICKY_STYLES } from "../src/stickyStyles";
import { ToolRail } from "../src/ToolRail";
import { hideTooltip } from "../src/tooltip";

function tooltip(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".es-tooltip");
}

afterEach(() => {
  hideTooltip();
  cleanup();
});

describe("0000171 REQ-004 rail tooltips", () => {
  it("AC-2: every kind has a guide of two or three short lines that names it and its colour", () => {
    const colours: Record<string, RegExp> = {
      "domain-event": /orange/i,
      command: /blue/i,
      actor: /yellow/i,
      policy: /lilac/i,
      "read-model": /green/i,
      "external-system": /pink/i,
      aggregate: /teal/i,
      hotspot: /purple/i,
      opportunity: /green/i,
      "value-created": /green/i,
      "value-destroyed": /red/i,
    };
    for (const kind of STICKY_KINDS) {
      const lines = KIND_GUIDES[kind].split("\n");
      expect(lines.length, kind).toBeGreaterThanOrEqual(2);
      expect(lines.length, kind).toBeLessThanOrEqual(3);
      expect(lines[0]?.startsWith(`${STICKY_STYLES[kind].name}:`), kind).toBe(true);
      for (const line of lines) expect(line.length, `${kind}: ${line}`).toBeLessThanOrEqual(64);
      expect(KIND_GUIDES[kind], kind).toMatch(colours[kind]!);
    }
  });

  it("AC-2: the guides say how to name an event and a command", () => {
    expect(KIND_GUIDES["domain-event"]).toMatch(/past tense/i);
    expect(KIND_GUIDES["domain-event"]).toMatch(/"Order placed"/);
    expect(KIND_GUIDES.command).toMatch(/imperative/i);
    expect(KIND_GUIDES.command).toMatch(/"Place order"/);
  });

  it("AC-1 and AC-4: each rail button carries its guide as tooltip and description, with no title", () => {
    render(<ToolRail kinds={STICKY_KINDS} onAdd={() => {}} />);
    const rail = screen.getByRole("navigation", { name: "Sticky tools" });
    for (const kind of STICKY_KINDS) {
      const button = within(rail).getByRole("button", { name: `Add ${STICKY_STYLES[kind].name}` });
      expect(button.dataset.tooltip).toBe(KIND_GUIDES[kind]);
      expect(button.hasAttribute("title")).toBe(false);
      const described = document.getElementById(button.getAttribute("aria-describedby") ?? "");
      expect(described?.textContent).toBe(KIND_GUIDES[kind]);
      expect(button.contains(described)).toBe(false);
    }
  });

  it("AC-1 and AC-5: keyboard focus shows the guide at once, to the right of the rail", () => {
    render(<ToolRail kinds={STICKY_KINDS} onAdd={() => {}} />);
    const button = screen.getByRole("button", { name: "Add Domain event" });
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ x: 12, y: 200, width: 76, height: 60 }));
    act(() => button.focus());
    const tip = tooltip();
    expect(tip?.hidden).toBe(false);
    expect(tip?.textContent).toBe(KIND_GUIDES["domain-event"]);
    expect(tip?.classList.contains("es-tooltip-wide")).toBe(true);
    expect(Number.parseInt(tip?.style.left ?? "", 10)).toBeGreaterThanOrEqual(88);
  });
});
