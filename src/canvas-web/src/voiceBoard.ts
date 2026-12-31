/**
 * This page's side of the voice icons (ADR-0218). While the person is in nearby voice, their icon is
 * their voice position: the page sends it to the proximity service in place of the view centre, and
 * nearby chat uses it too. The icon stays where the person puts it while they pan. Other people's
 * icons come from their awareness states.
 *
 * In direct or group voice the person leaves nearby voice, so the page sends no spot and others see
 * no icon. Nothing on the board then hints at who talks in a private conversation.
 */
import type { VoiceSpot } from "@event-storming/board-model";
import type { RemotePeer } from "./livePeers";
import type { SelfInfo } from "./session";
import type { SpeakingSource } from "./speaking";
import type { VoiceIconLayer } from "./voiceIconLayer";
import {
  createAnnouncer,
  createColourBook,
  DEFAULT_HEADING,
  iconLabel,
  loadOwnColour,
  moveMessage,
  nearbyLabels,
  placeInView,
  saveOwnColour,
  spotOf,
  VOICE_FACING_ENABLED,
  type Point,
  type Rect,
  type VoiceColour,
  type VoiceIcon,
} from "./voiceIcons";
import type { VoiceState } from "./voice";

export interface VoiceBoardOptions {
  session: {
    peers?(): ReadonlyMap<number, RemotePeer>;
    onPeers?(listener: () => void): () => void;
    setVoice?(spot: VoiceSpot | null): void;
    self?: SelfInfo;
    onSelf?(listener: (self: SelfInfo) => void): () => void;
  };
  /** Nearby voice on the board. Its joined phase decides whether the person has an icon. */
  nearby: { state(): VoiceState; subscribe(listener: () => void): () => void };
  speaking: SpeakingSource;
  /** Speaks a polite message in the page's live region. */
  announce: (message: string) => void;
  /** The board rectangle the view shows now, or null before the scene starts. */
  visibleArea: () => Rect | null;
  /** Centres the view on a board point. */
  centreOn: (point: Point) => void;
  /**
   * The SDK's facing calls of contract 1.1.0: `chat.face` turns this person's ears, and `person.facing`
   * says where others face. Both do nothing on an SDK before 0.90.0.
   */
  facing?: {
    face(degrees: number | null): void;
    facingOf(userId: string): number | undefined;
    /** Calls the listener when the service's list of people changes, which carries `person.facing`. */
    subscribe?(listener: () => void): () => void;
  };
  /** Turning, off until the SDK takes an orientation. Tests turn it on. */
  facingEnabled?: boolean;
  /** For tests. */
  announcerTimers?: { settleMs?: number; gapMs?: number };
}

export interface VoiceBoardState {
  /** True while the person is in nearby voice, so their icon shows. */
  inVoice: boolean;
  /** The colour of the own icon on this screen. */
  colour: VoiceColour | null;
  /** The colour the person picked, or null when the page picks it. */
  chosen: VoiceColour | null;
}

export interface VoiceBoard {
  /** The scene hands over its layer once it starts, and null when it stops. */
  attach(layer: VoiceIconLayer | null): void;
  /** The own icon's board point while in nearby voice, or null. */
  position(): Point | null;
  /** Brings the own icon into the view, beside the icons there. The Voice panel's **Move voice** calls it. */
  moveHere(): void;
  /** Centres the view on the own icon and focuses it, as the edge marker does. */
  showOwn(): void;
  /** The layer's drag and keys move the own icon through this. */
  onOwnMove(spot: { x: number; y: number; heading: number }, done: boolean): void;
  chooseColour(colour: VoiceColour | null): void;
  state(): VoiceBoardState;
  subscribe(listener: () => void): () => void;
  destroy(): void;
}

const OWN_KEY = "own";

export function createVoiceBoard(options: VoiceBoardOptions): VoiceBoard {
  const { session, nearby, speaking } = options;
  const listeners = new Set<() => void>();
  const book = createColourBook();
  const announcer = createAnnouncer(options.announce, options.announcerTimers);
  const facingOn = options.facingEnabled ?? VOICE_FACING_ENABLED;
  let layer: VoiceIconLayer | null = null;
  let spot: VoiceSpot | null = null;
  let chosen: VoiceColour | null = loadOwnColour() ?? null;
  let icons: VoiceIcon[] = [];
  let state: VoiceBoardState = { inVoice: false, colour: null, chosen };
  let joined = nearby.state().phase === "joined";

  function publish(): void {
    const own = icons.find((icon) => icon.own);
    const next = { inVoice: spot !== null, colour: own?.colour ?? null, chosen };
    if (next.inVoice === state.inVoice && next.colour?.id === state.colour?.id && next.chosen?.id === state.chosen?.id) return;
    state = next;
    for (const listener of [...listeners]) listener();
  }

  function others(): Array<{ peer: RemotePeer; spot: VoiceSpot }> {
    const found: Array<{ peer: RemotePeer; spot: VoiceSpot }> = [];
    // The own icon stands for this person, so their other tabs, and a stale state after a reload, show no second icon.
    const me = session.self?.id;
    for (const peer of session.peers?.().values() ?? []) if (peer.voice && peer.user.id !== me) found.push({ peer, spot: peer.voice });
    return found;
  }

  function rebuild(): void {
    const around = others();
    const placed = around.map(({ peer, spot: at }) => ({ userId: peer.user.id, x: at.x, y: at.y }));
    const self = session.self;
    const selfId = self?.id ?? "self";
    if (spot) placed.push({ userId: selfId, x: spot.x, y: spot.y });
    const next: VoiceIcon[] = [];
    // The viewer's own colour goes first, so the others avoid it.
    if (spot) {
      const colour = book.colourOf({ userId: selfId, x: spot.x, y: spot.y }, placed, chosen ?? undefined);
      book.hold(selfId, colour);
      next.push({
        key: OWN_KEY,
        userId: selfId,
        label: self ? iconLabel(self) : "You",
        colour,
        x: spot.x,
        y: spot.y,
        heading: facingOn ? spot.heading : DEFAULT_HEADING,
        own: true,
      });
    }
    for (const { peer, spot: at } of around) {
      next.push({
        key: `peer:${peer.clientId}`,
        userId: peer.user.id,
        label: iconLabel(peer.user),
        colour: book.colourOf({ userId: peer.user.id, x: at.x, y: at.y }, placed),
        x: at.x,
        y: at.y,
        // The service's facing wins, as it is what people hear. The presence heading covers the rest.
        heading: facingOn ? (options.facing?.facingOf(peer.user.id) ?? at.heading) : DEFAULT_HEADING,
        own: false,
      });
    }
    icons = next;
    layer?.setIcons(icons);
    publish();
  }

  function setSpot(next: VoiceSpot | null): void {
    const turned = (next?.heading ?? null) !== (spot?.heading ?? null);
    spot = next;
    session.setVoice?.(next);
    // The SDK limits how often it sends, so each drag step may call it.
    if (facingOn && turned) options.facing?.face(next ? next.heading : null);
    rebuild();
  }

  /** A spot in the view beside the others, facing up. */
  function placeHere(): VoiceSpot | null {
    const area = options.visibleArea();
    if (!area) return null;
    const point = placeInView(area, others().map(({ spot: at }) => at));
    return spotOf(point, spot?.heading ?? DEFAULT_HEADING);
  }

  const stopNearby = nearby.subscribe(() => {
    const now = nearby.state().phase === "joined";
    if (now === joined) return;
    joined = now;
    // Each join puts the icon in the view, beside the icons already there.
    setSpot(now ? placeHere() : null);
  });
  const stopPeers = session.onPeers?.(rebuild);
  const stopSelf = session.onSelf?.(rebuild);
  const stopSpeaking = speaking.subscribe(() => layer?.setSpeaking(speaking.current()));
  const stopFacing = facingOn ? options.facing?.subscribe?.(rebuild) : undefined;
  if (joined) setSpot(placeHere());

  return {
    attach(next) {
      layer = next;
      if (!layer) return;
      layer.setSpeaking(speaking.current());
      // A join before the scene started has no spot yet.
      if (joined && !spot) setSpot(placeHere());
      else layer.setIcons(icons);
    },
    position: () => (spot ? { x: spot.x, y: spot.y } : null),
    moveHere() {
      if (!spot) return;
      const area = options.visibleArea();
      if (!area) return;
      const point = placeInView(
        area,
        others().map(({ spot: at }) => at),
      );
      setSpot(spotOf(point, spot.heading));
      announcer.announce(() => moveMessage(nearbyLabels(point, icons)).replace("moved.", "moved to your view."));
    },
    showOwn() {
      if (!spot) return;
      options.centreOn({ x: spot.x, y: spot.y });
      layer?.focusOwn();
    },
    onOwnMove(next, done) {
      if (!spot) return;
      const turned = spotOf(next, next.heading).heading !== spot.heading;
      setSpot(spotOf(next, next.heading));
      if (!done) return;
      const at = { x: spot!.x, y: spot!.y };
      const heading = spot!.heading;
      announcer.announce(() => (turned ? `Your voice icon faces ${heading} degrees.` : moveMessage(nearbyLabels(at, icons))));
    },
    chooseColour(colour) {
      chosen = colour;
      // Back to the page's pick: the own icon picks again among its neighbours.
      if (!colour) book.forget(session.self?.id ?? "self");
      saveOwnColour(colour);
      rebuild();
      publish();
    },
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy() {
      stopNearby();
      stopFacing?.();
      stopPeers?.();
      stopSelf?.();
      stopSpeaking();
      announcer.stop();
      listeners.clear();
    },
  };
}
