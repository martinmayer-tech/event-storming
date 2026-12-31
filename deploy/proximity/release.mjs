#!/usr/bin/env node
// Finds releases of the proximity service on its main branch (ADR-0221).
//   node deploy/proximity/release.mjs newest [--github-output]
//   node deploy/proximity/release.mjs of <contract minor, such as 1.1>
// A release is the first commit on main where `version` in product.yml changes. The proximity repository makes no
// tags. A release counts only after the push run of its "App CI" on main succeeded. Its contract is `info.version`
// in contract/openapi.yaml at that commit. A release before 0.89.0 names no contract, so the search stops there.
// `newest` prints the newest release whose contract has the major version of proximity.contract.json, and a newer
// major release if one exists. `of` prints the first release of a contract minor, the oldest service that speaks it.
// It reads the public GitHub API, with GITHUB_TOKEN or GH_TOKEN when set. It writes nothing but its output.
import console from "node:console";
import process from "node:process";
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";

export const REPO = "martinmayer-tech/proximity-chat-whiteboard";

/**
 * Groups the commits that touched product.yml, newest first, into releases, newest first. Each release is the oldest
 * commit of a run of one version, since that commit changed the version.
 * @param {{ sha: string, version: string }[]} commits
 * @returns {{ sha: string, version: string }[]}
 */
export function releasesOf(commits) {
  const releases = [];
  for (const commit of commits) {
    const last = releases.at(-1);
    if (last && last.version === commit.version) last.sha = commit.sha;
    else releases.push({ ...commit });
  }
  return releases;
}

/** The major and minor numbers of a version such as 1.1.0. */
export function parts(version) {
  const [major, minor] = String(version).split(".").map(Number);
  return { major, minor };
}

/**
 * Picks, from releases newest first that hold `contract` and `passed`, the newest of the major version, and the
 * newest of a higher major version.
 * @param {{ sha: string, version: string, contract: string | null, passed: boolean }[]} releases
 * @param {number} major
 */
export function pickNewest(releases, major) {
  const usable = releases.filter((release) => release.passed && release.contract !== null);
  return {
    newest: usable.find((release) => parts(release.contract).major === major) ?? null,
    newerMajor: usable.find((release) => parts(release.contract).major > major) ?? null,
  };
}

/** Picks the first release, the oldest, of a contract's major and minor, from releases newest first. */
export function pickFirstOf(releases, contract) {
  const want = parts(contract);
  const matches = releases.filter((release) => release.passed && release.contract !== null)
    .filter((release) => parts(release.contract).major === want.major && parts(release.contract).minor === want.minor);
  return matches.at(-1) ?? null;
}

async function api(route) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const response = await globalThis.fetch(`https://api.github.com/repos/${REPO}/${route}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${route}`);
  return response.json();
}

async function fileAt(sha, file) {
  const response = await globalThis.fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/${file}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`raw.githubusercontent.com answered ${response.status} for ${file} at ${sha}`);
  return response.text();
}

const versionIn = (text) => text?.match(/^version:\s*"?([0-9]+\.[0-9]+\.[0-9]+)"?/m)?.[1] ?? null;
const contractIn = (text) => text?.match(/^info:\s*\n(?:[ \t]+.*\n)*?[ \t]+version:\s*"?([0-9]+\.[0-9]+\.[0-9]+)"?/m)?.[1] ?? null;

/** Reads the releases of main, newest first, until the first one without a contract. */
export async function readReleases() {
  const commits = [];
  for (let page = 1; page <= 5; page += 1) {
    const batch = await api(`commits?sha=main&path=product.yml&per_page=100&page=${page}`);
    for (const { sha } of batch) commits.push({ sha, version: versionIn(await fileAt(sha, "product.yml")) ?? "" });
    if (batch.length < 100) break;
    // One release before the contract is enough to end the search.
    if (commits.some((commit) => commit.version !== "" && parts(commit.version).minor < 89 && parts(commit.version).major === 0)) break;
  }
  const releases = [];
  for (const release of releasesOf(commits)) {
    const contract = contractIn(await fileAt(release.sha, "contract/openapi.yaml"));
    if (contract === null) break;
    const runs = await api(`actions/runs?head_sha=${release.sha}&event=push&branch=main&per_page=50`);
    const passed = runs.workflow_runs.some((run) => run.name === "App CI" && run.conclusion === "success");
    releases.push({ ...release, contract, passed });
  }
  return releases;
}

function rangeMajor() {
  const root = path.resolve(import.meta.dirname, "../..");
  return JSON.parse(readFileSync(path.join(root, "proximity.contract.json"), "utf8")).major;
}

async function main() {
  const [command, argument] = process.argv.slice(2);
  const releases = await readReleases();
  if (command === "newest") {
    const major = rangeMajor();
    const { newest, newerMajor } = pickNewest(releases, major);
    console.log(JSON.stringify({ newest, newerMajor }));
    if (process.argv.includes("--github-output") && process.env.GITHUB_OUTPUT) {
      appendFileSync(process.env.GITHUB_OUTPUT, `sha=${newest?.sha ?? ""}\nversion=${newest?.version ?? ""}\ncontract=${newest?.contract ?? ""}\nnewer_major=${newerMajor ? `${newerMajor.version} (contract ${newerMajor.contract}, ${newerMajor.sha})` : ""}\n`);
    }
    if (!newest) {
      console.error(`No release of the proximity service with a passed App CI speaks contract ${major}.x.`);
      process.exit(1);
    }
    return;
  }
  if (command === "of" && argument) {
    const first = pickFirstOf(releases, argument);
    if (!first) {
      console.error(`No release of the proximity service with a passed App CI speaks contract ${argument}.`);
      process.exit(1);
    }
    console.log(JSON.stringify(first));
    return;
  }
  console.error("Usage: release.mjs newest [--github-output] | release.mjs of <contract>");
  process.exit(2);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(`release.mjs: ${error.message}`);
    process.exit(2);
  });
}
