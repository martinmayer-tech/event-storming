// 0000213 REQ-006 (ADR-0215): the page shows the product version and commit of its build.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { buildVersion } from "../version";
import { APP_VERSION, versionText } from "../src/appVersion";
import { BoardMenu } from "../src/BoardMenu";
import type { CanvasListApi } from "../src/canvasListApi";
import { HomePage } from "../src/HomePage";

afterEach(cleanup);

// Vitest runs in src/canvas-web.
const FILE = resolve(process.cwd(), "../../product.yml");

const PRODUCT = /^version:\s*"([^"]+)"/m.exec(readFileSync(FILE, "utf8"))?.[1];

describe("0000213 REQ-006 the version of the page", () => {
  it("the build reads product.yml, and the commit from APP_COMMIT, else git", () => {
    expect(buildVersion({ APP_COMMIT: "A56AC99A37" }, FILE, () => "ffffff0")).toEqual({ product: PRODUCT, commit: "a56ac99" });
    expect(buildVersion({}, FILE, () => "0b1c2d3\n")).toEqual({ product: PRODUCT, commit: "0b1c2d3" });
    expect(
      buildVersion({}, FILE, () => {
        throw new Error("no git");
      }),
    ).toEqual({ product: PRODUCT, commit: null });
    expect(buildVersion({}, "/nowhere/product.yml", () => "zzz").product).toBe("unknown");
  });

  it("bakes the product version into the page, and names the commit when it has one", () => {
    expect(APP_VERSION).toBe(PRODUCT);
    expect(versionText("0.59.0", "a56ac99")).toBe("Event Storming Canvas 0.59.0 (a56ac99)");
    expect(versionText("0.59.0", "")).toBe("Event Storming Canvas 0.59.0");
  });

  it("AC-1: the board menu shows the version one click from the board", () => {
    render(<BoardMenu doc={new Y.Doc()} canvasId="c1" readOnly />);
    expect(screen.queryByText(versionText())).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Your menu/ }));
    expect(screen.getByText(versionText()).textContent).toMatch(new RegExp(`^Event Storming Canvas ${PRODUCT}`));
  });

  it("AC-1: the home page shows the version at its foot", async () => {
    const api: CanvasListApi = { list: async () => [], create: async () => undefined } as unknown as CanvasListApi;
    render(<HomePage api={api} />);
    expect(screen.getByRole("contentinfo").textContent).toBe(versionText());
  });
});
