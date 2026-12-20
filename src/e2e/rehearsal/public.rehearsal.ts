// 0000147 REQ-001: two browsers use the production stack and talk through its relay (ADR-0164).
import { randomBytes } from "node:crypto";
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { signIn, type TestUser } from "../auth/signIn";
import { joinVoice, share, talkingWith } from "../voice/panel";
import { CANVAS_ORIGIN, SYNC_ORIGIN, startStack, type Stack } from "./stack";

interface VoiceStats {
  localType?: string;
  remoteType?: string;
  relayProtocol?: string;
  packetsReceived: number;
  audioEnergy: number;
}

let stack: Stack;
const browsers: Browser[] = [];

test.beforeAll(() => {
  stack = startStack();
});

test.afterAll(async () => {
  for (const browser of browsers) await browser.close();
  stack?.stop();
});

/** Opens a browser of its own whose network allows no direct route, only the TURN relay. */
async function openBrowser(user: TestUser, canvasId: string): Promise<Page> {
  const browser = await chromium.launch({ args: stack.browserArgs });
  browsers.push(browser);
  const context = await browser.newContext({ permissions: ["microphone"] });
  await context.addInitScript(() => {
    const Native = window.RTCPeerConnection;
    const peers: RTCPeerConnection[] = [];
    Object.assign(window, { rehearsalPeers: peers });
    window.RTCPeerConnection = class extends Native {
      constructor(config?: RTCConfiguration) {
        super({ ...config, iceTransportPolicy: "relay" });
        peers.push(this);
      }
    };
  });
  const page = await context.newPage();
  await signIn(page, user, `${CANVAS_ORIGIN}/c/${canvasId}`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
  return page;
}

/** Reads the route and the received audio of the one open voice link. */
function voiceStats(page: Page): Promise<VoiceStats> {
  return page.evaluate(async () => {
    const peers = (window as unknown as { rehearsalPeers: RTCPeerConnection[] }).rehearsalPeers;
    const result: VoiceStats = { packetsReceived: 0, audioEnergy: 0 };
    for (const peer of peers.filter((candidate) => candidate.connectionState === "connected")) {
      const report = await peer.getStats();
      for (const entry of report.values()) {
        if (entry.type === "inbound-rtp" && entry.kind === "audio") {
          result.packetsReceived += entry.packetsReceived;
          result.audioEnergy += entry.totalAudioEnergy;
        }
        if (entry.type === "candidate-pair" && entry.nominated && entry.state === "succeeded") {
          const local = report.get(entry.localCandidateId);
          result.localType = local?.candidateType;
          result.relayProtocol = local?.relayProtocol;
          result.remoteType = report.get(entry.remoteCandidateId)?.candidateType;
        }
      }
    }
    return result;
  });
}

test("REQ-001: two people sign in, edit, and talk through the relay of the production stack", async () => {
  const canvasId = `rehearsal-${randomBytes(5).toString("hex")}`;
  const alice = await openBrowser("alice", canvasId);
  await share(alice, "bob@example.test");
  const bob = await openBrowser("bob", canvasId);

  // AC-1: the page and the sync server answer over TLS with the security headers.
  const headers = await alice.evaluate(async () => Object.fromEntries((await fetch("/")).headers));
  expect(headers["content-security-policy"]).toContain(`connect-src 'self' ${SYNC_ORIGIN.replace("https", "wss")} ${SYNC_ORIGIN}`);
  expect(headers["strict-transport-security"]).toContain("max-age=");

  // AC-1: an edit of one person reaches the other browser.
  await alice.getByLabel("Sticky text").fill("Deployed");
  await alice.getByRole("button", { name: "Add sticky" }).click();
  await expect(bob.getByRole("list", { name: "Stickies" })).toContainText("Deployed", { timeout: 10_000 });

  // AC-2: both browsers may use the relay only, as behind two strict firewalls, and still hear each other.
  for (const page of [alice, bob]) await joinVoice(page);
  await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: 20_000 });
  await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: 20_000 });
  for (const page of [alice, bob]) {
    await expect.poll(async () => (await voiceStats(page)).packetsReceived, { timeout: 20_000 }).toBeGreaterThan(100);
    const stats = await voiceStats(page);
    expect(stats).toMatchObject({ localType: "relay", remoteType: "relay", relayProtocol: "tls" });
    // The fake microphone sends a tone, so silence means that no real audio arrived.
    expect(stats.audioEnergy).toBeGreaterThan(0);
  }
});
