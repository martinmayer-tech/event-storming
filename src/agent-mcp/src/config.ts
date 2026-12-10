import { z } from "zod";

/** The settings of one MCP server process, read once at start (ADR-0022). */
export interface Config {
  /** The sync server base URL, with no trailing slash. */
  url: string;
  /** The one canvas this process serves. */
  canvas: string;
  /** The agent or OIDC token. Never log it or return it. */
  token: string;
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

// Plain http sends the token in clear text, so it is allowed only to a loopback host (security finding S-002).
const urlSchema = z
  .url({ protocol: /^https?$/ })
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === "https:" || LOOPBACK_HOSTS.has(url.hostname);
  });
const canvasSchema = z.string().regex(CANVAS_PATTERN);
const tokenSchema = z.string().min(1).max(MAX_TOKEN_LENGTH).regex(TOKEN_PATTERN);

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

/** Parses the three EVENT_STORMING_ variables. Throws a ConfigError on the first bad one. */
export function parseConfig(env: Env): Config {
  const url = read(env, "EVENT_STORMING_URL", urlSchema, false) ?? DEFAULT_URL;
  const canvas = read(env, "EVENT_STORMING_CANVAS", canvasSchema, true) as string;
  const token = read(env, "EVENT_STORMING_TOKEN", tokenSchema, true) as string;
  return { url: url.replace(/\/+$/, ""), canvas, token };
}
