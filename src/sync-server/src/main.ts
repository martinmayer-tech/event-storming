import { createTokenVerifier } from "./auth";
import { createSmtpMailer, MailConfigError, parseMailConfig } from "./mailer";
import { parseTeamConfig, TeamConfigError } from "./teamConfig";
import { createProximityClient, parseProximityConfig, ProximityConfigError, type ProximityConfig } from "./proximity";
import { createSyncServer, parseAllowedOrigins } from "./index";

const portSetting = String(process.env.PORT ?? 1234);
const databaseUrl = process.env.DATABASE_URL;
const memoryOnly = process.env.SYNC_STORAGE === "memory";
const issuer = process.env.OIDC_ISSUER?.trim();
const audience = process.env.OIDC_AUDIENCE?.trim() || "sync-server";
const jwksUrl = process.env.OIDC_JWKS_URL?.trim() || undefined;
const allowedOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS);

function fail(event: Record<string, unknown>): never {
  process.stderr.write(`${JSON.stringify(event)}\n`);
  process.exit(1);
}

if (!issuer) {
  fail({ event: "auth-config-missing", reason: "OIDC_ISSUER is not set" });
}

if (allowedOrigins.length === 0) {
  // The server never starts open to every origin (ADR-0015).
  fail({ event: "origin-config-missing", reason: "ALLOWED_ORIGINS is not set" });
}

// Required settings come before the optional proximity settings (ADR-0115).
if (!databaseUrl && !memoryOnly) {
  fail({ event: "storage-unavailable", reason: "DATABASE_URL is not set" });
}

// PORT has a default, so it comes after the required settings (ADR-0121).
if (!/^[0-9]{1,5}$/.test(portSetting) || Number(portSetting) > 65535) {
  fail({ event: "port-config-invalid", reason: "PORT must be an integer from 0 to 65535" });
}
const port = Number(portSetting);

let proximityConfig: ProximityConfig | undefined;
try {
  // All five settings or none. With none, the server starts without voice and chat (ADR-0213).
  proximityConfig = parseProximityConfig(process.env);
} catch (error) {
  // The message names the variable and never holds the secret.
  if (error instanceof ProximityConfigError) fail({ event: "proximity-config-invalid", reason: error.message });
  throw error;
}

let teamDirectory;
try {
  teamDirectory = parseTeamConfig(process.env, issuer, allowedOrigins);
} catch (error) {
  // The message names the variable and never holds the secret.
  if (error instanceof TeamConfigError) fail({ event: "team-config-invalid", reason: error.message });
  throw error;
}

let mailer;
try {
  const mail = parseMailConfig(process.env);
  // The server logs each send itself, and never the password (ADR-0175).
  if (mail) mailer = createSmtpMailer(mail, (event) => console.log(JSON.stringify(event)));
} catch (error) {
  if (error instanceof MailConfigError) fail({ event: "mail-config-invalid", reason: error.message });
  throw error;
}

// Requests to remove an Owner or change their role go here (0000160).
const supportEmail = process.env.SUPPORT_EMAIL?.trim() || undefined;
if (supportEmail && !/^[^\s@<>"]+@[^\s@<>"]+$/.test(supportEmail)) {
  fail({ event: "support-config-invalid", reason: "SUPPORT_EMAIL is not an email address" });
}

const server = await createSyncServer({
  port,
  host: "0.0.0.0",
  databaseUrl: memoryOnly ? undefined : databaseUrl,
  auth: { verifier: createTokenVerifier({ issuer, audience, jwksUrl }) },
  allowedOrigins,
  ...(proximityConfig
    ? { proximity: createProximityClient({ config: proximityConfig, log: (event) => console.log(JSON.stringify(event)) }) }
    : {}),
  ...(teamDirectory ? { teamDirectory } : {}),
  ...(mailer ? { mailer } : {}),
  ...(supportEmail ? { supportEmail } : {}),
}).catch((error: unknown) => {
  // Report the code only: the error message can hold the connection string.
  const { code, syscall } = (error ?? {}) as { code?: unknown; syscall?: unknown };
  const event = syscall === "listen" ? "listen-failed" : "storage-unavailable";
  return fail({ event, code: typeof code === "string" ? code : "unknown" });
});
process.stdout.write(
  `${JSON.stringify({ event: "listening", port: server.port, storage: memoryOnly || !databaseUrl ? "memory" : "postgres" })}\n`,
);

let stopping = false;
const shutdown = async (): Promise<void> => {
  if (stopping) return;
  stopping = true;
  try {
    await server.stop();
    process.exit(0);
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ event: "shutdown-failed", error: String(error) })}\n`);
    process.exit(1);
  }
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
