import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWK } from "jose";
import { createTokenVerifier, type TokenVerifier } from "../src/auth";

export const TEST_ISSUER = "http://localhost:8080/realms/eventstorming";
export const TEST_AUDIENCE = "sync-server";
export const TEST_ORIGIN = "http://localhost:5173";

export interface TestUser {
  sub: string;
  email?: string;
  emailVerified?: boolean;
  username?: string;
}

export interface SignOptions {
  /** Seconds until expiry. Negative values give an expired token. Default 300. */
  expiresIn?: number;
  issuer?: string;
  audience?: string;
  /** Extra or replacement claims. */
  claims?: Record<string, unknown>;
}

export interface TestKeys {
  /** Signs an RS256 access token with the trusted key. */
  sign: (user: TestUser, options?: SignOptions) => Promise<string>;
  /** Signs an RS256 access token with a key the verifier does not trust. */
  signForged: (user: TestUser, options?: SignOptions) => Promise<string>;
  /** A verifier that trusts the local key set only. It never touches the network. */
  verifier: TokenVerifier;
  publicJwk: JWK;
}

type PrivateKey = Awaited<ReturnType<typeof generateKeyPair>>["privateKey"];

async function signWith(
  key: PrivateKey,
  kid: string,
  user: TestUser,
  options: SignOptions = {},
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: Record<string, unknown> = {
    email_verified: user.emailVerified ?? false,
    ...(user.email !== undefined ? { email: user.email } : {}),
    ...(user.username !== undefined ? { preferred_username: user.username } : {}),
    ...options.claims,
  };
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256", kid, typ: "JWT" })
    .setSubject(user.sub)
    .setIssuer(options.issuer ?? TEST_ISSUER)
    .setAudience(options.audience ?? TEST_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + (options.expiresIn ?? 300))
    .sign(key);
}

/** Generates a fresh local key pair and a verifier that trusts it. */
export async function createTestKeys(): Promise<TestKeys> {
  const trusted = await generateKeyPair("RS256");
  const foreign = await generateKeyPair("RS256");
  const publicJwk = { ...(await exportJWK(trusted.publicKey)), kid: "test-key", alg: "RS256" };
  const verifier = createTokenVerifier({
    issuer: TEST_ISSUER,
    audience: TEST_AUDIENCE,
    keySet: createLocalJWKSet({ keys: [publicJwk] }),
  });
  return {
    // A forged token reuses the trusted kid, so only the signature check refuses it.
    sign: (user, options) => signWith(trusted.privateKey, "test-key", user, options),
    signForged: (user, options) => signWith(foreign.privateKey, "test-key", user, options),
    verifier,
    publicJwk,
  };
}
