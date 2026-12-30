import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

/**
 * The product version and the commit that the build bakes into the page (0000213, ADR-0215). The version
 * comes from `product.yml`. The commit comes from APP_COMMIT, which a Docker build passes in, since the
 * image holds no git. Without it, a build in a git checkout asks git.
 */
export function buildVersion(
  env: NodeJS.ProcessEnv = process.env,
  productFile: string | URL = new URL("../../product.yml", import.meta.url),
  git: () => string = () => execFileSync("git", ["rev-parse", "--short=7", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
): { product: string; commit: string | null } {
  let product = "unknown";
  try {
    product = /^version:\s*"?([0-9A-Za-z.+-]+)"?\s*$/m.exec(readFileSync(productFile, "utf8"))?.[1] ?? "unknown";
  } catch {
    // A build outside the repository reads as unknown.
  }
  let commit = (env.APP_COMMIT ?? "").trim().toLowerCase();
  if (commit === "") {
    try {
      commit = git().trim().toLowerCase();
    } catch {
      commit = "";
    }
  }
  return { product, commit: /^[0-9a-f]{7,40}$/.test(commit) ? commit.slice(0, 7) : null };
}
