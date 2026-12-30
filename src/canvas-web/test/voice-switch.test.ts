// 0000214: one voice at a time, nearby or one conversation in its own side space (ADR-0216).
import { describe, expect, it } from "vitest";
import { createProximitySpace, ProximityApiError, type ProximityApi } from "../src/proximity";
import { createVoiceManager } from "../src/voice";
import { createVoiceSwitch } from "../src/voiceSwitch";
import { chatError, fakeJoinSpace } from "./fakeProximity";

const ID = "6f9b8c3e-1d2a-4b5c-8d9e-0a1b2c3d4e5f";
const board = { url: "https://chat.example.test", space: "canvas:abc", ticket: "b", expiresAt: "2026-12-30T12:00:00Z" };
const group = { url: "https://chat.example.test", space: `conversation:${ID}`, ticket: "g", expiresAt: "2026-12-30T12:00:00Z" };
const target = { kind: "conversation" as const, id: ID, name: "Facilitators" };

function harness(groupApi: ProximityApi = { ticket: async () => group }) {
  const fake = fakeJoinSpace();
  const space = createProximitySpace({ api: { ticket: async () => board }, accessToken: () => "t", viewCentre: () => ({ x: 400, y: 300 }), joinSpace: fake.joinSpace });
  const nearby = createVoiceManager(space);
  const asked: string[] = [];
  const voiceSwitch = createVoiceSwitch({
    nearby,
    accessToken: () => "t",
    ticketsFor: (id) => {
      asked.push(id);
      return groupApi;
    },
    joinSpace: fake.joinSpace,
  });
  const chatOf = (name: string) => fake.chats.find((chat) => chat.options.space === name);
  return { fake, space, nearby, voiceSwitch, asked, chatOf };
}

describe("0000214 voice switch (ADR-0216)", () => {
  it("leaves nearby voice before it joins the group, at one point, and back again", async () => {
    const h = harness();
    await h.voiceSwitch.switchTo({ kind: "nearby" });
    expect(h.voiceSwitch.state().active).toEqual({ kind: "nearby" });
    const boardChat = h.chatOf("canvas:abc")!;
    expect(boardChat.voice.status).toBe("on");

    await h.voiceSwitch.switchTo(target);
    const groupChat = h.chatOf(`conversation:${ID}`)!;
    // The board voice ended first, and the board space stays open for nearby chat.
    expect(boardChat.voice.status).toBe("off");
    expect(boardChat.left).toBe(false);
    expect(groupChat.options.position).toEqual({ x: 0, y: 0 });
    expect(groupChat.voice.status).toBe("on");
    expect(h.voiceSwitch.state()).toMatchObject({ active: target, switching: null, notice: null });
    expect(h.voiceSwitch.manager().state().phase).toBe("joined");

    await h.voiceSwitch.switchTo({ kind: "nearby" });
    // Leaving the group voice leaves its side space, which frees a connection.
    expect(groupChat.left).toBe(true);
    expect(boardChat.voice.status).toBe("on");
    expect(h.voiceSwitch.state().active).toEqual({ kind: "nearby" });
  });

  it("a failed group join leaves the person in no voice and says so, never back in nearby voice", async () => {
    const h = harness({ ticket: async () => Promise.reject(new ProximityApiError(503)) });
    await h.voiceSwitch.switchTo({ kind: "nearby" });
    await h.voiceSwitch.switchTo(target);
    expect(h.chatOf("canvas:abc")!.voice.status).toBe("off");
    expect(h.voiceSwitch.state()).toEqual({ active: null, switching: null, notice: { target, reason: "unavailable" } });
    expect(h.voiceSwitch.manager()).toBe(h.nearby);
  });

  it("a blocked microphone in the group says so", async () => {
    const h = harness();
    h.fake.failNext(chatError("unreachable"));
    await h.voiceSwitch.switchTo(target);
    expect(h.voiceSwitch.state().active).toBeNull();
    expect(h.voiceSwitch.state().notice?.target).toEqual(target);
  });

  it("a removal from the group ends its voice and tells the person", async () => {
    const h = harness();
    await h.voiceSwitch.switchTo(target);
    const groupChat = h.chatOf(`conversation:${ID}`)!;
    groupChat.emit("error", chatError("removed") as never);
    expect(h.voiceSwitch.state()).toMatchObject({ active: null, notice: { target, reason: "removed" } });
    expect(h.chatOf("canvas:abc")?.voice.status ?? "off").toBe("off");
  });

  it("joining nearby voice from its own button ends group voice", async () => {
    const h = harness();
    await h.voiceSwitch.switchTo(target);
    await h.nearby.join();
    expect(h.chatOf(`conversation:${ID}`)!.left).toBe(true);
    expect(h.voiceSwitch.state().active).toEqual({ kind: "nearby" });
  });

  it("leave ends group voice and closes its space", async () => {
    const h = harness();
    await h.voiceSwitch.switchTo(target);
    h.voiceSwitch.leave();
    expect(h.chatOf(`conversation:${ID}`)!.left).toBe(true);
    expect(h.voiceSwitch.state()).toEqual({ active: null, switching: null, notice: null });
  });
});
