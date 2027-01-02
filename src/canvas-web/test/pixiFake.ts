/** A stand-in for the PixiJS classes the board scene uses, for tests that run the real scene in jsdom. */
export function createPixiFake() {
  class FakePoint {
    x = 0;
    y = 0;
    set(x: number, y = x): void {
      this.x = x;
      this.y = y;
    }
  }
  class FakeContainer {
    children: FakeContainer[] = [];
    position = new FakePoint();
    scale = new FakePoint();
    pivot = new FakePoint();
    anchor = new FakePoint();
    visible = true;
    angle = 0;
    rotation = 0;
    eventMode = "auto";
    cursor = "";
    hitArea: unknown = null;
    interactiveChildren = true;
    zIndex = 0;
    sortableChildren = false;
    label = "";
    handlers = new Map<string, Array<(event: unknown) => void>>();
    constructor(options: Partial<{ x: number; y: number }> = {}) {
      this.position.set(options.x ?? 0, options.y ?? 0);
    }
    get x(): number {
      return this.position.x;
    }
    get y(): number {
      return this.position.y;
    }
    parent: FakeContainer | null = null;
    addChild(...children: FakeContainer[]): void {
      this.children.push(...children);
      for (const child of children) child.parent = this;
    }
    addChildAt(child: FakeContainer, index: number): void {
      this.children = this.children.filter((entry) => entry !== child);
      this.children.splice(index, 0, child);
      child.parent = this;
    }
    removeChildren(): FakeContainer[] {
      const removed = this.children;
      this.children = [];
      for (const child of removed) child.parent = null;
      return removed;
    }
    removeChild(child: FakeContainer): void {
      this.children = this.children.filter((entry) => entry !== child);
      child.parent = null;
    }
    on(name: string, handler: (event: unknown) => void): this {
      this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
      return this;
    }
    off(name: string, handler: (event: unknown) => void): this {
      this.handlers.set(
        name,
        (this.handlers.get(name) ?? []).filter((entry) => entry !== handler),
      );
      return this;
    }
    emit(name: string, event: unknown): void {
      for (const handler of this.handlers.get(name) ?? []) {
        handler(event);
      }
    }
    toLocal(point: { x: number; y: number }): { x: number; y: number } {
      return point;
    }
    destroy(): void {}
  }
  /** A shared path, as PixiJS's GraphicsContext. It keeps its stroke styles, so a test can read the edge. */
  class FakeGraphicsContext {
    strokes: unknown[] = [];
    /** How many times the path was cleared and drawn again, so a test can count redraws. */
    clears = 0;
    /** The points of each moveTo and lineTo since the last clear. */
    points: Array<{ x: number; y: number }> = [];
    /** The rectangles and fill styles since the last clear, so a test can read a band or a strip. */
    rects: Array<{ x: number; y: number; width: number; height: number }> = [];
    fills: unknown[] = [];
    clear(): this {
      this.strokes = [];
      this.points = [];
      this.rects = [];
      this.fills = [];
      this.clears += 1;
      return this;
    }
    moveTo(x: number, y: number): this {
      this.points.push({ x, y });
      return this;
    }
    lineTo(x: number, y: number): this {
      this.points.push({ x, y });
      return this;
    }
    bezierCurveTo(_c1x: number, _c1y: number, _c2x: number, _c2y: number, x: number, y: number): this {
      this.points.push({ x, y });
      return this;
    }
    circle(): this {
      return this;
    }
    ellipse(): this {
      return this;
    }
    arc(): this {
      return this;
    }
    closePath(): this {
      return this;
    }
    roundRect(x = 0, y = 0, width = 0, height = 0): this {
      this.rects.push({ x, y, width, height });
      return this;
    }
    rect(x = 0, y = 0, width = 0, height = 0): this {
      this.rects.push({ x, y, width, height });
      return this;
    }
    poly(): this {
      return this;
    }
    fill(style?: unknown): this {
      this.fills.push(style);
      return this;
    }
    stroke(style?: unknown): this {
      this.strokes.push(style);
      return this;
    }
  }
  class FakeGraphics extends FakeContainer {
    context: FakeGraphicsContext;
    constructor(context?: FakeGraphicsContext) {
      super();
      this.context = context ?? new FakeGraphicsContext();
    }
    /** The stroke styles of the path the shape draws, so a test can read the edge. */
    get strokes(): unknown[] {
      return this.context.strokes;
    }
    clear(): this {
      this.context.clear();
      return this;
    }
    /** How many times the shape was cleared and drawn again. */
    get clears(): number {
      return this.context.clears;
    }
    get points(): Array<{ x: number; y: number }> {
      return this.context.points;
    }
    moveTo(x: number, y: number): this {
      this.context.moveTo(x, y);
      return this;
    }
    lineTo(x: number, y: number): this {
      this.context.lineTo(x, y);
      return this;
    }
    bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): this {
      this.context.bezierCurveTo(c1x, c1y, c2x, c2y, x, y);
      return this;
    }
    circle(): this {
      return this;
    }
    ellipse(): this {
      return this;
    }
    arc(): this {
      return this;
    }
    closePath(): this {
      return this;
    }
    rect(x = 0, y = 0, width = 0, height = 0): this {
      this.context.rect(x, y, width, height);
      return this;
    }
    roundRect(x = 0, y = 0, width = 0, height = 0): this {
      this.context.rect(x, y, width, height);
      return this;
    }
    poly(): this {
      return this;
    }
    fill(style?: unknown): this {
      this.context.fill(style);
      return this;
    }
    stroke(style?: unknown): this {
      this.context.stroke(style);
      return this;
    }
    get rects(): Array<{ x: number; y: number; width: number; height: number }> {
      return this.context.rects;
    }
    get fills(): unknown[] {
      return this.context.fills;
    }
  }
  class FakeCanvasSource {
    resource: unknown;
    constructor(options: { resource: unknown }) {
      this.resource = options.resource;
    }
  }
  class FakeTexture {
    source: FakeCanvasSource | null;
    frame: FakeRectangle | null;
    constructor(options: { source?: FakeCanvasSource; frame?: FakeRectangle } = {}) {
      this.source = options.source ?? null;
      this.frame = options.frame ?? null;
    }
  }
  class FakeSprite extends FakeContainer {
    texture: unknown;
    constructor(texture?: unknown) {
      super();
      this.texture = texture;
    }
  }
  class FakeRectangle {
    constructor(
      public x: number,
      public y: number,
      public width: number,
      public height: number,
    ) {}
  }
  class FakeMeshGeometry {
    batchMode = "auto";
    positions: Float32Array;
    uvs: Float32Array;
    indices: Uint32Array;
    constructor(options: { positions: Float32Array; uvs: Float32Array; indices: Uint32Array }) {
      this.positions = options.positions;
      this.uvs = options.uvs;
      this.indices = options.indices;
    }
  }
  class FakeMesh extends FakeContainer {
    texture: FakeTexture;
    geometry: FakeMeshGeometry;
    constructor(options: { texture: FakeTexture; geometry: FakeMeshGeometry }) {
      super();
      this.texture = options.texture;
      this.geometry = options.geometry;
    }
  }
  class FakeCircle {
    constructor(
      public x: number,
      public y: number,
      public radius: number,
    ) {}
  }
  class FakeText extends FakeContainer {
    width = 40;
    text: string;
    style: Record<string, unknown>;
    constructor(options: { text: string; style: Record<string, unknown> }) {
      super();
      this.text = options.text;
      this.style = { ...options.style };
    }
  }
  const apps: FakeApplication[] = [];
  class FakeApplication {
    stage = new FakeContainer();
    screen = { width: 800, height: 600 };
    canvas = document.createElement("canvas");
    renderer = {
      /** WebGL, as PixiJS's `RendererType.WEBGL`. A test sets 4 for the canvas renderer. */
      type: 1,
      on: () => undefined,
      runners: { prerender: { add: () => undefined }, postrender: { add: () => undefined } },
    };
    constructor() {
      apps.push(this);
    }
    private frames: Array<() => void> = [];
    ticker = {
      add: (callback: () => void) => {
        this.frames.push(callback);
      },
      remove: () => undefined,
    };
    /** Runs one ticker frame, as PixiJS does before it draws. */
    frame(): void {
      for (const callback of this.frames) callback();
    }
    render(): void {}
    init(): Promise<void> {
      return Promise.resolve();
    }
    destroy(): void {}
  }
  return {
    apps,
    module: {
      Application: FakeApplication,
      Container: FakeContainer,
      Graphics: FakeGraphics,
      GraphicsContext: FakeGraphicsContext,
      Text: FakeText,
      Mesh: FakeMesh,
      Sprite: FakeSprite,
      Rectangle: FakeRectangle,
      Circle: FakeCircle,
      RendererType: { WEBGL: 1, WEBGPU: 2, CANVAS: 4 },
      MeshGeometry: FakeMeshGeometry,
      Texture: FakeTexture,
      CanvasSource: FakeCanvasSource,
    },
  };
}
