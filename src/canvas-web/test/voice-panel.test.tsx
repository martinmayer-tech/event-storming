// 0000025 REQ-004: the voice panel (ADR-0036).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoicePanel } from "../src/VoicePanel";
import { createVoiceManager, type VoicePeerConnection, type VoicePush } from "../src/voice";

afterEach(cleanup);

function fakeTrack() {
  return { kind: "audio", enabled: true, stopped: false, stop() { this.stopped = true; } };
}

class FakePeer implements VoicePeerConnection {
  connectionState: RTCPeerConnectionState = "new";
  onicecandidate: VoicePeerConnection["onicecandidate"] = null;
  ontrack: VoicePeerConnection["ontrack"] = null;
  onconnectionstatechange: VoicePeerConnection["onconnectionstatechange"] = null;
  addTrack(): void {}
  async createOffer() {
    return { type: "offer" as const, sdp: "o" };
  }
  async createAnswer() {
    return { type: "answer" as const, sdp: "a" };
  }
  async setLocalDescription() {}
  async setRemoteDescription() {}
  async addIceCandidate() {}
  async getStats() {
    return new Map() as unknown as RTCStatsReport;
  }
  close(): void {}
}

function setup(media: () => Promise<MediaStream>) {
  const listeners = new Set<(push: VoicePush) => void>();
  const peers: FakePeer[] = [];
  const getUserMedia = vi.fn(media);
  const manager = createVoiceManager({
    transport: {
      onVoice: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      sendVoice: () => undefined,
    },
    iceServers: async () => [],
    getUserMedia,
    createPeer: () => {
      const peer = new FakePeer();
      peers.push(peer);
      return peer;
    },
    viewCentre: () => ({ x: 0, y: 0 }),
  });
  render(<VoicePanel manager={manager} />);
  return {
    getUserMedia,
    peers,
    push: (push: VoicePush) =>
      act(() => {
        for (const listener of listeners) listener(push);
      }),
  };
}

describe("voice panel (REQ-004)", () => {
  it("AC-1: shows the note and Join voice and opens no microphone", () => {
    const { getUserMedia } = setup(async () => ({ getTracks: () => [] }) as unknown as MediaStream);
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    const region = screen.getByRole("region", { name: "Voice" });
    expect(
      within(region).getByText("Voice links your browser directly to people in voice near your view. Nobody records it."),
    ).toBeTruthy();
    expect(within(region).getByRole("button", { name: "Join voice" })).toBeTruthy();
    expect(within(region).queryByRole("button", { name: "Mute" })).toBeNull();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("AC-3: joins, lists a connected peer, mutes, and leaves", async () => {
    const track = fakeTrack();
    const h = setup(async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }) as unknown as MediaStream);
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Join voice" }));
    });
    const talking = screen.getByRole("list", { name: "Talking with" });
    expect(screen.getByText("Nobody nearby in voice")).toBeTruthy();

    h.push({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 10, y: 0 }] });
    await act(async () => undefined);
    act(() => {
      const peer = h.peers[0]!;
      peer.ontrack?.({ streams: [{ id: "remote" } as MediaStream] } as unknown as RTCTrackEvent);
      peer.connectionState = "connected";
      peer.onconnectionstatechange?.();
    });
    expect(within(talking).getByText("bob")).toBeTruthy();
    expect(screen.queryByText("Nobody nearby in voice")).toBeNull();
    const audio = document.querySelector("audio");
    expect(audio).not.toBeNull();
    expect(audio?.hasAttribute("controls")).toBe(false);

    const mute = screen.getByRole("button", { name: "Mute" });
    expect(mute.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(mute);
    expect(mute.getAttribute("aria-pressed")).toBe("true");
    expect(track.enabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Leave voice" }));
    expect(track.stopped).toBe(true);
    expect(screen.getByRole("button", { name: "Join voice" })).toBeTruthy();
  });

  it("AC-3: reads Microphone blocked and Voice is full", async () => {
    setup(async () => Promise.reject(new DOMException("denied", "NotAllowedError")));
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Join voice" }));
    });
    expect(screen.getByRole("alert").textContent).toBe("Microphone blocked");
    cleanup();

    const track = fakeTrack();
    const h = setup(async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }) as unknown as MediaStream);
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Join voice" }));
    });
    h.push({ type: "voice-error", error: "voice-full" });
    expect(screen.getByRole("alert").textContent).toBe("Voice is full");
    expect(track.stopped).toBe(true);
    expect(screen.getByRole("button", { name: "Join voice" })).toBeTruthy();
  });
});
