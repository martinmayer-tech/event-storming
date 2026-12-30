import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = new URL("..", import.meta.url).pathname;

/** Each `env.NAME` or `env["NAME"]` read in the sync-server source. */
function namesReadInSource(): string[] {
  const names = new Set<string>();
  const files = readdirSync(join(root, "src"), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
  for (const file of files) {
    const text = readFileSync(join(root, "src", file), "utf8");
    for (const match of text.matchAll(/\benv(?:\.([A-Z][A-Z0-9_]*)|\[["']([A-Z][A-Z0-9_]*)["']\])/g)) {
      names.add((match[1] ?? match[2]) as string);
    }
  }
  return [...names].sort();
}

/** The variable names in one text: words in capitals with an underscore, and PORT. */
function variableNames(text: string): string[] {
  return [...new Set(text.match(/\b(?:[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+|PORT)\b/g) ?? [])].sort();
}

/** The description of the manifest's Environment contract input. */
function manifestEnvironment(): string {
  const manifest = readFileSync(join(root, "component.yml"), "utf8");
  const match = manifest.match(/- name: "Environment"\n\s+type: "[a-z]+"\n\s+description: "([^"\n]*)"/);
  if (!match) throw new Error("component.yml has no Environment input");
  return match[1] as string;
}

/** The first column of the Environment table in the interface contract. */
function contractTableNames(): string[] {
  const contract = readFileSync(join(root, "docs", "interface-contract.md"), "utf8");
  const section = contract.split("## Environment\n")[1]?.trimStart().split("\n\n")[0] ?? "";
  return section
    .split("\n")
    .map((line) => line.match(/^\| `([A-Z][A-Z0-9_]*)` \|/)?.[1])
    .filter((name): name is string => name !== undefined)
    .sort();
}

describe("0000048 REQ-001 sync-server configuration in its manifest (ADR-0064)", () => {
  it("reads the twenty-four settings the docs name", () => {
    expect(namesReadInSource()).toEqual([
      "ALLOWED_ORIGINS",
      "APP_COMMIT",
      "DATABASE_URL",
      "KEYCLOAK_URL",
      "OIDC_AUDIENCE",
      "OIDC_ISSUER",
      "OIDC_JWKS_URL",
      "PORT",
      "PROXIMITY_CLIENT_ID",
      "PROXIMITY_CLIENT_SECRET",
      "PROXIMITY_PUBLIC_URL",
      "PROXIMITY_TOKEN_URL",
      "PROXIMITY_URL",
      "SMTP_FROM",
      "SMTP_HOST",
      "SMTP_PASSWORD",
      "SMTP_PORT",
      "SMTP_STARTTLS",
      "SMTP_USER",
      "SUPPORT_EMAIL",
      "SYNC_STORAGE",
      "TEAM_APP_CLIENT_ID",
      "TEAM_CLIENT_ID",
      "TEAM_CLIENT_SECRET",
    ]);
  });

  it("AC-1: the manifest Environment input names every setting the code reads, and no other", () => {
    expect(variableNames(manifestEnvironment())).toEqual(namesReadInSource());
  });

  it("AC-2: the interface contract Environment table lists the same settings", () => {
    expect(contractTableNames()).toEqual(namesReadInSource());
  });
});
