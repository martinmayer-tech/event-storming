// 0000221: the microphone indicator beside Share (ADR-0222).
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MicIndicator } from "../src/MicIndicator";
import { createProximitySpace } from "../src/proximity";
import { SILENT_SOURCE } from "../src/speaking";
import { createVoiceManager } from "../src/voice";
import { chatError, fakeJoinSpace } from "./fakeProximity";

afterEach(cleanup);

const TICKET = { url: "https://chat.example.test", space: "canvas:abc", ticket: "t", expiresAt: "2026-12-30T12:00:00Z" };

function setup() {
  const fake = fakeJoinSpace();
  const space = createProximitySpace({ api: { ticket: async () => TICKET }, accessToken: () => "token", position: () => ({ x: 0, y: 0 }), joinSpace: fake.joinSpace });
  const voice = createVoiceManager(space);
  const announce = vi.fn();
  render(<MicIndicator voice={voice} speaking={SILENT_SOURCE} selfId="me" colour={{ fill: "#7fd6b8", line: "#0f6e56" }} announce={announce} />);
  return { fake, voice, announce };
}

describe("0000221 microphone indicator", () => {
  it("hides outside voice, shows live in voice, toggles mute on a select, and hides again on leave", async () => {
    const { voice, announce } = setup();
    expect(screen.queryByTestId("mic-indicator")).toBeNull();
    await act(async () => {
      await voice.join();
    });
    const button = screen.getByRole("button", { name: "Microphone on, broadcasting to people near you. Mute" });
    expect(button.getAttribute("data-state")).toBe("live");
    expect(button.querySelector(".mic-dot")).not.toBeNull();
    act(() => {
      fireEvent.click(button);
    });
    expect(screen.getByRole("button", { name: "Microphone muted. Unmute" }).getAttribute("data-state")).toBe("muted");
    expect(announce).toHaveBeenLastCalledWith("Microphone muted.");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Microphone muted. Unmute" }));
    });
    expect(screen.getByTestId("mic-indicator").getAttribute("data-state")).toBe("live");
    act(() => voice.leave());
    expect(screen.queryByTestId("mic-indicator")).toBeNull();
  });

  it("warns when the microphone stops, and a select joins voice again", async () => {
    const { fake, voice, announce } = setup();
    await act(async () => {
      await voice.join();
    });
    // The SDK ends voice, then names the reason.
    const chat = fake.chats[0]!;
    act(() => {
      chat.setVoice({ ...chat.voice, status: "off" });
      chat.emit("error", chatError("microphone-lost") as never);
    });
    const lost = screen.getByRole("button", { name: "Microphone stopped. Select to retry." });
    expect(lost.getAttribute("data-state")).toBe("lost");
    expect(announce).toHaveBeenLastCalledWith("Microphone stopped. Select the microphone button to retry.");
    await act(async () => {
      fireEvent.click(lost);
    });
    expect(screen.getByTestId("mic-indicator").getAttribute("data-state")).toBe("live");
  });
});
