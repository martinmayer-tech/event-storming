/** A fake proximity space for tests (ADR-0213). It records each call, and the test fires its events. */
import type { Chat, ChatEvents, JoinOptions, Person, Point, SpaceMessage, VoiceInfo } from "proximity-client";

type Handlers = { [E in keyof ChatEvents]: Set<(value: ChatEvents[E]) => void> };

export class FakeChat {
  me: Person = { peerId: "peer-me", userId: "me-sub", name: "Me", position: null, voice: "off" };
  people: Person[] = [this.me];
  messages: SpaceMessage[] = [];
  status: Chat["status"] = "connected";
  voice: VoiceInfo = { status: "off", muted: false, available: true };
  hearing: string[] = [];
  speaking: readonly string[] = [];
  /** The level of each peer that `level()` reads, from 0 to 1 (contract 1.1.0). */
  levels = new Map<string, number>();
  /** Each call of `face()`. */
  readonly faces: Array<number | null> = [];
  distances = { reference: 200, fadeStart: 800, silence: 1000, close: 1200 };
  maxLength = 500;
  debug = undefined;
  moves: Point[] = [];
  left = false;
  /** The next joinVoice or unmute rejects with this error. */
  voiceError: Error | null = null;
  /** The next send rejects with this error. */
  sendError: Error | null = null;
  /** The text and the point of each send. */
  readonly sends: { text: string; position: Point | undefined }[] = [];
  readonly joins: { muted: boolean }[] = [];
  private readonly handlers: Handlers = {
    people: new Set(),
    message: new Set(),
    voice: new Set(),
    status: new Set(),
    hearing: new Set(),
    speaking: new Set(),
    error: new Set(),
  };

  constructor(readonly options: JoinOptions) {}

  move(point: Point): void {
    this.moves.push(point);
  }

  face(degrees: number | null): void {
    this.faces.push(degrees);
  }

  level(peerId: string): number {
    return this.levels.get(peerId) ?? 0;
  }

  setSpeaking(peerIds: string[]): void {
    this.speaking = peerIds;
    this.emit("speaking", peerIds);
  }

  async joinVoice(options: { muted?: boolean } = {}): Promise<void> {
    this.joins.push({ muted: options.muted ?? false });
    if (this.voiceError) {
      const error = this.voiceError;
      this.voiceError = null;
      throw error;
    }
    this.setVoice({ status: "on", muted: options.muted ?? false, available: true });
  }

  async unmute(): Promise<void> {
    if (this.voice.status === "off") return this.joinVoice();
    this.setVoice({ ...this.voice, muted: false });
  }

  mute(): void {
    this.setVoice({ ...this.voice, muted: true });
  }

  leaveVoice(): void {
    this.setVoice({ status: "off", muted: false, available: true });
  }

  async send(text: string, position?: Point): Promise<SpaceMessage> {
    this.sends.push({ text, position });
    if (this.sendError) {
      const error = this.sendError;
      this.sendError = null;
      throw error;
    }
    const message: SpaceMessage = {
      id: `m${this.messages.length + 1}`,
      at: new Date(0).toISOString(),
      from: { kind: "person", id: this.me.userId, name: this.me.name },
      text,
      position: position ?? this.moves.at(-1) ?? { x: 0, y: 0 },
    };
    this.messages = [...this.messages, message];
    this.emit("message", message);
    return message;
  }

  on<E extends keyof ChatEvents>(event: E, handler: (value: ChatEvents[E]) => void): () => void {
    const set = this.handlers[event] as Set<(value: ChatEvents[E]) => void>;
    set.add(handler);
    return () => set.delete(handler);
  }

  async leave(): Promise<void> {
    this.left = true;
  }

  emit<E extends keyof ChatEvents>(event: E, value: ChatEvents[E]): void {
    for (const handler of [...(this.handlers[event] as Set<(value: ChatEvents[E]) => void>)]) handler(value);
  }

  /** A message from someone else, as the service sends it. */
  receive(message: SpaceMessage): void {
    this.messages = [...this.messages, message];
    this.emit("message", message);
  }

  setVoice(voice: VoiceInfo): void {
    this.voice = voice;
    this.emit("voice", voice);
  }

  setPeople(people: Person[]): void {
    this.people = [this.me, ...people];
    this.emit("people", this.people);
  }

  setHearing(peerIds: string[]): void {
    this.hearing = peerIds;
    this.emit("hearing", peerIds);
  }
}

/** A joinSpace that records each join and hands out fake chats. */
export function fakeJoinSpace() {
  const chats: FakeChat[] = [];
  const failures: Error[] = [];
  const joinSpace = async (options: JoinOptions): Promise<Chat> => {
    const failure = failures.shift();
    if (failure) throw failure;
    if (options.ticket) await options.ticket();
    const chat = new FakeChat(options);
    chats.push(chat);
    return chat as unknown as Chat;
  };
  return { joinSpace, chats, failNext: (error: Error) => failures.push(error) };
}

/** An error with a code, as the SDK's `ChatError` has. */
export function chatError(code: string): Error {
  return Object.assign(new Error(code), { code });
}
