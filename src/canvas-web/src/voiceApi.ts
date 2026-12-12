import type { BearerSource } from "./auth";
/** Client for the ICE server route of proximity voice (ADR-0036, src/sync-server/docs/openapi.yaml). */

/** One STUN or TURN entry, as `RTCPeerConnection` takes it. */
export interface IceServer {
  urls: string[];
  username?: string;
  credential?: string;
}

export interface VoiceApi {
  /** The ICE servers for this canvas. The TURN credential lasts one hour. */
  iceServers(): Promise<IceServer[]>;
}

export class VoiceApiError extends Error {
  /** @param status The HTTP status of the refusal, or 0 for a response of a bad shape. */
  constructor(readonly status: number) {
    super(`The ICE server call failed (${status}).`);
    this.name = "VoiceApiError";
  }
}

const ICE_URL = /^(stun|turn|turns):\S+$/;
const MAX_URLS = 10;
const MAX_URL_LENGTH = 256;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIceServer(value: unknown): value is IceServer {
  if (!isRecord(value)) return false;
  const { urls, username, credential } = value;
  return (
    Array.isArray(urls) &&
    urls.length > 0 &&
    urls.length <= MAX_URLS &&
    urls.every((url) => typeof url === "string" && url.length <= MAX_URL_LENGTH && ICE_URL.test(url)) &&
    (username === undefined || typeof username === "string") &&
    (credential === undefined || typeof credential === "string")
  );
}

/** Keeps only the fields of the schema. */
function cleanIceServer({ urls, username, credential }: IceServer): IceServer {
  return {
    urls: [...urls],
    ...(username === undefined ? {} : { username }),
    ...(credential === undefined ? {} : { credential }),
  };
}

/** Builds the ICE client. It calls the route with the bearer token, as `chatApi.ts` does. */
export function createVoiceApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): VoiceApi {
  const path = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/voice/ice-servers`;
  return {
    async iceServers() {
      const response = await doFetch(path, {
        method: "GET",
        headers: new Headers({ Authorization: `Bearer ${await getToken()}` }),
      });
      if (!response.ok) throw new VoiceApiError(response.status);
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new VoiceApiError(0);
      }
      if (!isRecord(body) || !Array.isArray(body.iceServers) || !body.iceServers.every(isIceServer)) {
        throw new VoiceApiError(0);
      }
      return body.iceServers.map(cleanIceServer);
    },
  };
}
