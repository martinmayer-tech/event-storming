/**
 * The product version and the commit that the build baked into the page (0000213, ADR-0215). vite.config.ts
 * reads them from product.yml and APP_COMMIT, or git.
 */
export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || "unknown";
export const APP_COMMIT: string = import.meta.env.VITE_APP_COMMIT || "";

/** The product name, as product.yml names it. */
export const PRODUCT_NAME = "Event Storming Canvas";

/** The version line, such as "Event Storming Canvas 0.59.0 (a56ac99)". A build with no commit leaves it out. */
export function versionText(version = APP_VERSION, commit = APP_COMMIT): string {
  return commit === "" ? `${PRODUCT_NAME} ${version}` : `${PRODUCT_NAME} ${version} (${commit})`;
}
