/**
 * The texture cache of the stored board images (ADR-0252). Each file loads once with the bearer token, and
 * a picture wider or taller than 2,048 pixels draws from a copy scaled down to that size, so one large
 * image can't fill the GPU memory of a phone.
 */
import { CanvasSource, Texture } from "pixi.js";
import type { BoardImages } from "./itemLayer";

/** The longest side a board texture takes. */
export const MAX_TEXTURE_SIDE = 2048;

/** The size a picture draws at: its own, or scaled down so its longest side is MAX_TEXTURE_SIDE. */
export function textureSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_TEXTURE_SIDE / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Draws a blob onto a canvas at most MAX_TEXTURE_SIDE on its longest side. */
async function decode(blob: Blob): Promise<HTMLCanvasElement | OffscreenCanvas> {
  const bitmap = await createImageBitmap(blob);
  try {
    const size = textureSize(bitmap.width, bitmap.height);
    const canvas = typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), size) : new OffscreenCanvas(size.width, size.height);
    const context = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!context) throw new Error("no 2D context");
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    return canvas;
  } finally {
    bitmap.close();
  }
}

export function createBoardImages(read: (fileId: string) => Promise<Blob>, options: { decode?: (blob: Blob) => Promise<unknown> } = {}): BoardImages & { dispose(): void } {
  const textures = new Map<string, Texture>();
  const started = new Set<string>();
  const listeners = new Set<(fileId: string) => void>();
  const toCanvas = options.decode ?? decode;
  let disposed = false;
  return {
    get: (fileId) => textures.get(fileId) ?? null,
    load(fileId) {
      if (started.has(fileId)) return;
      started.add(fileId);
      void read(fileId)
        .then(toCanvas)
        .then((canvas) => {
          if (disposed) return;
          const source = new CanvasSource({ resource: canvas as HTMLCanvasElement });
          textures.set(fileId, new Texture({ source }));
          for (const listener of [...listeners]) listener(fileId);
        })
        // A picture that fails stays a pale frame with its name. The next page load tries again.
        .catch(() => undefined);
    },
    onLoad(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      disposed = true;
      for (const texture of textures.values()) texture.destroy(true);
      textures.clear();
      listeners.clear();
    },
  };
}
