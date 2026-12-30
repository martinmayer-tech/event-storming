// 0000204 U1, U4, and U5 (ADR-0206): who may change the reactions root, and how agents and images read it.
import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  REACTIONS_ROOT,
  addSticky,
  setHideReactions,
  startVote,
  toggleReaction,
  type Sticky,
} from "@event-storming/board-model";
import { DEFAULT_IMAGE_INCLUDE } from "@event-storming/board-model/image";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { renderServerImage } from "../src/boardImage";
import { createSyncServer } from "../src/index";
import { createUpdateCheck } from "../src/updateCheck";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const ALICE = "alice-subject";
const BOB = "bob-subject";
const owner: TestUser = { sub: "reaction-owner", email: "reaction-owner@example.com", emailVerified: true, username: "Fran" };

function capture(doc: Y.Doc, write: () => void): Uint8Array {
  const before = Y.encodeStateVector(doc);
  write();
  return Y.encodeStateAsUpdate(doc, before);
}

describe("0000204 U1: who may change the reactions root", () => {
  async function loaded() {
    const check = createUpdateCheck({ log: () => undefined });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "reactions", document: live });
    const as = async (subject: string, role: string, update: Uint8Array) => {
      try {
        await check.beforeSync({
          type: 2,
          payload: update,
          documentName: "reactions",
          document: live,
          connection: { readOnly: false },
          context: { subject, role },
        });
        Y.applyUpdate(live, update);
        return null;
      } catch (error) {
        return error;
      }
    };
    const writer = () => {
      const doc = new Y.Doc();
      Y.applyUpdate(doc, Y.encodeStateAsUpdate(live));
      return doc;
    };
    const seed = writer();
    let id = "";
    expect(await as(ALICE, "owner", capture(seed, () => (id = addSticky(seed, { text: "Paid", x: 0, y: 0 }).id)))).toBeNull();
    return { check, live, as, writer, id };
  }

  it("lets an editor and an owner change their own reactions", async () => {
    const { live, as, writer, id } = await loaded();
    const bob = writer();
    expect(await as(BOB, "editor", capture(bob, () => toggleReaction(bob, BOB, id, "heart")))).toBeNull();
    const alice = writer();
    expect(await as(ALICE, "owner", capture(alice, () => toggleReaction(alice, ALICE, id, "fire")))).toBeNull();
    expect(live.getMap(REACTIONS_ROOT).get(BOB)).toEqual({ [id]: ["heart"] });
    const back = writer();
    expect(await as(BOB, "editor", capture(back, () => toggleReaction(back, BOB, id, "heart")))).toBeNull();
    expect(live.getMap(REACTIONS_ROOT).has(BOB)).toBe(false);
  });

  it("refuses a change to another person's reactions, even from an owner", async () => {
    const { as, writer, id } = await loaded();
    const forger = writer();
    expect(await as(BOB, "editor", capture(forger, () => toggleReaction(forger, ALICE, id, "heart")))).toEqual({
      reason: "invalid-update",
    });
    const bob = writer();
    expect(await as(BOB, "editor", capture(bob, () => toggleReaction(bob, BOB, id, "heart")))).toBeNull();
    const clearer = writer();
    expect(await as(ALICE, "owner", capture(clearer, () => clearer.getMap(REACTIONS_ROOT).delete(BOB)))).toEqual({
      reason: "invalid-update",
    });
  });

  it("refuses a viewer, even on a connection that is not read-only", async () => {
    const { as, writer, id } = await loaded();
    const viewer = writer();
    expect(await as(BOB, "viewer", capture(viewer, () => toggleReaction(viewer, BOB, id, "heart")))).toEqual({
      reason: "invalid-update",
    });
  });

  it("refuses an entry that breaks the reactions check", async () => {
    const { as, writer, id } = await loaded();
    const bad = writer();
    expect(await as(BOB, "editor", capture(bad, () => bad.getMap(REACTIONS_ROOT).set(BOB, { [id]: ["party"] })))).toEqual({
      reason: "invalid-update",
    });
  });

  it("refuses a REST change to the reactions root", async () => {
    const { check, writer, id } = await loaded();
    const rest = writer();
    expect(check.checkUpdate("reactions", capture(rest, () => toggleReaction(rest, BOB, id, "heart")), BOB)).toMatch(/reactions/);
  });

  it("lets only an owner hide the reactions", async () => {
    const { as, writer } = await loaded();
    const editor = writer();
    expect(await as(BOB, "editor", capture(editor, () => setHideReactions(editor, true)))).toEqual({ reason: "invalid-update" });
    const facilitator = writer();
    expect(await as(ALICE, "owner", capture(facilitator, () => setHideReactions(facilitator, true)))).toBeNull();
  });
});

describe("0000204 U4 and U5: agents and images read the reactions", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => undefined });
  });
  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  async function call(token: string, method: string, path: string): Promise<Response> {
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers: { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN } });
  }

  async function board(canvasId: string) {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("provider did not sync")), PATIENCE_MS);
      provider.on("synced", () => {
        clearTimeout(timer);
        resolve();
      });
    });
    const doc = provider.document;
    let event = "";
    let hot = "";
    doc.transact(() => {
      event = addSticky(doc, { text: "Order placed", x: 0, y: 0 }).id;
      hot = addSticky(doc, { text: "Slow refunds", kind: "hotspot", x: 300, y: 0 }).id;
    });
    toggleReaction(doc, owner.sub, event, "thumbs-up");
    toggleReaction(doc, owner.sub, event, "heart");
    toggleReaction(doc, owner.sub, hot, "fire");
    const token = await keys.sign(owner);
    const base = `/api/v1/canvases/${canvasId}`;
    await expect
      .poll(async () => ((await (await call(token, "GET", `${base}/stickies/${hot}`)).json()) as { reactions?: unknown }).reactions)
      .toEqual({ "🔥": 1 });
    return { doc, token, base, event, hot };
  }

  it("gives each sticky's reaction counts in GET /stickies and GET /stickies/{stickyId}", async () => {
    const { token, base, event } = await board("reactions-read");
    const one = (await (await call(token, "GET", `${base}/stickies/${event}`)).json()) as Sticky & { reactions?: unknown };
    expect(one.reactions).toEqual({ "👍": 1, "❤️": 1 });
    const all = (await (await call(token, "GET", `${base}/stickies`)).json()) as (Sticky & { reactions?: unknown })[];
    expect(all.find((sticky) => sticky.id === event)?.reactions).toEqual({ "👍": 1, "❤️": 1 });
    const workshop = (await (await call(token, "GET", `${base}/workshop`)).json()) as { reactionsHidden?: unknown };
    expect(workshop.reactionsHidden).toBe(false);
  });

  it("draws the pills in the server image, and leaves them out when the reactions part is off", async () => {
    const { token, base } = await board("reactions-image");
    const svg = await (await call(token, "GET", `${base}/image?format=svg`)).text();
    expect(svg.match(/class="reaction-pill"/g)).toHaveLength(3);
    expect(svg).toContain(">👍</tspan>");
    const off = await (await call(token, "GET", `${base}/image?format=svg&include=lanes,frames,connectors,pivotal,authors`)).text();
    expect(off).not.toContain("reaction-pill");
  });

  it("hides every reaction from agents and images while the owner hides them during an open vote", async () => {
    const { doc, token, base, event } = await board("reactions-hidden");
    setHideReactions(doc, true);
    startVote(doc, 2);
    await expect
      .poll(async () => ((await (await call(token, "GET", `${base}/workshop`)).json()) as { reactionsHidden?: unknown }).reactionsHidden)
      .toBe(true);
    const one = (await (await call(token, "GET", `${base}/stickies/${event}`)).json()) as { reactions?: unknown };
    expect(one).not.toHaveProperty("reactions");
    const svg = await (await call(token, "GET", `${base}/image?format=svg`)).text();
    expect(svg).not.toContain("reaction-pill");
  });
});

describe("0000204 U4: the server PNG draws vector marks for the reactions", () => {
  it("draws a different PNG with reactions, and writes the emoji only in an SVG", async () => {
    const stickies: Sticky[] = [{ id: "e1", kind: "domain-event", text: "Order placed", x: 0, y: 0, createdAt: 1 }];
    const request = { area: { kind: "board" as const }, include: DEFAULT_IMAGE_INCLUDE, background: "plain" as const, scale: 1, maxSide: 800 };
    const now = new Date("2026-12-30T10:00:00.000Z");
    const reactions = new Map([["e1", [{ reaction: "heart" as const, emoji: "❤️", count: 2 }]]]);
    const bare = (await renderServerImage({ stickies }, { ...request, format: "png" }, now)).body as Uint8Array;
    const drawn = (await renderServerImage({ stickies, reactions }, { ...request, format: "png" }, now)).body as Uint8Array;
    expect(Buffer.from(drawn).equals(Buffer.from(bare))).toBe(false);
    const svg = (await renderServerImage({ stickies, reactions }, { ...request, format: "svg" }, now)).body as string;
    expect(svg).toContain(">❤️</tspan>");
    expect(svg).not.toContain("reaction-mark");
  });
});
