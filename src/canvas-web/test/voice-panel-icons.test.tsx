// 0000219: Move voice and the own icon colour in the Voice panel (ADR-0218).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoicePanel } from "../src/VoicePanel";
import { createProximitySpace } from "../src/proximity";
import { createVoiceManager } from "../src/voice";
import type { VoiceBoardState } from "../src/voiceBoard";
import { VOICE_PALETTE } from "../src/voiceIcons";
import { fakeJoinSpace } from "./fakeProximity";

afterEach(cleanup);

const TICKET = { url: "https://chat.example.test", space: "canvas:abc", ticket: "t", expiresAt: "2026-12-30T12:00:00Z" };

function fakeBoard() {
  const listeners = new Set<() => void>();
  let state: VoiceBoardState = { inVoice: false, colour: null, chosen: null };
  return {
    moveHere: vi.fn(),
    chooseColour: vi.fn((colour) => {
      state = { ...state, colour, chosen: colour };
      listeners.forEach((listener) => listener());
    }),
    state: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    enter() {
      state = { inVoice: true, colour: VOICE_PALETTE[0]!, chosen: null };
      listeners.forEach((listener) => listener());
    },
  };
}

describe("0000219 voice panel with voice icons", () => {
  it("says the icon is the voice position, and offers Move voice and the colours in voice", async () => {
    const fake = fakeJoinSpace();
    const space = createProximitySpace({ api: { ticket: async () => TICKET }, accessToken: () => "token", position: () => ({ x: 0, y: 0 }), joinSpace: fake.joinSpace });
    const board = fakeBoard();
    render(<VoicePanel manager={createVoiceManager(space)} board={board} />);
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    const region = screen.getByRole("region", { name: "Voice" });
    expect(
      within(region).getByText(
        "Voice carries your audio to the people in voice near your icon on this board. Drag your icon next to the people you want to talk to. Nobody records it.",
      ),
    ).toBeTruthy();
    expect(within(region).queryByRole("button", { name: "Move voice" })).toBeNull();
    await act(async () => {
      fireEvent.click(within(region).getByRole("button", { name: "Join voice" }));
    });
    act(() => board.enter());
    fireEvent.click(within(region).getByRole("button", { name: "Move voice" }));
    expect(board.moveHere).toHaveBeenCalledOnce();
    const colours = within(region).getByRole("group", { name: "Your icon colour on this screen" });
    expect(within(colours).getAllByRole("radio")).toHaveLength(VOICE_PALETTE.length);
    expect((within(colours).getByRole("radio", { name: "Green" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(within(colours).getByRole("radio", { name: "Teal" }));
    expect(board.chooseColour).toHaveBeenCalledWith(VOICE_PALETTE.find((colour) => colour.id === "teal"));
    expect((within(colours).getByRole("radio", { name: "Teal" }) as HTMLInputElement).checked).toBe(true);
    expect(within(region).getByText("Others may see your icon in another colour. Your name is what they know you by.")).toBeTruthy();
  });
});
