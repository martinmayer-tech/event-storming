import { describe, expect, it, vi } from "vitest";
import { createChatApi } from "../src/chatApi";
import { createHistoryApi } from "../src/historyApi";
import { createShareApi } from "../src/shareApi";
import { createTutorialProgressApi } from "../src/tutorialProgressApi";
import { createProximityApi } from "../src/proximity";

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

/** A fetch that records each bearer and answers with `body`. */
function recording(body: unknown) {
  const bearers: (string | null)[] = [];
  const doFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
    bearers.push(new Headers(init?.headers).get("Authorization"));
    return jsonResponse(body);
  });
  return { doFetch, bearers };
}

/** A bearer source that renews: it resolves the fresh token on a later tick. */
const renewing = () => new Promise<string>((resolve) => setTimeout(() => resolve("fresh-token"), 1));

describe("0000076 REQ-001 AC-1: REST clients await their bearer source (ADR-0092)", () => {
  it("the chat client sends the renewed token", async () => {
    const { doFetch, bearers } = recording({ messages: [], cursor: 0 });
    await createChatApi("http://sync.test", "c1", renewing, doFetch).listChat({});
    expect(bearers).toEqual(["Bearer fresh-token"]);
  });

  it("the history client sends the renewed token", async () => {
    const { doFetch, bearers } = recording({ entries: [], next: null });
    await createHistoryApi("http://sync.test", "c1", renewing, doFetch).listHistory();
    expect(bearers).toEqual(["Bearer fresh-token"]);
  });

  it("the share client sends the renewed token", async () => {
    const { doFetch, bearers } = recording({ canvasId: "c1", role: "owner", members: [], invites: [] });
    await createShareApi("http://sync.test", "c1", renewing, doFetch).listAccess();
    expect(bearers).toEqual(["Bearer fresh-token"]);
  });

  it("the proximity ticket client sends the renewed token", async () => {
    const { doFetch, bearers } = recording({});
    await createProximityApi("http://sync.test", "c1", renewing, doFetch)
      .ticket()
      .catch(() => undefined);
    expect(bearers).toEqual(["Bearer fresh-token"]);
  });

  it("the tutorial progress client sends the renewed token on load and save", async () => {
    const { doFetch, bearers } = recording({});
    const api = createTutorialProgressApi("http://sync.test", "c1", renewing, doFetch);
    await api.load();
    await api.save({});
    expect(bearers).toEqual(["Bearer fresh-token", "Bearer fresh-token"]);
  });

  it("a failed renewal rejects the call and sends no request", async () => {
    const { doFetch } = recording({ messages: [], cursor: 0 });
    const failing = () => Promise.reject(new Error("renewal failed"));
    await expect(createChatApi("http://sync.test", "c1", failing, doFetch).listChat({})).rejects.toThrow("renewal failed");
    expect(doFetch).not.toHaveBeenCalled();
  });
});
