import type { Sticky } from "@event-storming/board-model";
import { Application, Container, Graphics, Text } from "pixi.js";
import { useEffect, useRef, useState } from "react";
import {
  STICKY_TEXT_COLOUR,
  styleForKind,
  type StickyStyle,
} from "./stickyStyles";

const STICKY_PADDING = 8;
const KIND_LABEL_HEIGHT = 18;

const KIND_LABEL_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 12,
  fontWeight: "700",
  fill: STICKY_TEXT_COLOUR,
} as const;

const STICKY_TEXT_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  fill: STICKY_TEXT_COLOUR,
  wordWrap: true,
} as const;

type StickySceneProps = {
  stickies: Sticky[];
};

/** The drawn sticky, its shape, and its labels, kept so updates reuse them. */
type StickyNode = {
  node: Container;
  shape: Graphics;
  kindLabel: Text;
  label: Text;
  style: StickyStyle;
};

/** A started PixiJS app with the layer and the nodes drawn on it. */
type Scene = {
  app: Application;
  layer: Container;
  nodes: Map<string, StickyNode>;
};

/**
 * Fills the shape, turned about its centre, inside its bounding box.
 * Places the labels upright in the largest upright box inside the shape.
 */
function applyStyle(entry: StickyNode, style: StickyStyle): void {
  const { shape, kindLabel, label } = entry;
  const radians = (style.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  const boxWidth = style.width * cos + style.height * sin;
  const boxHeight = style.width * sin + style.height * cos;
  // A square turned 45 degrees holds an upright square of side / sqrt(2).
  const inset = style.rotation === 0 ? 0 : (boxWidth - style.width * cos) / 2;

  shape.clear().rect(0, 0, style.width, style.height).fill(style.fill);
  shape.pivot.set(style.width / 2, style.height / 2);
  shape.position.set(boxWidth / 2, boxHeight / 2);
  shape.angle = style.rotation;

  const textX = inset + STICKY_PADDING;
  const textY = (style.rotation === 0 ? 0 : boxHeight / 4) + STICKY_PADDING;
  kindLabel.text = style.name;
  kindLabel.position.set(textX, textY);
  label.position.set(textX, textY + KIND_LABEL_HEIGHT);
  label.style.wordWrapWidth = boxWidth - inset * 2 - STICKY_PADDING * 2;
  entry.style = style;
}

function drawSticky(sticky: Sticky): StickyNode {
  const entry: StickyNode = {
    node: new Container({ x: sticky.x, y: sticky.y }),
    shape: new Graphics(),
    kindLabel: new Text({ text: "", style: KIND_LABEL_STYLE }),
    label: new Text({ text: sticky.text, style: STICKY_TEXT_STYLE }),
    style: styleForKind(sticky.kind),
  };
  applyStyle(entry, entry.style);
  entry.node.addChild(entry.shape, entry.kindLabel, entry.label);
  return entry;
}

function updateSticky(entry: StickyNode, sticky: Sticky): void {
  entry.node.position.set(sticky.x, sticky.y);
  const style = styleForKind(sticky.kind);
  if (entry.style !== style) {
    applyStyle(entry, style);
  }
  if (entry.label.text !== sticky.text) {
    entry.label.text = sticky.text;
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
