// 0000186 REQ-001: the built page serves the discovery file with the headers the image sends (ADR-0196).
import { expect, test } from "@playwright/test";

test.describe("0000186 req-001 discovery file", () => {
  test("AC-2: the page server answers the discovery path with JSON that names the sync server", async ({ request }) => {
    const response = await request.get("/.well-known/event-storming.json");
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["content-type"]).toMatch(/^application\/json/);
    expect(headers["cache-control"]).toBe("public, max-age=300");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(await response.json()).toEqual({
      service: "event-storming",
      apiVersion: "v1",
      apiUrl: "http://127.0.0.1:1234",
      syncUrl: "ws://127.0.0.1:1234",
    });
  });
});
