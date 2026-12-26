import { randomUUID } from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import type { Logger } from "./index";

/** One plain-text email that the sync server sends itself (0000160, ADR-0175). */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Sends email. Returns false, and logs why, when the message did not go out. */
export interface Mailer {
  send: (message: MailMessage) => Promise<boolean>;
}

export interface SmtpOptions {
  host: string;
  port: number;
  /** The address the mail comes from, such as `event-storming@example.com`. */
  from: string;
  /** Empty for a relay that knows the server by its address. */
  user: string;
  password: string;
  starttls: boolean;
  /** Milliseconds before a silent server counts as down. */
  timeoutMs?: number;
}

/** A mail setting that the server can't use. The message names the variable, never its value. */
export class MailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MailConfigError";
  }
}

const HOST_PATTERN = /^[A-Za-z0-9.-]+$/;
const ADDRESS_PATTERN = /^[^\s@<>"]+@[^\s@<>"]+$/;

/**
 * Reads the SMTP settings that `deploy/server/setup.sh` writes, the same ones Keycloak uses.
 * Returns undefined while `SMTP_HOST` is empty, so the server runs without mail.
 */
export function parseMailConfig(env: Record<string, string | undefined>): SmtpOptions | undefined {
  const host = env.SMTP_HOST?.trim();
  if (!host) return undefined;
  if (!HOST_PATTERN.test(host)) throw new MailConfigError("SMTP_HOST is not a host name");
  const port = Number(env.SMTP_PORT?.trim() || "587");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new MailConfigError("SMTP_PORT is not a port");
  const from = env.SMTP_FROM?.trim() ?? "";
  if (!ADDRESS_PATTERN.test(from)) throw new MailConfigError("SMTP_FROM is not an email address");
  const starttls = (env.SMTP_STARTTLS?.trim() || "true") !== "false";
  return { host, port, from, user: env.SMTP_USER?.trim() ?? "", password: env.SMTP_PASSWORD ?? "", starttls };
}

/** Thrown inside a session when the server answers with a code we did not expect. */
class SmtpReply extends Error {
  constructor(readonly code: number) {
    super(`SMTP ${code}`);
  }
}

/** Reads SMTP replies line by line from a socket that may change from plain to TLS. */
class ReplyReader {
  private buffer = "";
  private waiting: ((line: string) => void) | null = null;
  private failure: Error | null = null;
  private failed: ((error: Error) => void) | null = null;

  attach(socket: net.Socket | tls.TLSSocket): void {
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => {
      this.buffer += chunk;
      this.flush();
    });
    socket.on("error", (error: Error) => this.fail(error));
    socket.on("close", () => this.fail(new Error("connection closed")));
  }

  fail(error: Error): void {
    if (this.failure) return;
    this.failure = error;
    this.failed?.(error);
  }

  private flush(): void {
    const end = this.buffer.indexOf("\r\n");
    if (end < 0 || !this.waiting) return;
    const line = this.buffer.slice(0, end);
    this.buffer = this.buffer.slice(end + 2);
    const resolve = this.waiting;
    this.waiting = null;
    this.failed = null;
    resolve(line);
  }

  private line(): Promise<string> {
    if (this.failure) return Promise.reject(this.failure);
    return new Promise((resolve, reject) => {
      this.waiting = resolve;
      this.failed = reject;
      this.flush();
    });
  }

  /** The code of the next whole reply, which may run over several lines. */
  async reply(): Promise<number> {
    for (;;) {
      const line = await this.line();
      if (line[3] !== "-") return Number(line.slice(0, 3));
    }
  }
}

/** Base64 in lines of 76 characters, as MIME wants. */
function base64Lines(text: string): string {
  return (btoa(String.fromCharCode(...new TextEncoder().encode(text))).match(/.{1,76}/g) ?? []).join("\r\n");
}

/** A header value in UTF-8, encoded only when it holds more than ASCII. */
function headerText(text: string): string {
  return /^[\x20-\x7e]*$/.test(text) ? text : `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(text)))}?=`;
}

/** Builds the whole message. The body goes as base64, so no line can end the DATA early. */
export function formatMessage(from: string, message: MailMessage, now = new Date()): string {
  const domain = from.slice(from.indexOf("@") + 1);
  return [
    `From: EventStorming <${from}>`,
    `To: <${message.to}>`,
    `Subject: ${headerText(message.subject)}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(message.text),
  ].join("\r\n");
}

/** A mailer that talks SMTP to one server, with STARTTLS and AUTH PLAIN when set (ADR-0175). */
export function createSmtpMailer(options: SmtpOptions, log: Logger): Mailer {
  const timeoutMs = options.timeoutMs ?? 15_000;

  async function session(message: MailMessage): Promise<void> {
    const reader = new ReplyReader();
    let socket: net.Socket | tls.TLSSocket = net.connect({ host: options.host, port: options.port });
    const timer = setTimeout(() => {
      reader.fail(new Error("timeout"));
      socket.destroy();
    }, timeoutMs);
    reader.attach(socket);
    const write = (line: string) => socket.write(`${line}\r\n`);
    const expect = async (codes: number[]) => {
      const code = await reader.reply();
      if (!codes.includes(code)) throw new SmtpReply(code);
    };
    const hello = async () => {
      write(`EHLO ${options.from.slice(options.from.indexOf("@") + 1)}`);
      await expect([250]);
    };
    try {
      await expect([220]);
      await hello();
      if (options.starttls) {
        write("STARTTLS");
        await expect([220]);
        const plain = socket;
        socket = tls.connect({ socket: plain, servername: options.host });
        await new Promise<void>((resolve, reject) => {
          socket.once("secureConnect", () => resolve());
          socket.once("error", reject);
        });
        plain.removeAllListeners("data");
        reader.attach(socket);
        await hello();
      }
      if (options.user) {
        write(`AUTH PLAIN ${btoa(`\0${options.user}\0${options.password}`)}`);
        await expect([235]);
      }
      write(`MAIL FROM:<${options.from}>`);
      await expect([250]);
      write(`RCPT TO:<${message.to}>`);
      await expect([250, 251]);
      write("DATA");
      await expect([354]);
      write(`${formatMessage(options.from, message)}\r\n.`);
      await expect([250]);
      write("QUIT");
    } finally {
      clearTimeout(timer);
      socket.end();
    }
  }

  return {
    async send(message) {
      // A line break in a header would let the text add headers of its own.
      if (!ADDRESS_PATTERN.test(message.to) || /[\r\n]/.test(message.subject)) {
        log({ event: "mail-failed", reason: "invalid-message" });
        return false;
      }
      try {
        await session(message);
        log({ event: "mail-sent", subject: message.subject });
        return true;
      } catch (error) {
        const reason = error instanceof SmtpReply ? `smtp-${error.code}` : (error as Error).message;
        log({ event: "mail-failed", reason });
        return false;
      }
    },
  };
}
