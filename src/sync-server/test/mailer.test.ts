import net from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createSmtpMailer, formatMessage, MailConfigError, parseMailConfig } from "../src/mailer";

/** A one-message SMTP server in memory that records what it receives. */
function fakeSmtp(options: { rcptCode?: number } = {}) {
  const received: string[] = [];
  const server = net.createServer((socket) => {
    socket.setEncoding("utf8");
    let data = false;
    let buffer = "";
    socket.write("220 fake ESMTP\r\n");
    socket.on("data", (chunk: string) => {
      buffer += chunk;
      let end: number;
      while ((end = buffer.indexOf("\r\n")) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data) {
          if (line === ".") {
            data = false;
            socket.write("250 queued\r\n");
          } else received.push(line);
          continue;
        }
        received.push(line);
        if (line.startsWith("EHLO")) socket.write("250-fake\r\n250 AUTH PLAIN\r\n");
        else if (line.startsWith("RCPT")) socket.write(`${options.rcptCode ?? 250} ok\r\n`);
        else if (line === "DATA") {
          data = true;
          socket.write("354 go\r\n");
        } else if (line.startsWith("AUTH")) socket.write("235 ok\r\n");
        else if (line === "QUIT") socket.end("221 bye\r\n");
        else socket.write("250 ok\r\n");
      }
    });
  });
  return { server, received };
}

describe("0000160 the sync server's own mail (ADR-0175)", () => {
  const servers: net.Server[] = [];
  afterEach(() => {
    for (const server of servers.splice(0)) server.close();
  });

  async function listen(server: net.Server): Promise<number> {
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    return (server.address() as net.AddressInfo).port;
  }

  it("reads the same SMTP settings as Keycloak, and runs without mail while SMTP_HOST is empty", () => {
    expect(parseMailConfig({})).toBeUndefined();
    expect(parseMailConfig({ SMTP_HOST: "smtp-relay.gmail.com", SMTP_FROM: "es@example.com" })).toEqual({
      host: "smtp-relay.gmail.com",
      port: 587,
      from: "es@example.com",
      user: "",
      password: "",
      starttls: true,
    });
    expect(() => parseMailConfig({ SMTP_HOST: "smtp;id", SMTP_FROM: "es@example.com" })).toThrow(MailConfigError);
    expect(() => parseMailConfig({ SMTP_HOST: "smtp.example.com", SMTP_FROM: "nobody" })).toThrow(MailConfigError);
  });

  it("sends one message, signs in when a user is set, and sends the body as base64", async () => {
    const { server, received } = fakeSmtp();
    const port = await listen(server);
    const logs: Record<string, unknown>[] = [];
    const mailer = createSmtpMailer(
      { host: "127.0.0.1", port, from: "es@example.com", user: "es@example.com", password: "pw", starttls: false },
      (event) => logs.push(event),
    );
    expect(await mailer.send({ to: "support@example.com", subject: "Removal request", text: "Line one\n.\nEnd" })).toBe(true);
    expect(received).toContain("MAIL FROM:<es@example.com>");
    expect(received).toContain("RCPT TO:<support@example.com>");
    expect(received).toContain(`AUTH PLAIN ${btoa("\0es@example.com\0pw")}`);
    expect(received).toContain("Subject: Removal request");
    // QUIT may arrive after send() returns, so the body is every later line but QUIT.
    const body = received.slice(received.indexOf("Content-Transfer-Encoding: base64") + 2).filter((line) => line !== "QUIT");
    expect(atob(body.join(""))).toBe("Line one\n.\nEnd");
    expect(logs).toContainEqual({ event: "mail-sent", subject: "Removal request" });
  });

  it("returns false, and logs the code, when the server refuses the address", async () => {
    const { server } = fakeSmtp({ rcptCode: 550 });
    const port = await listen(server);
    const logs: Record<string, unknown>[] = [];
    const mailer = createSmtpMailer(
      { host: "127.0.0.1", port, from: "es@example.com", user: "", password: "", starttls: false },
      (event) => logs.push(event),
    );
    expect(await mailer.send({ to: "nobody@example.com", subject: "Hi", text: "x" })).toBe(false);
    expect(logs).toContainEqual({ event: "mail-failed", reason: "smtp-550" });
  });

  it("refuses a subject with a line break, and an address with spaces, before it connects", async () => {
    const logs: Record<string, unknown>[] = [];
    const mailer = createSmtpMailer(
      { host: "127.0.0.1", port: 1, from: "es@example.com", user: "", password: "", starttls: false },
      (event) => logs.push(event),
    );
    expect(await mailer.send({ to: "a@example.com", subject: "Hi\r\nBcc: x@example.com", text: "x" })).toBe(false);
    expect(await mailer.send({ to: "a b@example.com", subject: "Hi", text: "x" })).toBe(false);
    expect(logs).toEqual([
      { event: "mail-failed", reason: "invalid-message" },
      { event: "mail-failed", reason: "invalid-message" },
    ]);
  });

  it("encodes a subject with more than ASCII", () => {
    const text = formatMessage("es@example.com", { to: "a@example.com", subject: "Café", text: "x" });
    expect(text).toContain(`Subject: =?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode("Café")))}?=`);
  });
});
