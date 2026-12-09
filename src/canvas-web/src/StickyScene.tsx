import type { Sticky } from "@event-storming/board-model";
import { Application, Container, Graphics, Text } from "pixi.js";
import { useEffect, useRef, useState } from "react";

const STICKY_WIDTH = 160;
const STICKY_HEIGHT = 100;
const STICKY_COLOUR = "#ff9f1c";
const STICKY_PADDING = 8;

type StickySceneProps = {
  stickies: Sticky[];
};

function drawSticky(sticky: Sticky): Container {
  const node = new Container({ x: sticky.x, y: sticky.y });
  node.addChild(
    new Graphics().rect(0, 0, STICKY_WIDTH, STICKY_HEIGHT).fill(STICKY_COLOUR),
  );
  node.addChild(
    new Text({
      text: sticky.text,
      x: STICKY_PADDING,
      y: STICKY_PADDING,
      style: {
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
        fill: "#1d1d1b",
        wordWrap: true,
        wordWrapWidth: STICKY_WIDTH - STICKY_PADDING * 2,
      },
    }),
  );
  return node;
}

/** Draws the stickies with PixiJS. Renders nothing if WebGL is unavailable. */
export function StickyScene({ stickies }: StickySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [app, setApp] = useState<Application | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    let disposed = false;
    const pixi = new Application();
    let initialised = false;

    pixi
      .init({ resizeTo: container, background: "#f7f7f2", antialias: true })
      .then(() => {
        initialised = true;
        if (disposed) {
          pixi.destroy(true, { children: true });
          return;
        }
        container.appendChild(pixi.canvas);
        setApp(pixi);
      })
      .catch((error: unknown) => {
        console.warn("PixiJS could not start; the sticky list remains.", error);
      });

    return () => {
      disposed = true;
      setApp(null);
      if (initialised) {
        pixi.destroy(true, { children: true });
      }
    };
  }, []);

  useEffect(() => {
    if (!app) {
      return;
    }
    const layer = new Container();
    for (const sticky of stickies) {
      layer.addChild(drawSticky(sticky));
    }
    app.stage.addChild(layer);
    return () => {
      layer.destroy({ children: true });
    };
  }, [app, stickies]);

  return <div ref={containerRef} className="sticky-scene" aria-hidden="true" />;
}

export default StickyScene;
