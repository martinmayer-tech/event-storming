// jsdom draws no 2D canvas and logs an error on each try. A page canvas here gives no context, quietly.
// Files that run in Node have no page canvas, so they skip this.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
}
