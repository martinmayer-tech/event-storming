import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHistoryApi } from "./historyApi";
import { createSnapshotApi } from "./snapshotApi";
import { createBoardFilesApi } from "./boardFilesApi";
import { createConversationApi } from "./conversationApi";
import { createProximityApi } from "./proximity";
import { actionStatusOf, CALLBACK_PATH, SignInError, startAuth, type AuthSession } from "./auth";
import { clearLocalCopies, createLocalStore, signOutInOrder, subjectFromToken } from "./localStore";
import { createOidcClient } from "./oidcClient";
import { apiBaseFromSyncUrl, createShareApi } from "./shareApi";
import { openCanvas } from "./session";
import {
  clearAllTutorialProgress,
  createSyncedTutorialProgress,
  createTutorialProgress,
  pullTutorialProgress,
} from "./tutorialProgress";
import { createTutorialProgressApi } from "./tutorialProgressApi";
import { blockEmailChange, confirmEmailChange, createSetupApi, createTeamApi, tokenHasSetupRole } from "./teamApi";
import { createCanvasListApi } from "./canvasListApi";
import { BlockEmailChangePage } from "./BlockEmailChangePage";
import { ConfirmEmailPage } from "./ConfirmEmailPage";
import { UserMenu } from "./UserMenu";
import { templateFromSearch } from "./templateSeed";
// The app serves its fonts itself, so the strict policy holds (ADR-0155, ADR-0179).
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "./tokens.css";
import "./styles.css";

/**
 * The pages load as their own chunks, so the home page never fetches the board and its PixiJS renderer
 * (ADR-0186). Each import starts as soon as the path is known, beside the sign-in.
 */
const loadCanvasPage = () => import("./CanvasPage");
const loadTeamPage = () => import("./TeamPage");
const loadAgentTokensPage = () => import("./AgentTokensPage");
const loadAccountPage = () => import("./AccountPage");
const loadSetupPage = () => import("./SetupPage");
const loadHomePage = () => import("./HomePage");

/** The Agent tokens page of the admin centre (ADR-0194). */
const AGENT_TOKENS_PATH = /^\/team\/agent-tokens\/?$/;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;

/** Reads the canvas id from `/c/{canvasId}`, or returns null for any other path. */
function canvasIdFromPath(pathname: string): string | null {
  const candidate = /^\/c\/([^/]+)\/?$/.exec(pathname)?.[1];
  return candidate && CANVAS_ID_PATTERN.test(candidate) ? candidate : null;
}

/**
 * `/new` makes a new canvas id and opens it, as `/` did before the home page (ADR-0181).
 * The first person to open a canvas owns it, so the server claims it on the first visit.
 */
function newCanvasId(): string {
  const canvasId = crypto.randomUUID().toLowerCase();
  window.history.replaceState(null, "", `/c/${canvasId}`);
  return canvasId;
}

const syncUrl =
  import.meta.env.VITE_SYNC_URL || `ws://${window.location.hostname}:1234`;
const oidcClient = createOidcClient({
  authority:
    import.meta.env.VITE_OIDC_AUTHORITY || "http://localhost:8080/realms/eventstorming",
  clientId: import.meta.env.VITE_OIDC_CLIENT_ID || "canvas-web",
  origin: window.location.origin,
});

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing #root element");
}
const root = createRoot(rootElement);

async function boot(): Promise<void> {
  const apiBase = import.meta.env.VITE_API_URL || apiBaseFromSyncUrl(syncUrl);
  // The block link works signed out, so it comes before sign-in (0000161).
  if (/^\/team\/block-email-change\/?$/.test(window.location.pathname)) {
    const token = new URLSearchParams(window.location.search).get("token");
    const block = (value: string) => blockEmailChange(apiBase, value);
    root.render(
      <StrictMode>
        <BlockEmailChangePage token={token} block={block} />
      </StrictMode>,
    );
    return;
  }
  // The link to a new address works signed out too, as it may open in another browser (ADR-0182).
  if (/^\/account\/confirm-email\/?$/.test(window.location.pathname)) {
    const token = new URLSearchParams(window.location.search).get("token");
    const confirm = (value: string) => confirmEmailChange(apiBase, value);
    root.render(
      <StrictMode>
        <ConfirmEmailPage token={token} confirm={confirm} />
      </StrictMode>,
    );
    return;
  }
  // A password change comes back through the callback with its outcome (ADR-0182).
  const passwordStatus = window.location.pathname === CALLBACK_PATH ? actionStatusOf(window.location.search) : null;
  const startPath = window.location.pathname;
  const pagePromise = /^\/team\/?$/.test(startPath)
    ? loadTeamPage()
    : AGENT_TOKENS_PATH.test(startPath)
      ? loadAgentTokensPage()
      : /^\/account\/?$/.test(startPath)
        ? loadAccountPage()
        : /^\/new\/?$/.test(startPath) || canvasIdFromPath(startPath) !== null
          ? loadCanvasPage()
          : startPath === CALLBACK_PATH
            ? null
            : loadHomePage();
  // An early import that fails is retried where the page needs it, so it never stops the sign-in.
  pagePromise?.catch(() => undefined);
  const auth = await startAuth(oidcClient, window.location, (path) =>
    window.history.replaceState(null, "", path),
  );
  if (!auth) {
    // The page is on its way to the identity provider.
    return;
  }
  // An invited account finishes its set-up before any other page (ADR-0233).
  if (tokenHasSetupRole(auth.currentAccessToken())) {
    const { SetupPage } = await loadSetupPage();
    const returnTo = `${window.location.pathname}${window.location.search}`;
    root.render(
      <StrictMode>
        <SetupPage
          api={createSetupApi(apiBase, () => auth.getAccessToken())}
          onDone={() => {
            // The renewed token no longer holds the role and carries the chosen username.
            void auth
              .getAccessToken({ forceRenewal: true })
              .catch(() => undefined)
              .then(() => window.location.assign(returnTo));
          }}
          signInAgain={() => void auth.signOut()}
        />
      </StrictMode>,
    );
    return;
  }
  const teamApi = createTeamApi(apiBase, () => auth.getAccessToken());
  const pathname = window.location.pathname;
  const isTeam = /^\/team\/?$/.test(pathname);
  const isAgentTokens = AGENT_TOKENS_PATH.test(pathname);
  const isAccount = /^\/account\/?$/.test(pathname);
  const isNew = /^\/new\/?$/.test(pathname);
  const pathCanvasId = canvasIdFromPath(pathname);
  // The team page and the home page open no canvas (ADR-0171, ADR-0181).
  if (isTeam || isAgentTokens || isAccount || (!isNew && pathCanvasId === null)) {
    const pageAccount: AuthSession = {
      username: auth.username,
      getAccessToken: (options) => auth.getAccessToken(options),
      currentAccessToken: () => auth.currentAccessToken(),
      async signOut() {
        await signOutInOrder({
          stopSession: () => undefined,
          closeStore: async () => undefined,
          clearCopies: async () => {
            clearAllTutorialProgress();
            await clearLocalCopies([]);
          },
          leave: () => auth.signOut(),
        });
      },
    };
    const account = <UserMenu session={pageAccount} teamApi={teamApi} />;
    if (isAccount) {
      const { AccountPage } = await loadAccountPage();
      root.render(
        <StrictMode>
          <AccountPage
            api={teamApi}
            username={auth.username}
            profile={auth.profile ?? {}}
            changePassword={() => auth.startAction?.("UPDATE_PASSWORD", "/account") ?? Promise.reject(new Error("no actions"))}
            passwordStatus={passwordStatus}
            account={account}
          />
        </StrictMode>,
      );
      return;
    }
    if (isTeam) {
      const { TeamPage } = await loadTeamPage();
      root.render(
        <StrictMode>
          <TeamPage api={teamApi} account={account} />
        </StrictMode>,
      );
      return;
    }
    if (isAgentTokens) {
      const { AgentTokensPage } = await loadAgentTokensPage();
      root.render(
        <StrictMode>
          <AgentTokensPage api={teamApi} account={account} />
        </StrictMode>,
      );
      return;
    }
    // Any other path shows the home page at `/`.
    if (pathname !== "/") window.history.replaceState(null, "", "/");
    const canvasListApi = createCanvasListApi(apiBase, () => auth.getAccessToken());
    const { HomePage } = await loadHomePage();
    root.render(
      <StrictMode>
        <HomePage api={canvasListApi} account={account} teamApi={teamApi} />
      </StrictMode>,
    );
    return;
  }
  // A new board may start from a template. The new address drops the query (ADR-0193).
  const template = isNew ? templateFromSearch(window.location.search) : undefined;
  const canvasId = pathCanvasId ?? newCanvasId();
  const subject = subjectFromToken(auth.currentAccessToken());
  // Without a subject or IndexedDB, the page runs without a local copy (ADR-0017).
  const store = subject ? createLocalStore(subject, canvasId) : null;
  const localProgress = subject ? createTutorialProgress(subject, canvasId) : undefined;
  const progressApi = createTutorialProgressApi(apiBase, canvasId, () => auth.getAccessToken());
  // The server record reaches the browser copy before the panel reads it (ADR-0045).
  const [session, { CanvasPage }] = await Promise.all([
    openCanvas(canvasId, syncUrl, (options) => auth.getAccessToken(options), store),
    loadCanvasPage(),
    localProgress ? pullTutorialProgress(localProgress, progressApi) : undefined,
  ]);
  // Sign-out stops the session, then deletes every local copy before the page leaves for the identity provider.
  const account: AuthSession = {
    username: auth.username,
    getAccessToken: (options) => auth.getAccessToken(options),
    currentAccessToken: () => auth.currentAccessToken(),
    async signOut() {
      await signOutInOrder({
        stopSession: () => session.destroy(),
        closeStore: async () => store?.close(),
        clearCopies: async () => {
          // Tutorial progress goes with the local copies (ADR-0038).
          clearAllTutorialProgress();
          await clearLocalCopies(store ? [store.databaseName] : []);
        },
        leave: () => auth.signOut(),
      });
    },
  };
  const shareApi = createShareApi(
    apiBase,
    canvasId,
    () => auth.getAccessToken(),
  );
  const historyApi = createHistoryApi(
    apiBase,
    canvasId,
    () => auth.getAccessToken(),
  );
  const snapshotApi = createSnapshotApi(
    apiBase,
    canvasId,
    () => auth.getAccessToken(),
  );
  const filesApi = createBoardFilesApi({ baseUrl: apiBase, canvasId, getToken: () => auth.getAccessToken() });
  const conversationApi = createConversationApi(apiBase, canvasId, () => auth.getAccessToken());
  const proximity = {
    api: createProximityApi(apiBase, canvasId, () => auth.getAccessToken()),
    accessToken: () => auth.getAccessToken(),
  };
  root.render(
    <StrictMode>
      <CanvasPage
        canvasId={canvasId}
        session={session}
        shareApi={shareApi}
        historyApi={historyApi}
        snapshotApi={snapshotApi}
        filesApi={filesApi}
        conversationApi={conversationApi}
        proximity={proximity}
        tutorialProgress={localProgress ? createSyncedTutorialProgress(localProgress, progressApi) : undefined}
        account={account}
        teamApi={teamApi}
        template={template}
      />
    </StrictMode>,
  );
}

boot().catch((error: unknown) => {
  const message = error instanceof SignInError ? "Sign-in failed." : "The app could not start.";
  root.render(
    <main className="sign-in-error" role="alert">
      <p>{message}</p>
      <a href="/">Sign in again</a>
    </main>,
  );
});
