#!/usr/bin/env node
// Resets the session branch to the base after a squash (0000021 ADR-0021, extends ADR-0016).
//
// Usage: node branch-reset.mjs <branch> [--remote origin] [--base main]
//
// Run it after the PR close run ends, where the host allows one push branch only.
//   1. Refuse a dirty working tree: exit 2, with nothing fetched or pushed.
//   2. git fetch --prune {remote}
//   3. git checkout -B {branch} {remote}/{base}
//   4. git ls-remote --heads {remote} {branch}
//      - found:   git push --force-with-lease {remote} {branch}   prints "branch-reset: lease"
//      - missing: git push -u {remote} {branch}                    prints "branch-reset: upstream"
//   5. If the lease push fails, run ls-remote again. A branch deleted since step 4
//      gets the push with -u. A branch that still exists exits 2 (0000021 ADR-0032).
// A failed git call exits 2 with one stderr line. The script keeps no state.

import { execFileSync } from 'node:child_process';

function refuse(message) {
  process.stderr.write(`branch-reset: ${message}\n`);
  process.exit(2);
}

const args = process.argv.slice(2);
const branch = args[0];
if (!branch || branch.startsWith('-')) refuse('usage: branch-reset.mjs <branch> [--remote origin] [--base main]');
let remote = 'origin';
let base = 'main';
for (let i = 1; i < args.length; i++) {
  if (args[i] === '--remote' && args[i + 1]) remote = args[++i];
  else if (args[i] === '--base' && args[i + 1]) base = args[++i];
  else refuse(`unknown argument ${args[i]}`);
}
for (const name of [branch, remote, base]) {
  if (!/^[\w./-]+$/.test(name)) refuse(`${name} is not a plain branch or remote name`);
}

function tryGit(...gitArgs) {
  try {
    return { ok: true, out: execFileSync('git', gitArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() };
  } catch (err) {
    return { ok: false, detail: String(err.stderr || err.message).trim().split('\n').pop() };
  }
}

function git(...gitArgs) {
  const result = tryGit(...gitArgs);
  return result.ok ? result.out : refuse(`git ${gitArgs[0]} failed: ${result.detail}`);
}

function pushUpstream() {
  git('push', '-q', '-u', remote, branch);
  process.stdout.write(`branch-reset: upstream (${remote}/${branch} created at ${remote}/${base})\n`);
}

if (git('status', '--porcelain', '--untracked-files=no') !== '') {
  refuse('the working tree holds uncommitted changes. Commit or discard them first');
}

git('fetch', '--prune', remote);
git('checkout', '-q', '-B', branch, `${remote}/${base}`);
const found = git('ls-remote', '--heads', remote, branch) !== '';
if (!found) {
  pushUpstream();
} else {
  const lease = tryGit('push', '-q', '--force-with-lease', remote, branch);
  if (lease.ok) {
    process.stdout.write(`branch-reset: lease (${remote}/${branch} now at ${remote}/${base})\n`);
  } else if (git('ls-remote', '--heads', remote, branch) === '') {
    // The cleanup job deleted the branch after the check (0000021, ADR-0032).
    pushUpstream();
  } else {
    refuse(`git push failed: ${lease.detail}`);
  }
}
