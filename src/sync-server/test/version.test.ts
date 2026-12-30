// 0000213 REQ-006 (ADR-0215): the sync server answers its product version and commit with no sign-in.
import { readFileSync } from "node:fs";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer, type SyncServer } from "../src/index";
import { productVersionOf, readServerVersion } from "../src/version";
import { createTestKeys, TEST_ORIGIN } from "./tokens";

const PRODUCT = productVersionOf(readFileSync(new URL("../../../product.yml", import.meta.url), "utf8"));

describe("0000213 REQ-006 the version of the server", () => {
  it("reads the version from product.yml and the commit from APP_COMMIT", () => {
    expect(PRODUCT).toMatch(/^\d+\.\d+\.\d+$/);
    expect(readServerVersion({ APP_COMMIT: "A56AC99A37A6DF" })).toEqual({ product: PRODUCT, commit: "a56ac99a37a6" });
    expect(readServerVersion({ APP_COMMIT: "a56ac99" })).toEqual({ product: PRODUCT, commit: "a56ac99" });
    expect(readServerVersion({})).toEqual({ product: PRODUCT, commit: null });
    expect(readServerVersion({ APP_COMMIT: "not a hash; rm -rf" }).commit).toBeNull();
  });

  it("reads unknown without a product file", () => {
    const dir = mkdtempSync(join(tmpdir(), "version-"));
    expect(readServerVersion({}, join(dir, "missing.yml")).product).toBe("unknown");
    writeFileSync(join(dir, "product.yml"), 'id: "x"\nversion: "1.2.3"\n');
    expect(readServerVersion({}, join(dir, "product.yml")).product).toBe("1.2.3");
  });

  describe("GET /api/v1/version", () => {
    let server: SyncServer;
    beforeAll(async () => {
      const keys = await createTestKeys();
      server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => {} });
    });
    afterAll(async () => {
      await server?.stop();
    });

    it("answers 200 with the version and no sign-in, and is never cached", async () => {
      const response = await fetch(`http://127.0.0.1:${server.port}/api/v1/version`);
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const body = (await response.json()) as { product: string; commit: string | null };
      expect(body.product).toBe(PRODUCT);
      expect(Object.keys(body).sort()).toEqual(["commit", "product"]);
    });

    it("answers 404 not-found to another method", async () => {
      const response = await fetch(`http://127.0.0.1:${server.port}/api/v1/version`, { method: "POST" });
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "not-found" });
    });
  });
});
