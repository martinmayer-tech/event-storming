// 0000147, 0000148, and 0000150 REQ-001: two browsers use the server of deploy/server and talk through its relay.
// The test then restores a backup from the copies in an emulator of Azure Storage (ADR-0164, ADR-0165, ADR-0167).
// 0000156 REQ-001: team-setup.sh makes an Owner, whose team page sends a set-up email through SMTP (ADR-0172).
import { randomBytes } from "node:crypto";
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { openStickies } from "../auth/board";
import type { TestUser } from "../auth/signIn";
import { joinVoice, share, talkingWith } from "../voice/panel";
import { CANVAS_ORIGIN, IDENTITY_ORIGIN, MAILPIT_ORIGIN, SYNC_ORIGIN, startStack, type Stack } from "./stack";

interface VoiceStats {
  localType?: string;
  remoteType?: string;
  relayProtocol?: string;
  packetsReceived: number;
  audioEnergy: number;
}

let stack: Stack;
const browsers: Browser[] = [];

test.beforeAll(() => {
  stack = startStack();
});

test.afterAll(async () => {
  for (const browser of browsers) await browser.close();
  stack?.stop();
});

/** Adds a person with the script of the server, and signs in for the first time with the printed password. */
async function firstSignIn(page: Page, user: TestUser, url: string): Promise<void> {
  const password = stack.script("add-user.sh", user, `${user}@example.test`, user, "Test").match(/first sign-in: (\w+)/)?.[1];
  expect(password).toBeTruthy();
  await page.goto(url);
  await page.locator("#username").fill(user);
  await page.locator("#password").fill(password!);
  await page.locator("#kc-login").click();
  // Keycloak asks for a new password before it lets the person in.
  const chosen = randomBytes(12).toString("hex");
  await page.locator("#password-new").fill(chosen);
  await page.locator("#password-confirm").fill(chosen);
  await page.locator("[type=submit]").click();
  await expect(page.getByTestId("user-menu")).toContainText(user, { timeout: 30_000 });
}

/** Counts the stored canvases and the people of the sign-in service. */
function storedCounts(): string[] {
  const count = (service: string, user: string, query: string) =>
    stack.script("compose.sh", "exec", "-T", service, "psql", "-U", user, "-Atc", query).trim();
  return [count("postgres", "eventstorming", "select count(*) from canvas_documents"), count("identity-db", "keycloak", "select count(*) from user_entity where email like '%@example.test'")];
}

/** Opens a browser of its own whose network allows no direct route, only the TURN relay. */
async function openBrowser(user: TestUser, canvasId: string): Promise<Page> {
  const browser = await chromium.launch({ args: stack.browserArgs });
  browsers.push(browser);
  const context = await browser.newContext({ permissions: ["microphone"] });
  await context.addInitScript(() => {
    const Native = window.RTCPeerConnection;
    const peers: RTCPeerConnection[] = [];
    Object.assign(window, { rehearsalPeers: peers });
    window.RTCPeerConnection = class extends Native {
      constructor(config?: RTCConfiguration) {
        super({ ...config, iceTransportPolicy: "relay" });
        peers.push(this);
      }
    };
  });
  const page = await context.newPage();
  await firstSignIn(page, user, `${CANVAS_ORIGIN}/c/${canvasId}`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
  // The add form and the sticky list live in the Stickies side panel (ADR-0183).
  await openStickies(page);
  return page;
}

/** Reads the route and the received audio of the one open voice link. */
function voiceStats(page: Page): Promise<VoiceStats> {
  return page.evaluate(async () => {
    const peers = (window as unknown as { rehearsalPeers: RTCPeerConnection[] }).rehearsalPeers;
    const result: VoiceStats = { packetsReceived: 0, audioEnergy: 0 };
    for (const peer of peers.filter((candidate) => candidate.connectionState === "connected")) {
      const report = await peer.getStats();
      for (const entry of report.values()) {
        if (entry.type === "inbound-rtp" && entry.kind === "audio") {
          result.packetsReceived += entry.packetsReceived;
          result.audioEnergy += entry.totalAudioEnergy;
        }
        if (entry.type === "candidate-pair" && entry.nominated && entry.state === "succeeded") {
          const local = report.get(entry.localCandidateId);
          result.localType = local?.candidateType;
          result.relayProtocol = local?.relayProtocol;
          result.remoteType = report.get(entry.remoteCandidateId)?.candidateType;
        }
      }
    }
    return result;
  });
}

test("REQ-001: two people sign in, edit, and talk through the relay of the production stack", async () => {
  const canvasId = `rehearsal-${randomBytes(5).toString("hex")}`;
  const alice = await openBrowser("alice", canvasId);
  await share(alice, "bob@example.test");
  const bob = await openBrowser("bob", canvasId);

  // AC-1: the page and the sync server answer over TLS with the security headers.
  const headers = await alice.evaluate(async () => Object.fromEntries((await fetch("/")).headers));
  expect(headers["content-security-policy"]).toContain(`connect-src 'self' ${SYNC_ORIGIN.replace("https", "wss")} ${SYNC_ORIGIN}`);
  expect(headers["strict-transport-security"]).toContain("max-age=");

  // 0000186 AC-2: through Caddy, the web address names the sync server in its discovery file (ADR-0196).
  const discovery = await alice.evaluate(async () => {
    const response = await fetch("/.well-known/event-storming.json");
    return { type: response.headers.get("content-type"), body: (await response.json()) as unknown };
  });
  expect(discovery.type).toMatch(/^application\/json/);
  expect(discovery.body).toMatchObject({ apiVersion: "v1", apiUrl: SYNC_ORIGIN, syncUrl: SYNC_ORIGIN.replace("https", "wss") });

  // AC-1: an edit of one person reaches the other browser.
  await alice.getByLabel("Sticky text").fill("Deployed");
  await alice.getByRole("button", { name: "Add sticky" }).click();
  await expect(bob.getByRole("list", { name: "Stickies" })).toContainText("Deployed", { timeout: 10_000 });

  // AC-2: both browsers may use the relay only, as behind two strict firewalls, and still hear each other.
  for (const page of [alice, bob]) await joinVoice(page);
  await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: 20_000 });
  await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: 20_000 });
  for (const page of [alice, bob]) {
    await expect.poll(async () => (await voiceStats(page)).packetsReceived, { timeout: 20_000 }).toBeGreaterThan(100);
    const stats = await voiceStats(page);
    expect(stats).toMatchObject({ localType: "relay", remoteType: "relay", relayProtocol: "tls" });
    // The fake microphone sends a tone, so silence means that no real audio arrived.
    expect(stats.audioEnergy).toBeGreaterThan(0);
  }

  // The admin pages of the sign-in service answer nobody from outside.
  for (const route of ["/admin/", "/realms/master/.well-known/openid-configuration"]) {
    const visit = await alice.context().newPage();
    expect((await visit.goto(`${IDENTITY_ORIGIN}${route}`))?.status()).toBe(404);
    await visit.close();
  }

  // AC-3: the same credential opens no way to another private address.
  await alice.evaluate(async () => {
    const [link] = (window as unknown as { rehearsalPeers: RTCPeerConnection[] }).rehearsalPeers;
    const near = new RTCPeerConnection(link?.getConfiguration());
    const far = new RTCPeerConnection();
    near.createDataChannel("probe");
    await near.setLocalDescription();
    await far.setRemoteDescription(near.localDescription!);
    await far.setLocalDescription();
    await near.setRemoteDescription(far.localDescription!);
    await near.addIceCandidate({ candidate: "candidate:1 1 udp 2122260223 10.11.12.13 5432 typ host", sdpMid: "0", sdpMLineIndex: 0 });
  });
  await expect.poll(() => stack.script("compose.sh", "logs", "--no-color", "coturn"), { timeout: 20_000 }).toContain("A peer IP 10.11.12.13 denied in the range: 10.0.0.0-10.255.255.255");

  // 0000156 AC-3 and AC-4: the script makes alice an Owner, and her team page sends the set-up email.
  expect(stack.script("team-setup.sh", "alice")).toContain("alice is an Owner.");
  const team = await alice.context().newPage();
  await team.goto(`${CANVAS_ORIGIN}/team`);
  const people = team.getByRole("table", { name: "People" });
  await expect(people.getByRole("row").filter({ hasText: "alice" })).toContainText("Owner", { timeout: 30_000 });
  await expect(people.getByRole("row").filter({ hasText: "bob" })).toContainText("Member");
  // 0000163: the add form opens in a dialog (ADR-0179).
  await team.getByRole("button", { name: "Add a person" }).click();
  const form = team.getByRole("dialog", { name: "Add a person" }).getByRole("form", { name: "Add a person" });
  await form.getByLabel("User name").fill("dave");
  await form.getByLabel("Email").fill("dave@example.test");
  await form.getByLabel("First name").fill("Dave");
  await form.getByLabel("Last name").fill("Test");
  await form.getByRole("button", { name: "Add and send the email" }).click();
  await expect(team.getByText("Added dave. They'll get an email inviting them to set a password.")).toBeVisible();
  // 0000158 AC-1 and AC-3: the server realm words it as an invitation (ADR-0173).
  const inbox = async () => {
    const answer = await fetch(`${MAILPIT_ORIGIN}/api/v1/search?query=${encodeURIComponent("to:dave@example.test")}`);
    return ((await answer.json()) as { messages: { Subject: string }[] }).messages.map((message) => message.Subject);
  };
  await expect.poll(inbox, { timeout: 20_000 }).toEqual(["Your invitation to EventStorming"]);
  await team.close();

  // 0000148 AC-3 and 0000150 AC-1: the encrypted copies of a backup bring back both databases.
  for (const browser of browsers.splice(0)) await browser.close();
  // alice, bob, and dave.
  await expect.poll(storedCounts, { timeout: 20_000 }).toEqual(["1", "3"]);
  const backup = stack.script("compose.sh", "exec", "-T", "backup", "sh", "/backup.sh", "now").trim();
  // 0000208: the restore drill loaded the backup into a scratch server, and the heartbeat below needs it to pass (ADR-0214).
  expect(stack.script("compose.sh", "exec", "-T", "backup", "cat", `/backups/${backup}-drill.txt`)).toMatch(/^result=passed\nmigrations=\d+\ncanvases=1\nstickies=\d+\nusers=\d+\n/);
  const offsite = (...command: string[]) => stack.script("compose.sh", "exec", "-T", "offsite", ...command);
  // Terraform creates the container in Azure. Here the test does it, with a right that the server never has.
  stack.script("compose.sh", "exec", "-T", "-e", "RCLONE_CONFIG_AZURE_NO_CHECK_CONTAINER=false", "offsite", "rclone", "mkdir", "azure:backups");
  expect(offsite("sh", "/offsite.sh", "once")).toContain(`copied ${backup}-identity.dump.age`);
  expect(stack.script("compose.sh", "logs", "--no-color", "canvas-web")).toContain("GET /heartbeat ");
  for (const name of ["canvas", "identity"].map((part) => `${backup}-${part}.dump`)) {
    expect(offsite("sh", "-c", `rclone cat azure:backups/${name}.age | head -c 21`)).toBe("age-encryption.org/v1");
    // The server loses its own file, and a person brings the copy back with the secret key.
    const fetch = `rm /restored/${name}; rclone copyto azure:backups/${name}.age /tmp/copy; printf %s "$KEY" | age -d -i - -o /restored/${name} /tmp/copy`;
    stack.script("compose.sh", "run", "--rm", "--no-deps", "-T", "-e", `KEY=${stack.secretKey}`, "-v", `${stack.backups}:/restored`, "--entrypoint", "sh", "offsite", "-ec", fetch);
  }
  stack.script("compose.sh", "exec", "-T", "postgres", "psql", "-U", "eventstorming", "-c", "delete from canvas_documents");
  stack.script("compose.sh", "exec", "-T", "identity-db", "psql", "-U", "keycloak", "-c", "delete from credential; update user_entity set email = null");
  expect(storedCounts()).toEqual(["0", "0"]);
  stack.script("restore.sh", backup);
  expect(storedCounts()).toEqual(["1", "3"]);
  // 0000208: the restore starts a new epoch, so a page from before it reloads instead of merging (ADR-0214).
  const epoch = stack.script("compose.sh", "exec", "-T", "postgres", "psql", "-U", "eventstorming", "-At", "-c", "select epoch from restore_epoch");
  expect(epoch.trim()).toMatch(new RegExp(`^\\d{8}T\\d{6}Z-from-${backup}$`));
  stack.script("remove-user.sh", "bob");
  expect(storedCounts()).toEqual(["1", "2"]);
});
