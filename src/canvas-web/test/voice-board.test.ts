import type { VoiceSpot } from "@event-storming/board-model";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RemotePeer } from "../src/livePeers";
import { SILENT_SOURCE } from "../src/speaking";
import type { VoiceState } from "../src/voice";
import { createVoiceBoard } from "../src/voiceBoard";
import type { VoiceIconLayer } from "../src/voiceIconLayer";
import { OWN_COLOUR_KEY, VOICE_ICON_SPACING, VOICE_PALETTE, type VoiceIcon } from "../src/voiceIcons";

function peer(clientId: number, id: string, name: string, voice: VoiceSpot | null, fullName?: string): RemotePeer {
  return {
    clientId,
    user: fullName ? { id, name, fullName } : { id, name },
    colour: "#000000",
    cursor: null,
    cursorAt: 0,
    editing: null,
    voice,
    seenAt: 0,
  };
}

function setup(
  options: {
    peers?: RemotePeer[];
    joined?: boolean;
    facing?: { face(degrees: number | null): void; facingOf(userId: string): number | undefined; subscribe?(listener: () => void): () => void };
  } = {},
) {
  const peers = new Map((options.peers ?? []).map((entry) => [entry.clientId, entry]));
  const peerListeners = new Set<() => void>();
  const sent: Array<VoiceSpot | null> = [];
  let phase: VoiceState = options.joined ? { phase: "joined", muted: false, talking: [], heard: false } : { phase: "idle" };
  const voiceListeners = new Set<() => void>();
  const said: string[] = [];
  const centred: Array<{ x: number; y: number }> = [];
  let icons: readonly VoiceIcon[] = [];
  const layer = {
    setIcons: (next: readonly VoiceIcon[]) => {
      icons = next;
    },
    setSpeaking: () => {},
    setView: () => {},
    tick: () => false,
    hits: () => false,
    focusOwn: vi.fn(),
    destroy: () => {},
  } satisfies VoiceIconLayer;
  const board = createVoiceBoard({
    session: {
      peers: () => peers,
      onPeers: (listener) => {
        peerListeners.add(listener);
        return () => peerListeners.delete(listener);
      },
      setVoice: (spot) => sent.push(spot),
      self: { id: "me", name: "martin", role: "editor", fullName: "Martin" },
    },
    nearby: {
      state: () => phase,
      subscribe: (listener) => {
        voiceListeners.add(listener);
        return () => voiceListeners.delete(listener);
      },
    },
    speaking: SILENT_SOURCE,
    announce: (message) => said.push(message),
    visibleArea: () => ({ x: 0, y: 0, width: 1000, height: 600 }),
    centreOn: (point) => centred.push(point),
    announcerTimers: { settleMs: 0, gapMs: 0 },
    ...(options.facing ? { facing: options.facing, facingEnabled: true } : {}),
  });
  board.attach(layer);
  return {
    board,
    sent,
    said,
    centred,
    layer,
    icons: () => icons,
    setPhase(next: VoiceState["phase"]) {
      phase = next === "joined" ? { phase: "joined", muted: false, talking: [], heard: false } : ({ phase: next } as VoiceState);
      voiceListeners.forEach((listener) => listener());
    },
    setPeers(next: RemotePeer[]) {
      peers.clear();
      for (const entry of next) peers.set(entry.clientId, entry);
      peerListeners.forEach((listener) => listener());
    },
  };
}

/** 0000219: this page's voice icon and the others' (ADR-0218). */
describe("0000219 voice icons: the voice board", () => {
  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("puts the icon in the view on a join, beside the others, and sends it as the voice spot", () => {
    const { board, sent, icons, setPhase } = setup({ peers: [peer(2, "ana", "ana.k", { x: 500, y: 300, heading: 0 }, "Ana")] });
    expect(board.position()).toBeNull();
    setPhase("joined");
    const spot = sent.at(-1)!;
    expect(spot).not.toBeNull();
    expect(Math.hypot(spot.x - 500, spot.y - 300)).toBeGreaterThanOrEqual(VOICE_ICON_SPACING - 1);
    expect(spot.heading).toBe(0);
    expect(board.position()).toEqual({ x: spot.x, y: spot.y });
    expect(icons().map((icon) => [icon.label, icon.own])).toEqual([
      ["martin", true],
      ["ana.k", false],
    ]);
  });

  it("removes the icon when the person leaves nearby voice, as for a group or direct call", () => {
    const { board, sent, icons, setPhase } = setup({ joined: true });
    expect(board.position()).not.toBeNull();
    setPhase("idle");
    expect(sent.at(-1)).toBeNull();
    expect(board.position()).toBeNull();
    expect(icons()).toEqual([]);
  });

  it("shows the others in nearby voice by first name, or by username, and nobody outside it", () => {
    const { icons, setPeers } = setup();
    setPeers([peer(2, "ana", "ana.k", { x: 0, y: 0, heading: 90 }, "Ana"), peer(3, "ben", "ben", { x: 80, y: 0, heading: 0 }), peer(4, "cy", "cy", null)]);
    expect(icons().map((icon) => icon.label)).toEqual(["ana.k", "ben"]);
    // With no facing from the service, each icon takes the person's presence heading (ADR-0219).
    expect(icons().map((icon) => icon.heading)).toEqual([90, 0]);
    expect(icons()[0]!.colour.id).not.toBe(icons()[1]!.colour.id);
  });

  it("moves the icon by drag or key, sends each spot, and announces who is near", async () => {
    vi.useFakeTimers();
    const { board, sent, said } = setup({ joined: true, peers: [peer(2, "ana", "ana.k", { x: 900, y: 900, heading: 0 }, "Ana")] });
    board.onOwnMove({ x: 860.4, y: 900.2, heading: 0 }, false);
    expect(sent.at(-1)).toEqual({ x: 860, y: 900, heading: 0 });
    expect(said).toEqual([]);
    board.onOwnMove({ x: 850, y: 900, heading: 0 }, true);
    await vi.advanceTimersByTimeAsync(10);
    expect(said).toEqual(["Your voice position moved. Near ana.k."]);
  });

  it("brings the icon into the view with Move voice, and the marker centres the view on it", async () => {
    vi.useFakeTimers();
    const { board, sent, said, centred, layer } = setup({ joined: true });
    board.onOwnMove({ x: 5000, y: 5000, heading: 0 }, true);
    board.showOwn();
    expect(centred).toEqual([{ x: 5000, y: 5000 }]);
    expect(layer.focusOwn).toHaveBeenCalled();
    board.moveHere();
    expect(sent.at(-1)).toEqual({ x: 500, y: 300, heading: 0 });
    await vi.advanceTimersByTimeAsync(10);
    expect(said.at(-1)).toBe("Your voice position moved to your view. Nobody is near.");
  });

  it("keeps the chosen own colour on this screen and in this browser", () => {
    const { board, icons } = setup({ joined: true });
    const violet = VOICE_PALETTE.find((colour) => colour.id === "violet")!;
    board.chooseColour(violet);
    expect(icons()[0]!.colour).toBe(violet);
    expect(board.state().chosen).toBe(violet);
    expect(window.localStorage.getItem(OWN_COLOUR_KEY)).toBe("violet");
  });

  it("once facing is on, turns the ears through the SDK and prefers the service's facing for others", () => {
    const faced: Array<number | null> = [];
    const facing = { face: (degrees: number | null) => faced.push(degrees), facingOf: (userId: string) => (userId === "ana" ? 180 : undefined) };
    const { board, icons, setPhase } = setup({
      joined: true,
      facing,
      peers: [peer(2, "ana", "ana", { x: 0, y: 0, heading: 90 }), peer(3, "ben", "ben", { x: 70, y: 0, heading: 45 })],
    });
    board.onOwnMove({ x: 10, y: 10, heading: 30 }, true);
    expect(faced.at(-1)).toBe(30);
    expect(icons().find((icon) => icon.own)?.heading).toBe(30);
    expect(icons().find((icon) => icon.userId === "ana")?.heading).toBe(180);
    expect(icons().find((icon) => icon.userId === "ben")?.heading).toBe(45);
    setPhase("idle");
    expect(faced.at(-1)).toBeNull();
  });

  it("shows no second icon for this person's other tab or a stale state after a reload", () => {
    const { icons } = setup({ joined: true, peers: [peer(2, "me", "martin", { x: 300, y: 300, heading: 0 }), peer(3, "ana", "ana", { x: 0, y: 0, heading: 0 })] });
    expect(icons().map((icon) => icon.userId).sort()).toEqual(["ana", "me"]);
    expect(icons().filter((icon) => icon.userId === "me")).toHaveLength(1);
  });

  it("0000220: turns others' icons when the service's people list brings a new facing", () => {
    let facingOfAna = 0;
    let changed: () => void = () => {};
    const facing = { face: () => {}, facingOf: (userId: string) => (userId === "ana" ? facingOfAna : undefined), subscribe: (listener: () => void) => ((changed = listener), () => {}) };
    const { icons } = setup({ joined: true, facing, peers: [peer(2, "ana", "ana", { x: 0, y: 0, heading: 0 })] });
    expect(icons().find((icon) => icon.userId === "ana")?.heading).toBe(0);
    facingOfAna = 270;
    changed();
    expect(icons().find((icon) => icon.userId === "ana")?.heading).toBe(270);
  });
});
