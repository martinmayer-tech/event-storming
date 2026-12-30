// 0000175 bundle 2 (ADR-0191): writer rules for the workshop roots, the self message, follow-me, and the workshop route.
import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  PEOPLE_ROOT,
  PINS_ROOT,
  VOTES_ROOT,
  WORKSHOP_ROOT,
  addSticky,
  castVote,
  peopleOf,
  revealVote,
  setNarrator,
  setGuideStepDone,
  setStep,
  startVote,
} from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createUpdateCheck } from "../src/updateCheck";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "workshop-owner", email: "workshop@example.com", emailVerified: true, username: "Fran" };
const ALICE = "alice-subject";
const BOB = "bob-subject";

function capture(doc: Y.Doc, write: () => void): Uint8Array {
  const before = Y.encodeStateVector(doc);
  write();
  return Y.encodeStateAsUpdate(doc, before);
}

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

describe("REQ-002 AC-1: who may change the workshop roots", () => {
  async function loaded() {
    const check = createUpdateCheck({ log: () => undefined });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "workshop", document: live });
    /** Runs the live-connection check as the given writer. Resolves to null for a pass, or the refusal. */
    const as = async (subject: string, role: string, update: Uint8Array) => {
      try {
        await check.beforeSync({
          type: 2,
          payload: update,
          documentName: "workshop",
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
    return { check, live, as };
  }

  function writerOf(live: Y.Doc): Y.Doc {
    const writer = new Y.Doc();
    Y.applyUpdate(writer, Y.encodeStateAsUpdate(live));
    return writer;
  }

  it("lets only an owner change the workshop root", async () => {
    const { live, as } = await loaded();
    const editor = writerOf(live);
    expect(await as(BOB, "editor", capture(editor, () => setStep(editor, "wrap-up")))).toEqual({ reason: "invalid-update" });
    const facilitator = writerOf(live);
    expect(await as(ALICE, "owner", capture(facilitator, () => setStep(facilitator, "wrap-up")))).toBeNull();
    expect(live.getMap(WORKSHOP_ROOT).get("step")).toBe("wrap-up");
  });

  it("lets a person change only their own ballot, and an owner clear any", async () => {
    const { live, as } = await loaded();
    const fresh = writerOf(live);
    let id = "";
    const start = capture(fresh, () => {
      id = addSticky(fresh, { text: "Slow", kind: "hotspot", x: 0, y: 0 }).id;
      startVote(fresh);
    });
    expect(await as(ALICE, "owner", start)).toBeNull();
    const bob = writerOf(live);
    expect(await as(BOB, "editor", capture(bob, () => castVote(bob, BOB, id)))).toBeNull();
    const forger = writerOf(live);
    expect(await as(BOB, "editor", capture(forger, () => forger.getMap(VOTES_ROOT).set(ALICE, [id])))).toEqual({
      reason: "invalid-update",
    });
    const clearer = writerOf(live);
    expect(await as(ALICE, "owner", capture(clearer, () => clearer.getMap(VOTES_ROOT).delete(BOB)))).toBeNull();
    expect(live.getMap(VOTES_ROOT).size).toBe(0);
  });

  it("lets a person change only their own pins, and no client change the people", async () => {
    const { live, as } = await loaded();
    const sticky = writerOf(live);
    expect(await as(BOB, "editor", capture(sticky, () => addSticky(sticky, { text: "A", x: 0, y: 0 })))).toBeNull();
    const id = [...live.getMap("stickies").keys()][0]!;
    const own = writerOf(live);
    expect(await as(BOB, "editor", capture(own, () => own.getMap(PINS_ROOT).set(BOB, [id])))).toBeNull();
    const other = writerOf(live);
    expect(await as(BOB, "editor", capture(other, () => other.getMap(PINS_ROOT).set(ALICE, [id])))).toEqual({
      reason: "invalid-update",
    });
    const named = writerOf(live);
    expect(await as(ALICE, "owner", capture(named, () => named.getMap(PEOPLE_ROOT).set(ALICE, "Alice")))).toEqual({
      reason: "invalid-update",
    });
  });

  it("refuses a REST change to a workshop root", async () => {
    const { check, live } = await loaded();
    const writer = writerOf(live);
    expect(check.checkUpdate("workshop", capture(writer, () => setStep(writer, "vote")), ALICE)).toMatch(/workshop/);
  });
});

describe("REQ-002 AC-2 to AC-5: the self message, the people, follow-me, and the routes", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  async function call(method: string, path: string, token: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${token}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  function connect(canvasId: string, token: string | (() => Promise<string>), heard: string[]) {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token,
      onStateless: ({ payload }) => heard.push(payload),
    });
    providers.push(provider);
    return provider;
  }

  async function synced(provider: HocuspocusProvider): Promise<void> {
    await new Promise<void>((resolve) => (provider.isSynced ? resolve() : provider.on("synced", () => resolve())));
  }

  async function claimed() {
    counter += 1;
    const canvasId = `workshop-${counter}`;
    const heard: string[] = [];
    const provider = connect(canvasId, () => keys.sign(owner), heard);
    await synced(provider);
    const ownerToken = await keys.sign(owner);
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, ownerToken, { name: "editor agent", role: "editor" });
    const editor = (await response.json()) as { id: string; token: string };
    return { canvasId, provider, heard, ownerToken, editor };
  }

  it("tells each connection who it is and records the verified name", async () => {
    const { provider, heard } = await claimed();
    expect(await waitFor(() => heard.some((payload) => payload.includes('"type":"self"')))).toBe(true);
    const self = JSON.parse(heard.find((payload) => payload.includes('"type":"self"'))!);
    expect(self).toEqual({ type: "self", id: owner.sub, name: "Fran", role: "owner" });
    expect(await waitFor(() => peopleOf(provider.document).get(owner.sub) === "Fran")).toBe(true);
  });

  it("relays the narrator's view to the other connections only", async () => {
    const { canvasId, provider, editor } = await claimed();
    const heard: string[] = [];
    const follower = connect(canvasId, editor.token, heard);
    await synced(follower);
    const view = JSON.stringify({ type: "follow-view", x: 10, y: 20, scale: 0.5 });
    provider.sendStateless(view);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(heard.some((payload) => payload.includes("follow-view"))).toBe(false);
    setNarrator(provider.document, owner.sub);
    await waitFor(() => follower.document.getMap(WORKSHOP_ROOT).get("narrator") === owner.sub);
    provider.sendStateless(view);
    expect(await waitFor(() => heard.some((payload) => payload.includes("follow-view")))).toBe(true);
    expect(JSON.parse(heard.find((payload) => payload.includes("follow-view"))!)).toEqual({
      type: "follow-view",
      x: 10,
      y: 20,
      scale: 0.5,
    });
    const before = heard.length;
    follower.sendStateless(view);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(heard.length).toBe(before);
  });

  it("0000176 U2: REST takes the glossary kind and the rephrase flag, and refuses a bad flag (ADR-0193)", async () => {
    const { canvasId, editor } = await claimed();
    const base = `/api/v1/canvases/${canvasId}`;
    const created = (await (
      await call("POST", `${base}/stickies`, editor.token, { text: "Booking: a held seat", kind: "glossary", x: 0, y: 0, rephrase: true })
    ).json()) as { id: string; kind: string; rephrase?: boolean };
    expect(created.kind).toBe("glossary");
    expect(created.rephrase).toBe(true);
    const cleared = await call("PATCH", `${base}/stickies/${created.id}`, editor.token, { rephrase: false });
    expect(await cleared.json()).not.toHaveProperty("rephrase");
    expect((await call("PATCH", `${base}/stickies/${created.id}`, editor.token, { rephrase: "yes" })).status).toBe(400);
  });

  it("records the REST author, takes the ticks, and reads the workshop with results only after the reveal", async () => {
    const { canvasId, provider, editor } = await claimed();
    const base = `/api/v1/canvases/${canvasId}`;
    const created = (await (await call("POST", `${base}/stickies`, editor.token, { text: "Paid", x: 0, y: 0, validated: true })).json()) as {
      id: string;
      author?: string;
      validated?: boolean;
    };
    expect(created.author).toBe(`agent:${editor.id}`);
    expect(created.validated).toBe(true);
    const hot = (await (await call("POST", `${base}/stickies`, editor.token, { text: "Slow", kind: "hotspot", x: 0, y: 0 })).json()) as {
      id: string;
    };
    const resolved = await call("PATCH", `${base}/stickies/${hot.id}`, editor.token, { resolved: true });
    expect(await resolved.json()).toMatchObject({ resolved: true });
    expect((await call("POST", `${base}/stickies`, editor.token, { text: "x", x: 0, y: 0, author: "someone" })).status).toBe(400);

    await waitFor(() => provider.document.getMap("stickies").size === 2);
    setStep(provider.document, "vote");
    startVote(provider.document, 3);
    castVote(provider.document, owner.sub, hot.id);
    // The owner's tick of a guide step passes the update check, and agents read it (ADR-0207).
    setGuideStepDone(provider.document, "pm-commands", true);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const open = (await (await call("GET", `${base}/workshop`, editor.token)).json()) as Record<string, unknown>;
    expect(open).toEqual({
      step: "vote",
      holdHotspots: false,
      timer: null,
      narrator: false,
      vote: { state: "open", votesEach: 3, voters: 1 },
      progress: { events: 1, validated: 1, hotspots: 1, resolved: 1, open: 0 },
      reactionsHidden: false,
      guideDone: ["pm-commands"],
    });
    revealVote(provider.document);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const revealed = (await (await call("GET", `${base}/workshop`, editor.token)).json()) as { vote: unknown };
    expect(revealed.vote).toEqual({
      state: "revealed",
      votesEach: 3,
      voters: 1,
      results: [{ id: hot.id, kind: "hotspot", text: "Slow", votes: 1 }],
    });
  });
});
