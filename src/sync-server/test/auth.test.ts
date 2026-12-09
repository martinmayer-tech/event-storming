import { beforeAll, describe, expect, it } from "vitest";
import { createTokenVerifier, InvalidTokenError, MAX_TOKEN_LENGTH } from "../src/auth";
import { createTestKeys, TEST_AUDIENCE, TEST_ISSUER, type TestKeys } from "./tokens";

describe("req-002-token-check: token verifier", () => {
  let keys: TestKeys;
  const alice = { sub: "alice-sub", email: "Alice@Example.com", emailVerified: true, username: "alice" };

  beforeAll(async () => {
    keys = await createTestKeys();
  });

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

  it("AC-2: refuses a token expired beyond the 30 s clock tolerance", async () => {
    const token = await keys.sign(alice, { expiresIn: -60 });
    await expect(keys.verifier.verify(token)).rejects.toBeInstanceOf(InvalidTokenError);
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
