// 0000197 REQ-004: get_board_image returns the board picture as MCP image content (ADR-0203).
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_IMAGE_SIDE, imageQuery } from "../src/tools/image";
import { resultText, startHarness, type Harness } from "./harness";

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

describe("0000197 REQ-004 AC-2: the image query", () => {
  it("asks for a PNG of the whole board sized for a model's context by default", () => {
    expect(imageQuery({})).toBe(`/image?format=png&maxSide=${DEFAULT_IMAGE_SIDE}&area=board`);
  });

  it("passes the area, the ids, the include list, and the largest side", () => {
    const id = "6a1f0c3e-1d2b-4c5d-8e9f-0a1b2c3d4e5f";
    expect(imageQuery({ area: "frame", id: "f1", max_size: 800 })).toBe("/image?format=png&maxSide=800&area=frame&id=f1");
    expect(imageQuery({ area: "stickies", ids: [id, id], include: ["pivotal", "lanes"] })).toBe(
      `/image?format=png&maxSide=${DEFAULT_IMAGE_SIDE}&area=stickies&ids=${id}%2C${id}&include=pivotal%2Clanes`,
    );
  });
});

describe("0000197 REQ-004 AC-1 and AC-3: get_board_image on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("returns a PNG image and a text line with its size, for a viewer token", async () => {
    const canvas = h.fresh("image-tool");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const first = await editor.call("add_sticky", { text: "Order placed", x: 0, y: 0 });
    expect(first.isError).toBeFalsy();
    await editor.call("add_sticky", { text: "Payment taken", x: 200, y: 0, pivotal: true });

    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const tools = await viewer.client.listTools();
    const tool = tools.tools.find((entry) => entry.name === "get_board_image");
    expect(tool?.annotations?.readOnlyHint).toBe(true);
    expect(tool?.description).toContain("dashed dark grey line");

    const result = (await viewer.call("get_board_image", { max_size: 300 })) as CallToolResult;
    expect(result.isError).toBeFalsy();
    const image = result.content[0];
    expect(image?.type).toBe("image");
    if (image?.type !== "image") return;
    expect(image.mimeType).toBe("image/png");
    const bytes = Buffer.from(image.data, "base64");
    expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    const size = JSON.parse(result.content[1]?.type === "text" ? result.content[1].text : "{}") as { area: string; width: number; height: number };
    expect(size.area).toBe("board");
    expect(Math.max(size.width, size.height)).toBe(300);
    expect(bytes.readUInt32BE(16)).toBe(size.width);
  });

  it("returns a tool error for a missing id or a frame the board lacks", async () => {
    const canvas = h.fresh("image-tool-errors");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const missing = await mcp.call("get_board_image", { area: "frame" });
    expect(missing.isError).toBe(true);
    expect(resultText(missing)).toBe("400 id-required");
    const unknown = await mcp.call("get_board_image", { area: "frame", id: "no-such-frame" });
    expect(unknown.isError).toBe(true);
    expect(resultText(unknown)).toBe("404 frame-not-found");
  });
});
