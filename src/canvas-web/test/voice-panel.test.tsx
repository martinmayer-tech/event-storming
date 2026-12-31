// 0000207 row 2: the voice panel on the proximity service (ADR-0213).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { VoicePanel } from "../src/VoicePanel";
import { createProximitySpace, ProximityApiError, type ProximityApi } from "../src/proximity";
import { createVoiceManager } from "../src/voice";
import { chatError, fakeJoinSpace } from "./fakeProximity";

afterEach(cleanup);

const TICKET = { url: "https://chat.example.test", space: "canvas:abc", ticket: "t", expiresAt: "2026-12-30T12:00:00Z" };

function setup(api: ProximityApi = { ticket: async () => TICKET }) {
  const fake = fakeJoinSpace();
  const space = createProximitySpace({ api, accessToken: () => "token", position: () => ({ x: 0, y: 0 }), joinSpace: fake.joinSpace });
  render(<VoicePanel manager={createVoiceManager(space)} />);
  fireEvent.click(screen.getByRole("button", { name: "Voice" }));
  return { fake, space, region: screen.getByRole("region", { name: "Voice" }) };
}

describe("0000207 voice panel (ADR-0213)", () => {
  it("shows the note and Join voice, and joins nothing yet", () => {
    const { fake, region } = setup();
    expect(
      within(region).getByText(
        "Voice carries your audio to the people in voice near your view on this board. Nobody records it.",
      ),
    ).toBeTruthy();
    expect(within(region).getByRole("button", { name: "Join voice" })).toBeTruthy();
    expect(within(region).queryByRole("button", { name: "Mute" })).toBeNull();
    expect(fake.chats).toEqual([]);
  });

  it("joins, lists a person it hears, mutes, and leaves", async () => {
    const { fake } = setup();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Join voice" }));
    });
    const talking = screen.getByRole("list", { name: "Talking with" });
    expect(screen.getByText("Nobody nearby in voice")).toBeTruthy();
    const chat = fake.chats[0]!;
    act(() => {
      chat.setPeople([{ peerId: "peer-b", userId: "bob-sub", name: "bob", position: { x: 1, y: 1 }, voice: "live" }]);
      chat.setHearing(["peer-b"]);
    });
    expect(within(talking).getByText("bob")).toBeTruthy();
    expect(screen.queryByText("Nobody nearby in voice")).toBeNull();
    // The SDK plays the audio itself, so the page holds no audio element.
    expect(document.querySelector("audio")).toBeNull();

    const mute = screen.getByRole("button", { name: "Mute" });
    expect(mute.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(mute);
    expect(mute.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Leave voice" }));
    expect(chat.voice.status).toBe("off");
    expect(screen.getByRole("button", { name: "Join voice" })).toBeTruthy();
  });

  it("reads Microphone blocked and Voice is full", async () => {
    const { fake, space } = setup();
    await act(async () => {
      await space.connect();
    });
    fake.chats[0]!.voiceError = chatError("microphone-blocked");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Join voice" }));
    });
    expect(screen.getByRole("alert").textContent).toBe("Microphone blocked");
    fake.chats[0]!.voiceError = chatError("voice-full");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Join voice" }));
    });
    expect(screen.getByRole("alert").textContent).toBe("Voice is full. Chat still works.");
  });

  it("0000209: says plainly when the board's voice and chat are full, or the person has too many tabs", async () => {
    for (const [code, text] of [
      ["space-full", "This board's voice and chat are full. Try again later."],
      ["too-many-connections", "You have too many tabs open. Close one, then try again."],
      // 0000220: a service of another major version of the contract (ADR-0219).
      ["contract-mismatch", "Voice and chat need an update before they work again. Tell the person who runs this board's server. Everything else on the board still works."],
    ] as const) {
      const { fake, space } = setup();
      fake.failNext(chatError(code));
      await act(async () => {
        await space.connect();
      });
      expect(screen.getByRole("status").textContent).toBe(text);
      expect((screen.getByRole("button", { name: "Join voice" }) as HTMLButtonElement).disabled).toBe(true);
      space.close();
      cleanup();
    }
  });

  it("says that voice is unavailable without the service, and turns Join voice off", async () => {
    const { space } = setup({ ticket: async () => Promise.reject(new ProximityApiError(503)) });
    await act(async () => {
      await space.connect();
    });
    expect(screen.getByRole("status").textContent).toBe("Voice is unavailable right now. Everything else on the board still works.");
    expect((screen.getByRole("button", { name: "Join voice" }) as HTMLButtonElement).disabled).toBe(true);
    space.close();
  });
});
