import type { Sticky } from "@event-storming/board-model";
import { Application, Container, Graphics, Text } from "pixi.js";
import { useEffect, useRef, useState } from "react";

const STICKY_WIDTH = 160;
const STICKY_HEIGHT = 100;
const STICKY_COLOUR = "#ff9f1c";
const STICKY_PADDING = 8;

const STICKY_TEXT_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  fill: "#1d1d1b",
  wordWrap: true,
  wordWrapWidth: STICKY_WIDTH - STICKY_PADDING * 2,
};

type StickySceneProps = {
  stickies: Sticky[];
};

/** The drawn sticky and its text label, kept so updates reuse them. */
type StickyNode = {
  node: Container;
  label: Text;
};

/** A started PixiJS app with the layer and the nodes drawn on it. */
type Scene = {
  app: Application;
  layer: Container;
  nodes: Map<string, StickyNode>;
};

function drawSticky(sticky: Sticky): StickyNode {
  const node = new Container({ x: sticky.x, y: sticky.y });
  const label = new Text({
    text: sticky.text,
    x: STICKY_PADDING,
    y: STICKY_PADDING,
    style: STICKY_TEXT_STYLE,
  });
  node.addChild(
    new Graphics().rect(0, 0, STICKY_WIDTH, STICKY_HEIGHT).fill(STICKY_COLOUR),
    label,
  );
  return { node, label };
}

function updateSticky({ node, label }: StickyNode, sticky: Sticky): void {
  node.position.set(sticky.x, sticky.y);
  if (label.text !== sticky.text) {
    label.text = sticky.text;
  }
}

/** Adds, updates and removes nodes so the layer matches the stickies. */
function syncScene({ layer, nodes }: Scene, stickies: Sticky[]): void {
  const seen = new Set<string>();
  stickies.forEach((sticky, index) => {
    seen.add(sticky.id);
    let entry = nodes.get(sticky.id);
    if (entry) {
      updateSticky(entry, sticky);
    } else {
      entry = drawSticky(sticky);
      nodes.set(sticky.id, entry);
    }
    // Keep draw order equal to list order.
    layer.addChildAt(entry.node, index);
  });
  for (const [id, { node }] of nodes) {
    if (!seen.has(id)) {
      nodes.delete(id);
      node.destroy({ children: true });
    }
  }
}

/** Draws the stickies with PixiJS. Renders nothing if WebGL is unavailable. */
export function StickyScene({ stickies }: StickySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    let disposed = false;
    let initialised = false;
    const pixi = new Application();

    pixi
      .init({ resizeTo: container, background: "#f7f7f2", antialias: true })
      .then(() => {
        initialised = true;
        if (disposed) {
          pixi.destroy(true, { children: true });
          return;
        }
        container.appendChild(pixi.canvas);
        const layer = new Container();
        pixi.stage.addChild(layer);
        setScene({ app: pixi, layer, nodes: new Map() });
      })
      .catch((error: unknown) => {
        console.warn("PixiJS could not start; the sticky list remains.", error);
      });

    return () => {
      disposed = true;
      setScene(null);
      if (initialised) {
        // Destroys the stage, the layer and every sticky node with it.
        pixi.destroy(true, { children: true });
      }
    };
  }, []);

  useEffect(() => {
    if (scene) {
      syncScene(scene, stickies);
    }
  }, [scene, stickies]);

  return <div ref={containerRef} className="sticky-scene" aria-hidden="true" />;
}

export default StickyScene;
