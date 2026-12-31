/**
 * Draws the voice icons above the stickies, in the scene's PixiJS layer (ADR-0218). Each icon is a
 * person from above with a facing cone and a name below. Others' icons ease to each new spot over
 * one awareness interval. This page's own icon takes a drag, and a focusable button over it takes
 * the keys. A drag of an icon stops at the icon, so it never reaches a sticky or the board.
 *
 * One tick from the scene's ticker moves the easing icons and draws the lit cones. A silent icon
 * at rest costs nothing per frame.
 */
import { Circle, Container, Graphics, Text, type FederatedPointerEvent } from "pixi.js";
import { moveTrack, trackDone, trackPoint, type CursorTrack } from "./cursorEase";
import type { SpeakingView } from "./speaking";
import { NO_SPEAKING } from "./speaking";
import { personFromAbove, type VoiceIconDrawing } from "./voiceIconShape";
import {
  blendHeading,
  chromeInsets,
  edgeMarker,
  type EdgeInsets,
  headingTowards,
  smoothLevel,
  VOICE_FACING_ENABLED,
  voiceKey,
  type Point,
  type VoiceColour,
  type VoiceIcon,
} from "./voiceIcons";

export interface VoiceLayerView {
  x: number;
  y: number;
  scale: number;
}

export interface VoiceIconLayerOptions {
  /** The scene's world container, which pans and zooms. The layer adds its own container to it. */
  world: Container;
  /** The PixiJS stage, which hears every move of a drag. */
  stage: Container;
  /** The element over the canvas, for the focus button and the edge marker. */
  host: HTMLElement;
  reducedMotion: () => boolean;
  /** Asks the scene to draw on its next frame. */
  invalidate: () => void;
  /** Hears each move of the own icon, by drag or key. `done` marks the end of a drag or a key press. */
  onOwnMove: (spot: { x: number; y: number; heading: number }, done: boolean) => void;
  /** Hears a click or a key on the edge marker, which asks the page to show the own icon. */
  onShowOwn: () => void;
  drawing?: VoiceIconDrawing;
  /** Turning by the handle and by Q and E. Off until the SDK takes an orientation. */
  facing?: boolean;
  now?: () => number;
}

export interface VoiceIconLayer {
  setIcons(icons: readonly VoiceIcon[]): void;
  setSpeaking(view: SpeakingView): void;
  setView(view: VoiceLayerView, size: { width: number; height: number }): void;
  /** Moves easing icons and draws lit cones. Returns true while something still moves. */
  tick(): boolean;
  /** True when a board point lies on an icon's body, so a double-click there makes no sticky. */
  hits(point: Point): boolean;
  /** Puts keyboard focus on the own icon. */
  focusOwn(): void;
  destroy(): void;
}

/** A pulse travels out along the lit lines once in this time. */
const PULSE_MS = 625;
/** The name label sits this far below the icon's centre, in board units at 100% zoom. */
const LABEL_OFFSET = 26;
const LABEL_FONT = 12;
const LABEL_PAD_X = 8;
const LABEL_HEIGHT = 18;

interface IconNode {
  icon: VoiceIcon;
  node: Container;
  turn: Container;
  cone: Graphics;
  lit: Graphics;
  body: Graphics;
  handle: Graphics | null;
  tag: Container;
  tagBack: Graphics;
  tagText: Text;
  colour: VoiceColour;
  track: CursorTrack | null;
  headingFrom: number;
  heading: number;
  level: number;
}

export function createVoiceIconLayer(options: VoiceIconLayerOptions): VoiceIconLayer {
  const drawing = options.drawing ?? personFromAbove;
  const facing = options.facing ?? VOICE_FACING_ENABLED;
  const now = options.now ?? (() => performance.now());
  const root = new Container();
  root.label = "voice-icons";
  // Above the stickies, the arrows, and the marquee.
  root.zIndex = 10;
  options.world.addChild(root);
  const nodes = new Map<string, IconNode>();
  let speaking: SpeakingView = NO_SPEAKING;
  let view: VoiceLayerView = { x: 0, y: 0, scale: 1 };
  let size = { width: 0, height: 0 };
  let lastTick = now();
  let drag: { key: string; offset: Point; mode: "move" | "turn" } | null = null;

  const focus = document.createElement("button");
  focus.type = "button";
  focus.className = "voice-icon-focus";
  focus.dataset.testid = "voice-icon-focus";
  focus.setAttribute("aria-label", "Your voice position");
  const hintId = `voice-icon-hint-${Math.random().toString(36).slice(2, 8)}`;
  const hint = document.createElement("span");
  hint.id = hintId;
  hint.className = "visually-hidden";
  hint.textContent = facing
    ? "Arrow keys move it. Shift with an arrow moves it further. Q and E turn it."
    : "Arrow keys move it. Shift with an arrow moves it further.";
  focus.setAttribute("aria-describedby", hintId);
  focus.hidden = true;
  const marker = document.createElement("button");
  marker.type = "button";
  marker.className = "voice-edge-marker";
  marker.dataset.testid = "voice-edge-marker";
  marker.setAttribute("aria-label", "Your voice position is out of view. Show it");
  marker.title = "Show your voice position";
  const arrow = document.createElement("span");
  arrow.className = "voice-edge-arrow";
  arrow.setAttribute("aria-hidden", "true");
  marker.appendChild(arrow);
  marker.hidden = true;
  // A hidden copy of each icon's target spot, name, and colour. Screen readers skip it, since the
  // Voice panel lists who you hear. Browser tests read it, as the icons draw on the canvas.
  const data = document.createElement("div");
  data.hidden = true;
  data.setAttribute("aria-hidden", "true");
  data.dataset.testid = "voice-icon-data";
  options.host.append(focus, hint, marker, data);

  function own(): IconNode | undefined {
    for (const entry of nodes.values()) if (entry.icon.own) return entry;
    return undefined;
  }

  function shownPoint(entry: IconNode, at: number): Point {
    return entry.track ? trackPoint(entry.track, at) : { x: entry.icon.x, y: entry.icon.y };
  }

  function shownHeading(entry: IconNode, at: number): number {
    if (!entry.track || entry.track.duration <= 0) return entry.heading;
    const t = Math.min(1, Math.max(0, (at - entry.track.start) / entry.track.duration));
    return blendHeading(entry.headingFrom, entry.heading, t);
  }

  function place(entry: IconNode, at: number): void {
    const point = shownPoint(entry, at);
    entry.node.position.set(point.x, point.y);
    entry.turn.rotation = (shownHeading(entry, at) * Math.PI) / 180;
  }

  /** The insets of the floating panels over the board, measured only while the marker shows. */
  function panelInsets(): EdgeInsets | number {
    const outside = options.host.getBoundingClientRect();
    if (outside.width <= 0) return 24;
    const panels = [...document.querySelectorAll<HTMLElement>(".board-float")].map((element) => {
      const r = element.getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    });
    return chromeInsets({ x: outside.left, y: outside.top, width: outside.width, height: outside.height }, panels);
  }

  /** Keeps the focus button over the own icon, and the marker on the edge while it is out of view. */
  function placeDom(): void {
    const mine = own();
    if (!mine) {
      focus.hidden = true;
      marker.hidden = true;
      return;
    }
    focus.hidden = false;
    const screen = { x: view.x + mine.icon.x * view.scale, y: view.y + mine.icon.y * view.scale };
    const across = Math.max(24, drawing.radius * 2 * view.scale);
    focus.style.width = `${across}px`;
    focus.style.height = `${across}px`;
    focus.style.transform = `translate(${screen.x - across / 2}px, ${screen.y - across / 2}px)`;
    focus.style.setProperty("--voice-colour", mine.colour.line);
    const edge = size.width > 0 ? edgeMarker(screen, size, panelInsets()) : null;
    marker.hidden = edge === null;
    if (edge) {
      marker.style.transform = `translate(${edge.x}px, ${edge.y}px) translate(-50%, -50%)`;
      marker.style.setProperty("--voice-colour", mine.colour.line);
      arrow.style.transform = `rotate(${edge.angle}deg)`;
    }
  }

  function writeData(): void {
    data.dataset.motion = options.reducedMotion() ? "reduced" : "full";
    data.replaceChildren(
      ...[...nodes.values()].map(({ icon }) => {
        const item = document.createElement("span");
        item.dataset.key = icon.key;
        item.dataset.label = icon.label;
        item.dataset.user = icon.userId;
        item.dataset.x = String(icon.x);
        item.dataset.y = String(icon.y);
        item.dataset.heading = String(icon.heading);
        item.dataset.colour = icon.colour.id;
        item.dataset.own = String(icon.own);
        item.dataset.speaking = String(speaking.speaking.has(icon.userId));
        return item;
      }),
    );
  }

  function drawTag(entry: IconNode): void {
    entry.tagText.text = entry.icon.label;
    const width = Math.max(LABEL_HEIGHT, (Number.isFinite(entry.tagText.width) ? entry.tagText.width : 0) + LABEL_PAD_X * 2);
    entry.tagBack
      .clear()
      .roundRect(-width / 2, 0, width, LABEL_HEIGHT, LABEL_HEIGHT / 2)
      .fill({ color: "#ffffff" })
      .stroke({ width: 1, color: "#000000", alpha: 0.25 });
  }

  function drawIcon(entry: IconNode): void {
    entry.body.clear();
    drawing.body(entry.body, entry.colour);
    entry.cone.clear();
    drawing.cone(entry.cone, entry.colour);
    if (entry.handle) {
      entry.handle
        .clear()
        .circle(0, -drawing.radius - 8, 4.5)
        .fill({ color: "#ffffff" })
        .stroke({ width: 1.5, color: entry.colour.line });
    }
  }

  function scaleTags(): void {
    // The name keeps one size on screen at any zoom, so it stays readable.
    const factor = 1 / view.scale;
    for (const entry of nodes.values()) {
      entry.tag.scale.set(factor);
      entry.tag.position.set(0, LABEL_OFFSET);
    }
  }

  function boardPoint(event: FederatedPointerEvent): Point {
    return options.world.toLocal(event.global);
  }

  function startDrag(entry: IconNode, event: FederatedPointerEvent, mode: "move" | "turn"): void {
    // The press ends here: no sticky, marquee, or pan sees it.
    event.stopPropagation();
    if (event.button !== 0) return;
    const point = boardPoint(event);
    drag = { key: entry.icon.key, offset: { x: entry.icon.x - point.x, y: entry.icon.y - point.y }, mode };
    entry.node.cursor = "grabbing";
  }

  const onStageMove = (event: FederatedPointerEvent) => {
    if (!drag) return;
    const entry = nodes.get(drag.key);
    if (!entry) return;
    const point = boardPoint(event);
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    if (drag.mode === "turn") options.onOwnMove({ x: entry.icon.x, y: entry.icon.y, heading: headingTowards(entry.icon, point) }, false);
    else options.onOwnMove({ x: point.x + drag.offset.x, y: point.y + drag.offset.y, heading: entry.icon.heading }, false);
  };
  const onStageUp = () => {
    if (!drag) return;
    const entry = nodes.get(drag.key);
    drag = null;
    if (!entry) return;
    entry.node.cursor = "grab";
    options.onOwnMove({ x: entry.icon.x, y: entry.icon.y, heading: entry.icon.heading }, true);
  };
  options.stage.on("pointermove", onStageMove);
  options.stage.on("pointerup", onStageUp);
  options.stage.on("pointerupoutside", onStageUp);

  focus.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const mine = own();
    const action = voiceKey(event.key, event.shiftKey, facing);
    if (!mine || !action) return;
    event.preventDefault();
    event.stopPropagation();
    const { x, y, heading } = mine.icon;
    if (action.kind === "move") options.onOwnMove({ x: x + action.dx, y: y + action.dy, heading }, true);
    else options.onOwnMove({ x, y, heading: heading + action.degrees }, true);
  });
  // A press on the focus button starts the same drag as a press on the icon, as the button lies over it.
  focus.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    focus.focus();
    const mine = own();
    if (!mine || event.button !== 0) return;
    const bounds = options.host.getBoundingClientRect();
    const point = { x: (event.clientX - bounds.left - view.x) / view.scale, y: (event.clientY - bounds.top - view.y) / view.scale };
    drag = { key: mine.icon.key, offset: { x: mine.icon.x - point.x, y: mine.icon.y - point.y }, mode: "move" };
    focus.setPointerCapture?.(event.pointerId);
  });
  focus.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const mine = nodes.get(drag.key);
    if (!mine) return;
    const bounds = options.host.getBoundingClientRect();
    const point = { x: (event.clientX - bounds.left - view.x) / view.scale, y: (event.clientY - bounds.top - view.y) / view.scale };
    options.onOwnMove({ x: point.x + drag.offset.x, y: point.y + drag.offset.y, heading: mine.icon.heading }, false);
  });
  const endDomDrag = (event: PointerEvent) => {
    focus.releasePointerCapture?.(event.pointerId);
    onStageUp();
  };
  focus.addEventListener("pointerup", endDomDrag);
  focus.addEventListener("pointercancel", endDomDrag);
  focus.addEventListener("dblclick", (event) => event.stopPropagation());
  // A wheel over the own icon still pans and zooms the board, as it does anywhere else.
  focus.addEventListener(
    "wheel",
    (event) => {
      const canvas = options.host.parentElement?.querySelector("canvas") ?? options.host.querySelector("canvas");
      if (!canvas) return;
      event.preventDefault();
      canvas.dispatchEvent(new WheelEvent("wheel", event));
    },
    { passive: false },
  );
  marker.addEventListener("click", () => options.onShowOwn());

  function create(icon: VoiceIcon): IconNode {
    const node = new Container();
    node.label = `voice-icon:${icon.key}`;
    const turn = new Container();
    const cone = new Graphics();
    const lit = new Graphics();
    const body = new Graphics();
    turn.addChild(cone, lit, body);
    let handle: Graphics | null = null;
    if (icon.own && facing) {
      handle = new Graphics();
      handle.eventMode = "static";
      handle.cursor = "crosshair";
      handle.hitArea = new Circle(0, -drawing.radius - 8, 8);
      turn.addChild(handle);
    }
    const tag = new Container();
    const tagBack = new Graphics();
    const tagText = new Text({ text: icon.label, style: { fontFamily: "system-ui, sans-serif", fontSize: LABEL_FONT, fontWeight: "500", fill: "#1f1f1f" } });
    tagText.anchor.set(0.5, 0.5);
    tagText.position.set(0, LABEL_HEIGHT / 2);
    tag.addChild(tagBack, tagText);
    node.addChild(turn, tag);
    // Others' icons take no press, so the board under them still works. The own icon takes the drag.
    node.eventMode = icon.own ? "static" : "none";
    if (icon.own) {
      node.cursor = "grab";
      node.hitArea = new Circle(0, 0, drawing.radius);
    }
    root.addChild(node);
    const entry: IconNode = {
      icon,
      node,
      turn,
      cone,
      lit,
      body,
      handle,
      tag,
      tagBack,
      tagText,
      colour: icon.colour,
      track: null,
      headingFrom: icon.heading,
      heading: icon.heading,
      level: 0,
    };
    if (icon.own) {
      node.on("pointerdown", (event: FederatedPointerEvent) => startDrag(entry, event, "move"));
      handle?.on("pointerdown", (event: FederatedPointerEvent) => startDrag(entry, event, "turn"));
    }
    drawIcon(entry);
    drawTag(entry);
    return entry;
  }

  return {
    setIcons(icons) {
      const at = now();
      const keep = new Set<string>();
      for (const icon of icons) {
        keep.add(icon.key);
        let entry = nodes.get(icon.key);
        if (entry && entry.icon.own !== icon.own) {
          entry.node.destroy({ children: true });
          root.removeChild(entry.node);
          nodes.delete(icon.key);
          entry = undefined;
        }
        if (!entry) {
          entry = create(icon);
          nodes.set(icon.key, entry);
        }
        const moved = entry.icon.x !== icon.x || entry.icon.y !== icon.y || entry.heading !== icon.heading || entry.track === null;
        if (moved) {
          // The own icon follows the pointer at once. Others ease, unless the device asks for less motion.
          const still = icon.own || options.reducedMotion();
          entry.headingFrom = shownHeading(entry, at);
          entry.track = moveTrack(entry.track, { x: icon.x, y: icon.y }, at, still);
          entry.heading = icon.heading;
          if (still) entry.headingFrom = icon.heading;
        }
        if (entry.colour.id !== icon.colour.id) {
          entry.colour = icon.colour;
          drawIcon(entry);
        }
        const relabel = entry.icon.label !== icon.label;
        entry.icon = icon;
        if (relabel) drawTag(entry);
        place(entry, at);
      }
      for (const [key, entry] of nodes) {
        if (keep.has(key)) continue;
        if (drag?.key === key) drag = null;
        root.removeChild(entry.node);
        entry.node.destroy({ children: true });
        nodes.delete(key);
      }
      scaleTags();
      placeDom();
      writeData();
      options.invalidate();
    },
    setSpeaking(next) {
      speaking = next;
      writeData();
      options.invalidate();
    },
    setView(next, nextSize) {
      const zoomed = next.scale !== view.scale;
      view = next;
      size = nextSize;
      if (zoomed) scaleTags();
      placeDom();
    },
    tick() {
      const at = now();
      const elapsed = Math.min(200, at - lastTick);
      lastTick = at;
      const reduced = options.reducedMotion();
      const pulse = (at % PULSE_MS) / PULSE_MS;
      let busy = false;
      for (const entry of nodes.values()) {
        if (entry.track && !trackDone(entry.track, at)) {
          busy = true;
          place(entry, at);
        } else if (entry.track && entry.track.duration > 0) {
          place(entry, at);
          entry.track = { ...entry.track, duration: 0, from: entry.track.to };
          entry.headingFrom = entry.heading;
        }
        const target = speaking.level(entry.icon.userId);
        if (target === 0 && entry.level === 0) continue;
        entry.level = smoothLevel(entry.level, target, elapsed);
        entry.lit.clear();
        // A silent icon draws nothing here once its lines have faded.
        if (entry.level > 0) drawing.lit(entry.lit, entry.colour, entry.level, pulse, reduced);
        busy = true;
      }
      return busy;
    },
    hits(point) {
      for (const entry of nodes.values()) {
        if (Math.hypot(entry.icon.x - point.x, entry.icon.y - point.y) <= drawing.radius) return true;
      }
      return false;
    },
    focusOwn() {
      if (!focus.hidden) focus.focus();
    },
    destroy() {
      options.stage.off("pointermove", onStageMove);
      options.stage.off("pointerup", onStageUp);
      options.stage.off("pointerupoutside", onStageUp);
      focus.remove();
      hint.remove();
      marker.remove();
      data.remove();
      // The scene destroys the stage with every child after this, the icons included.
      root.visible = false;
    },
  };
}
