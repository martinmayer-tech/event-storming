import { createLocalJWKSet, decodeJwt } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { createTokenVerifier, InvalidTokenError, MAX_TOKEN_LENGTH } from "../src/auth";
import { personName } from "../src/presence";
import { createTestKeys, TEST_AUDIENCE, TEST_ISSUER, type TestKeys } from "./tokens";

describe("req-002-token-check: token verifier", () => {
  let keys: TestKeys;
  const alice = { sub: "alice-sub", email: "Alice@Example.com", emailVerified: true, username: "alice" };

  beforeAll(async () => {
    keys = await createTestKeys();
  });

  /** A verifier that trusts the test key and reads the given clock. */
  function verifierAt(nowMs: number) {
    return createTokenVerifier({
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      keySet: createLocalJWKSet({ keys: [keys.publicJwk] }),
      now: () => nowMs,
    });
  }

  it("AC-1: accepts a token signed by the trusted key with the right issuer and audience", async () => {
    const token = await keys.sign(alice, { expiresIn: 120 });
    const verified = await keys.verifier.verify(token);
    expect(verified.subject).toBe("alice-sub");
    expect(verified.email).toBe("Alice@Example.com");
    expect(verified.emailVerified).toBe(true);
    expect(verified.username).toBe("alice");
    expect(verified.expiresAt).toBeGreaterThan(Date.now() + 100_000);
    expect(verified.expiresAt).toBeLessThanOrEqual(Date.now() + 121_000);
  });

  it("AC-1: reads email_verified as false unless the claim is exactly true", async () => {
    const token = await keys.sign({ sub: "bob" }, { claims: { email: "b@x.io", email_verified: "true" } });
    const verified = await keys.verifier.verify(token);
    expect(verified.emailVerified).toBe(false);
  });

  it("AC-2: refuses a missing token", async () => {
    await expect(keys.verifier.verify("")).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("AC-2: refuses a malformed token", async () => {
    await expect(keys.verifier.verify("not-a-jwt")).rejects.toBeInstanceOf(InvalidTokenError);
    await expect(keys.verifier.verify("a.b.c")).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("AC-2: refuses a token from another key", async () => {
    const token = await keys.signForged(alice);
    await expect(keys.verifier.verify(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("AC-2: refuses a wrong audience", async () => {
    const token = await keys.sign(alice, { audience: "account" });
    await expect(keys.verifier.verify(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("AC-2: refuses a wrong issuer", async () => {
    const token = await keys.sign(alice, { issuer: "http://evil.example/realms/x" });
    await expect(keys.verifier.verify(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("AC-2: refuses a token that expired 1 s ago, with no clock tolerance on exp", async () => {
    const token = await keys.sign(alice, { expiresIn: -1 });
    const error = await keys.verifier.verify(token).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(InvalidTokenError);
    expect((error as InvalidTokenError).reason).toBe("invalid-token");
    expect((error as InvalidTokenError).message).toContain("expired");
  });

  it("AC-2: refuses a token at its exp and accepts it 1 ms before", async () => {
    const token = await keys.sign(alice, { expiresIn: 60 });
    const exp = decodeJwt(token).exp ?? 0;
    await expect(verifierAt(exp * 1000).verify(token)).rejects.toBeInstanceOf(InvalidTokenError);
    const verified = await verifierAt(exp * 1000 - 1).verify(token);
    expect(verified.expiresAt).toBe(exp * 1000);
  });

  it("AC-2: keeps the 30 s clock tolerance for nbf", async () => {
    const now = Math.floor(Date.now() / 1000);
    const soon = await keys.sign(alice, { claims: { nbf: now + 20 } });
    await expect(verifierAt(now * 1000).verify(soon)).resolves.toMatchObject({ subject: "alice-sub" });
    const later = await keys.sign(alice, { claims: { nbf: now + 60 } });
    await expect(verifierAt(now * 1000).verify(later)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("AC-2: refuses a token with no subject", async () => {
    const token = await keys.sign({ sub: "" });
    await expect(keys.verifier.verify(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("refuses a token over 8,192 characters before any parse", async () => {
    const oversize = `${"a".repeat(MAX_TOKEN_LENGTH)}.b.c`;
    let parsed = false;
    const verifier = createTokenVerifier({
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      keySet: async () => {
        parsed = true;
        throw new Error("the key set must not be reached");
      },
    });
    await expect(verifier.verify(oversize)).rejects.toBeInstanceOf(InvalidTokenError);
    expect(parsed).toBe(false);
  });

  it("never puts the token in the error message", async () => {
    const token = await keys.signForged(alice);
    const error = await keys.verifier.verify(token).catch((e: unknown) => e);
    expect(String((error as Error).message)).not.toContain(token);
  });
});

describe("0000098 REQ-001 long username kept (ADR-0114)", () => {
  it("AC-1: keeps a username over 255 UTF-16 units and names the person with 64 code points", async () => {
    const keys = await createTestKeys();
    const emoji = "\u{1F600}";
    for (const username of ["a".repeat(256), emoji.repeat(128)]) {
      const verified = await keys.verifier.verify(await keys.sign({ sub: "long-sub", username }));
      expect(verified.username).toBe(username);
      expect(personName(verified.subject, verified.username)).toBe(Array.from(username).slice(0, 64).join(""));
    }
  });
});

describe("0000108 REQ-001 subject code points (ADR-0124)", () => {
  it("AC-2: keeps a subject of 255 emoji and refuses 256", async () => {
    const keys = await createTestKeys();
    const emoji = "\u{1F600}";
    const verified = await keys.verifier.verify(await keys.sign({ sub: emoji.repeat(255) }));
    expect(verified.subject).toBe(emoji.repeat(255));
    await expect(keys.verifier.verify(await keys.sign({ sub: emoji.repeat(256) }))).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });
});
