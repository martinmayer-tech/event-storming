#!/usr/bin/env node
// Moves the app to a newer proximity SDK of the same major contract (ADR-0221). The workflow "Proximity SDK bump"
// builds the SDK at the release, then runs this, then updates the lockfile.
//   node deploy/proximity/bump-sdk.mjs --tgz <file> --version <product version> --contract <contract> [--pin <commit>]
// --pin moves the pin and the range's minimum to the first release of the SDK's contract minor. The workflow passes
// it only when the SDK needs a newer minor than the range allows, since a service must speak what the SDK calls.
// The patch version of canvas-web goes up, and product.yml and docs/about.md follow it.
import console from "node:console";
import process from "node:process";
import { copyFileSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "../..");
const file = (name) => path.join(root, name);
const read = (name) => readFileSync(file(name), "utf8");
function edit(name, change) {
  const before = read(name);
  const after = change(before);
  if (after === before) throw new Error(`${name} did not change`);
  writeFileSync(file(name), after);
}

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => (index % 2 === 0 ? [...pairs, [value.replace(/^--/, ""), all[index + 1]]] : pairs), []));
const semver = /^\d+\.\d+\.\d+$/;
if (!args.tgz || !semver.test(args.version ?? "") || !semver.test(args.contract ?? "") || (args.pin && !/^[0-9a-f]{40}$/.test(args.pin))) {
  console.error("Usage: bump-sdk.mjs --tgz <file> --version <x.y.z> --contract <x.y.z> [--pin <40-hex commit>]");
  process.exit(2);
}

const old = readdirSync(file("vendor")).find((name) => /^proximity-client-.*\.tgz$/.test(name));
const fresh = `proximity-client-${args.version}.tgz`;
if (old) rmSync(file(`vendor/${old}`));
copyFileSync(path.resolve(args.tgz), file(`vendor/${fresh}`));
edit("src/canvas-web/package.json", (text) => text.replace(/vendor\/proximity-client-[0-9.]+\.tgz/, `vendor/${fresh}`));
edit("src/canvas-web/docs/dependencies.md", (text) => text.replace(/The file holds [0-9.]+, of contract [0-9.]+,/, `The file holds ${args.version}, of contract ${args.contract},`));

if (args.pin) {
  const was = read("docker-compose.yml").match(/proximity-chat-whiteboard\.git#([0-9a-f]{40})/)?.[1];
  if (!was) throw new Error("docker-compose.yml pins no commit");
  for (const name of ["docker-compose.yml", "deploy/server/README.md"]) edit(name, (text) => text.replaceAll(was, args.pin));
  const [major, minor] = args.contract.split(".");
  edit("proximity.contract.json", (text) => text.replace(/"minimum": "[0-9.]+"/, `"minimum": "${major}.${minor}.0"`));
}

edit("src/canvas-web/component.yml", (text) => text.replace(/^version: "(\d+)\.(\d+)\.(\d+)"$/m, (_, a, b, c) => `version: "${a}.${b}.${Number(c) + 1}"`));
const product = execFileSync("node", ["ravintio-north-star/scripts/product-version.mjs"], { cwd: root, encoding: "utf8" }).trim();
const was = read("product.yml").match(/^version: "([^"]+)"$/m)?.[1];
if (was !== product) {
  edit("product.yml", (text) => text.replace(/^version: "[^"]+"$/m, `version: "${product}"`));
  edit("docs/about.md", (text) => text.replace(/^\| Version \| `[^`]+` \|$/m, `| Version | \`${product}\` |`));
}
console.log(JSON.stringify({ sdk: fresh, product, pin: args.pin ?? null }));
