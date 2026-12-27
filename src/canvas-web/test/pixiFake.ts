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
    eventMode = "auto";
    cursor = "";
    hitArea: unknown = null;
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
    addChild(...children: FakeContainer[]): void {
      this.children.push(...children);
    }
    addChildAt(child: FakeContainer, index: number): void {
      this.children = this.children.filter((entry) => entry !== child);
      this.children.splice(index, 0, child);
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
  class FakeGraphics extends FakeContainer {
    clear(): this {
      return this;
    }
    rect(): this {
      return this;
    }
    poly(): this {
      return this;
    }
    fill(): this {
      return this;
    }
    stroke(): this {
      return this;
    }
  }
  class FakeText extends FakeContainer {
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
      on: () => undefined,
      runners: { prerender: { add: () => undefined }, postrender: { add: () => undefined } },
    };
    constructor() {
      apps.push(this);
    }
    ticker = { add: () => undefined, remove: () => undefined };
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
      Text: FakeText,
    },
  };
}
