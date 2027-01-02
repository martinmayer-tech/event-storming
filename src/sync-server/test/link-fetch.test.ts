import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LinkFetchError, fetchLinkPreview, guardedFetch, isPublicAddress, parsePreview, type GuardOptions } from "../src/linkFetch";
import { samplePng } from "./imageSamples";

let server: http.Server;
let port = 0;
const hits: string[] = [];

beforeAll(async () => {
  server = http.createServer((request, response) => {
    hits.push(request.url ?? "");
    if (request.url === "/page") {
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      response.end(
        `<html><head><title>Fallback</title><meta property="og:title" content="Launch &amp; learn"><meta name="description" content="The &lt;b&gt;plan&lt;/b&gt;">` +
          `<meta property="og:site_name" content="Example"><meta property="og:image" content="/cover.png"><script>document.title="evil"</script></head></html>`,
      );
    } else if (request.url === "/cover.png") {
      response.writeHead(200, { "Content-Type": "image/png" });
      response.end(Buffer.from(samplePng()));
    } else if (request.url === "/to-private") {
      response.writeHead(302, { Location: "http://10.0.0.5/secret" });
      response.end();
    } else if (request.url === "/to-inner") {
      response.writeHead(301, { Location: `http://inner.test:${port}/page` });
      response.end();
    } else if (request.url === "/loop") {
      response.writeHead(302, { Location: "/loop" });
      response.end();
    } else if (request.url === "/slow") {
      setTimeout(() => response.end("late"), 2_000);
    } else if (request.url === "/huge") {
      response.writeHead(200, { "Content-Type": "image/png", "Content-Length": String(5 * 1024 * 1024) });
      response.end();
    } else if (request.url === "/json") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end("{}");
    } else {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

/** Names "site.test" for the local server, and "inner.test" for a private address. */
function guard(extra: Partial<GuardOptions> = {}): Omit<GuardOptions, "maxBytes" | "accept"> {
  return {
    resolve: async (host) => {
      if (host === "site.test") return [{ address: "127.0.0.1", family: 4 }];
      if (host === "inner.test") return [{ address: "10.1.2.3", family: 4 }];
      if (host === "mixed.test") return [{ address: "93.184.216.34", family: 4 }, { address: "192.168.1.1", family: 4 }];
      return [];
    },
    // Only the test server's own address passes, in place of a public one.
    isAllowed: (address) => address === "127.0.0.1" || isPublicAddress(address),
    ports: [port],
    ...extra,
  };
}

describe("0000247 REQ-003 the fetch guard (ADR-0253)", () => {
  it("knows public addresses from private, loopback, link-local, and mapped ones", () => {
    expect(isPublicAddress("93.184.216.34")).toBe(true);
    expect(isPublicAddress("2606:4700::1111")).toBe(true);
    for (const address of ["10.0.0.5", "172.16.3.4", "192.168.1.1", "127.0.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "224.0.0.1"]) {
      expect(isPublicAddress(address)).toBe(false);
    }
  });

  it("refuses private literals, private names, mixed answers, other ports, and credentials before it connects", async () => {
    const before = hits.length;
    const options = { maxBytes: 1024, accept: ["text/html"] };
    for (const address of ["http://169.254.169.254/latest/meta-data/", "http://127.0.0.2/", "http://[::1]/", "http://inner.test/", "http://mixed.test/"]) {
      await expect(guardedFetch(address, { ...guard({ ports: [80, port] }), ...options })).rejects.toMatchObject({ code: "blocked-address" });
    }
    await expect(guardedFetch("http://site.test:22/", { ...guard(), ...options })).rejects.toMatchObject({ code: "blocked-address" });
    await expect(guardedFetch(`http://user:pass@site.test:${port}/page`, { ...guard(), ...options })).rejects.toMatchObject({ code: "bad-address" });
    await expect(guardedFetch("file:///etc/passwd", { ...guard(), ...options })).rejects.toMatchObject({ code: "bad-address" });
    expect(hits.length).toBe(before);
  });

  it("checks each redirect again", async () => {
    const options = { ...guard({ ports: [80, port] }), maxBytes: 1024, accept: ["text/html"] };
    await expect(guardedFetch(`http://site.test:${port}/to-private`, options)).rejects.toMatchObject({ code: "blocked-address" });
    await expect(guardedFetch(`http://site.test:${port}/to-inner`, options)).rejects.toMatchObject({ code: "blocked-address" });
    await expect(guardedFetch(`http://site.test:${port}/loop`, options)).rejects.toMatchObject({ code: "too-many-redirects" });
  });

  it("stops at the timeout, the size cap, and a wrong type", async () => {
    const started = Date.now();
    await expect(guardedFetch(`http://site.test:${port}/slow`, { ...guard({ timeoutMs: 200 }), maxBytes: 1024, accept: ["text/html"] })).rejects.toMatchObject({ code: "timeout" });
    expect(Date.now() - started).toBeLessThan(1_500);
    await expect(guardedFetch(`http://site.test:${port}/huge`, { ...guard(), maxBytes: 1024, accept: ["image/png"] })).rejects.toMatchObject({ code: "too-large" });
    await expect(guardedFetch(`http://site.test:${port}/json`, { ...guard(), maxBytes: 1024, accept: ["text/html"] })).rejects.toBeInstanceOf(LinkFetchError);
  });
});

describe("0000247 REQ-003 the preview", () => {
  it("reads the card text and its image through the guard", async () => {
    const { preview, image } = await fetchLinkPreview(`http://site.test:${port}/page`, guard());
    expect(preview).toEqual({ title: "Launch & learn", description: "The plan", site: "Example", imageUrl: `http://site.test:${port}/cover.png` });
    expect(image?.length).toBe(samplePng().length);
  });

  it("keeps text only", () => {
    const preview = parsePreview(`<title><script>alert(1)</script>Hi <b>there</b></title><meta content="x&#x3C;img&#x3E;" name="description"><meta property="og:image" content="javascript:alert(1)">`, new URL("https://a.example/"));
    expect(preview).toEqual({ title: "Hi there", description: "x" });
  });
});
