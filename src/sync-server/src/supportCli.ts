// Lets support list, approve, and decline requests about Owners (0000160). On the server:
//   deploy/server/support.sh list
//   deploy/server/support.sh approve <id> [note]
//   deploy/server/support.sh decline <id> [note]
import { pathToFileURL } from "node:url";
import pg from "pg";
import { createPostgresAccessStore } from "./access";
import { createPostgresAgentTokenStore } from "./agentTokens";
import { UUID_PATTERN } from "./api";
import { createSmtpMailer, parseMailConfig } from "./mailer";
import { decideSupportRequest, SupportError, type SupportDeps } from "./support";
import { createPostgresSupportRequestStore, type SupportRequest } from "./supportRequests";
import { personLabel } from "./team";
import { parseTeamConfig } from "./teamConfig";

const USAGE = "Usage: support list | approve <id> [note] | decline <id> [note]";

async function describe(deps: SupportDeps, request: SupportRequest): Promise<string> {
  const name = async (id: string | null) => {
    if (id === null) return "nobody";
    const person = await deps.directory.get(id);
    return person ? personLabel(person) : id;
  };
  return [
    `${request.id}  ${request.kind}  ${request.status}  ${request.createdAt.toISOString()}`,
    `  Asked by: ${await name(request.requester)}`,
    `  About: ${await name(request.target)}`,
    ...(request.role ? [`  New role: ${request.role}`] : []),
    ...(request.kind === "remove-owner" ? [`  Takes over the boards: ${await name(request.inheritor)}`] : []),
    `  Reasons: ${request.reasons}`,
  ].join("\n");
}

/** Runs one support command. Returns the exit code. Writes the answer through `out`. */
export async function runSupportCommand(
  args: readonly string[],
  deps: SupportDeps,
  out: (line: string) => void,
): Promise<number> {
  const [command, id, ...rest] = args;
  if (command === "list" && id === undefined) {
    const requests = await deps.store.list("pending");
    if (requests.length === 0) out("No request waits for support.");
    for (const request of requests) out(await describe(deps, request));
    return 0;
  }
  if ((command !== "approve" && command !== "decline") || id === undefined || !UUID_PATTERN.test(id)) {
    out(USAGE);
    return 2;
  }
  const note = rest.join(" ").trim() || null;
  try {
    const { request, mailSent } = await decideSupportRequest(deps, id.toLowerCase(), command, note);
    out(`The request ${request.id} is ${request.status}.`);
    out(mailSent ? "The person who asked got an email." : "No email went to the person who asked.");
    return 0;
  } catch (error) {
    if (error instanceof SupportError) {
      out(`Nothing changed: ${error.code}.`);
      return 1;
    }
    throw error;
  }
}

async function main(): Promise<number> {
  const env = process.env;
  const issuer = env.OIDC_ISSUER?.trim();
  const databaseUrl = env.DATABASE_URL;
  const origins = (env.ALLOWED_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean);
  const directory = issuer ? parseTeamConfig(env, issuer, origins) : undefined;
  if (!databaseUrl || !directory) {
    process.stderr.write("The support script needs DATABASE_URL, OIDC_ISSUER, and TEAM_CLIENT_SECRET.\n");
    return 2;
  }
  // The script logs to stderr, so its answer on stdout stays readable.
  const log = (event: Record<string, unknown>) => process.stderr.write(`${JSON.stringify(event)}\n`);
  const mail = parseMailConfig(env);
  const pool = new pg.Pool({ connectionString: databaseUrl });
  try {
    return await runSupportCommand(
      process.argv.slice(2),
      {
        store: createPostgresSupportRequestStore({ pool, log }),
        directory,
        accessStore: createPostgresAccessStore({ pool, log }),
        agentTokens: createPostgresAgentTokenStore({ pool, log }),
        ...(mail ? { mailer: createSmtpMailer(mail, log) } : {}),
        log,
      },
      (line) => process.stdout.write(`${line}\n`),
    );
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
