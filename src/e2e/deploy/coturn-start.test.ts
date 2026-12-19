// 0000042 REQ-001: coturn starts from an empty configuration file (ADR-0057).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

const FILES = ["docker-compose.yml", "deploy/coturn/compose.production.yml"];

/** The list items of the coturn `command:` block, as written in the file. */
function coturnCommand(file: string): string[] {
  const text = readFileSync(path.join(repoRoot, file), "utf8");
  const lines = text.split("\n");
  const service = lines.findIndex((line) => /^ {2}coturn:\s*$/.test(line));
  expect(service, `${file} has a coturn service`).toBeGreaterThanOrEqual(0);
  const command = lines.findIndex((line, index) => index > service && /^ {4}command:\s*$/.test(line));
  expect(command, `${file} has a coturn command`).toBeGreaterThan(service);
  const items: string[] = [];
  for (const line of lines.slice(command + 1)) {
    const item = /^ {6}- (.*)$/.exec(line);
    if (item) {
      items.push(item[1].trim());
    } else if (!/^\s*#/.test(line)) {
      break;
    }
  }
  return items;
}

describe("0000042 REQ-001 coturn start argument", () => {
  it.each(FILES)("AC-1: %s starts coturn with -c /dev/null and without -n", (file) => {
    const command = coturnCommand(file);
    expect(command).not.toContain("-n");
    expect(command.slice(0, 2)).toEqual(["-c", "/dev/null"]);
    expect(command).toContain("--log-file=stdout");
  });

  it.each(FILES)("0000137 AC-1: %s pins one release and uses no option that it dropped (ADR-0153)", (file) => {
    const images = [...readFileSync(path.join(repoRoot, file), "utf8").matchAll(/image: (coturn\/\S+)/g)].map((m) => m[1]);
    expect(new Set([...images, "coturn/coturn:4.19.2"])).toEqual(new Set(["coturn/coturn:4.19.2"]));
    expect(coturnCommand(file)).not.toContain("--no-dtls");
    expect(coturnCommand(file)).not.toContain("--no-cli");
  });
});
