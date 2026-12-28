import { z } from "zod";

/** The settings of one MCP server process, read once at start (ADR-0022). */
export interface Config {
  /** The sync server base URL, with no trailing slash. */
  url: string;
  /**
   * The board this process opens at start. Absent means no open board until a tool opens one,
   * which suits a team token that creates its own boards (ADR-0194).
   */
  canvas?: string;
  /** The agent or OIDC token. Never log it or return it. */
  token: string;
  /** Present when the three renewal variables are set (ADR-0034). */
  renewal?: Renewal;
}

/** What the process needs to renew an OpenID Connect access token. Never log the refresh token. */
export interface Renewal {
  /** The provider issuer URL, with no trailing slash. */
  issuer: string;
  clientId: string;
  refreshToken: string;
}

export const DEFAULT_URL = "http://localhost:1234";
export const MAX_TOKEN_LENGTH = 8192;
const CANVAS_PATTERN = /^[a-z0-9-]{1,64}$/;

/** A missing or bad env var. The message names the variable and never its value. */
export class ConfigError extends Error {
  constructor(
    readonly variable: string,
    readonly problem: "missing" | "invalid",
  ) {
    super(`${variable} is ${problem}`);
    this.name = "ConfigError";
  }
}

const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** The token travels in a header, so it must be visible ASCII with no space (security finding S-004). */
const TOKEN_PATTERN = /^[\x21-\x7e]+$/;

/**
 * Plain http sends a token in clear text, so only a loopback host may use it (security finding S-002).
 * The settings and the token endpoint from discovery share this rule (ADR-0156).
 */
export function isProtectedUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" || (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname));
}

// The client joins API paths to the base as a string, so a query or fragment would land before the path.
// fetch refuses user info, and ws throws on a fragment. The check refuses all three (ADR-0131).
const urlSchema = z
  .url({ protocol: /^https?$/ })
  .refine((value) => {
    if (!URL.canParse(value) || value.includes("?") || value.includes("#")) return false;
    const url = new URL(value);
    if (url.username !== "" || url.password !== "") return false;
    return isProtectedUrl(value);
  });
const canvasSchema = z.string().regex(CANVAS_PATTERN);

/** True for a URL that the settings would accept. The discovery file must name one (ADR-0196). */
export function isUsableUrl(value: string): boolean {
  return urlSchema.safeParse(value).success;
}
const tokenSchema = z.string().min(1).max(MAX_TOKEN_LENGTH).regex(TOKEN_PATTERN);
const clientIdSchema = z.string().regex(/^[\w.-]{1,128}$/);

const RENEWAL_VARIABLES = [
  "EVENT_STORMING_OIDC_ISSUER",
  "EVENT_STORMING_OIDC_CLIENT_ID",
  "EVENT_STORMING_REFRESH_TOKEN",
] as const;

type Env = Record<string, string | undefined>;

function read<T>(env: Env, variable: string, schema: z.ZodType<T>, required: boolean): T | undefined {
  const value = env[variable];
  if (value === undefined || (required && value === "")) {
    if (required) throw new ConfigError(variable, "missing");
    return undefined;
  }
  const parsed = schema.safeParse(value);
  // Drop the zod issue: it can quote the value.
  if (!parsed.success) throw new ConfigError(variable, "invalid");
  return parsed.data;
}

/** The three renewal variables, all or none (ADR-0034). Throws on the first missing or bad one. */
function parseRenewal(env: Env): Renewal | undefined {
  if (RENEWAL_VARIABLES.every((variable) => env[variable] === undefined)) return undefined;
  const issuer = read(env, "EVENT_STORMING_OIDC_ISSUER", urlSchema, true) as string;
  const clientId = read(env, "EVENT_STORMING_OIDC_CLIENT_ID", clientIdSchema, true) as string;
  const refreshToken = read(env, "EVENT_STORMING_REFRESH_TOKEN", tokenSchema, true) as string;
  return { issuer: issuer.replace(/\/+$/, ""), clientId, refreshToken };
}

/**
 * Adds the scheme a person left out and drops spaces and trailing slashes (ADR-0196). A bare loopback
 * host means http and any other bare host means https. An explicit scheme stays as written, so the
 * URL check still refuses plain http for a public host.
 */
export function normaliseAddress(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (trimmed === "" || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
  const probe = `http://${trimmed}`;
  if (!URL.canParse(probe)) return trimmed;
  return `${LOOPBACK_HOSTS.has(new URL(probe).hostname) ? "http" : "https"}://${trimmed}`;
}

/** Parses the EVENT_STORMING_ variables. Throws a ConfigError on the first bad one. */
export function parseConfig(env: Env): Config {
  const address = env.EVENT_STORMING_URL === undefined ? undefined : normaliseAddress(env.EVENT_STORMING_URL);
  const url = read({ EVENT_STORMING_URL: address }, "EVENT_STORMING_URL", urlSchema, false) ?? DEFAULT_URL;
  // The canvas is optional, but a bad one still stops the start (ADR-0194).
  const canvas = read(env, "EVENT_STORMING_CANVAS", canvasSchema, false);
  const token = read(env, "EVENT_STORMING_TOKEN", tokenSchema, true) as string;
  const renewal = parseRenewal(env);
  return {
    url: url.replace(/\/+$/, ""),
    ...(canvas !== undefined ? { canvas } : {}),
    token,
    ...(renewal ? { renewal } : {}),
  };
}
