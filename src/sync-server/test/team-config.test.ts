import { describe, expect, it, vi } from "vitest";
import { parseTeamConfig, TeamConfigError } from "../src/teamConfig";

const issuer = "http://localhost:8080/realms/eventstorming";
const origins = ["http://localhost:5173"];

function tokenAnswer(): Response {
  return new Response(JSON.stringify({ access_token: "t", expires_in: 60 }), { status: 200 });
}

describe("0000153 REQ-001 team settings (ADR-0169)", () => {
  it("turns the team API off without a client secret", () => {
    expect(parseTeamConfig({}, issuer, origins)).toBeUndefined();
    expect(parseTeamConfig({ TEAM_CLIENT_SECRET: "  " }, issuer, origins)).toBeUndefined();
  });

  it("refuses an issuer without a realm, or a bad KEYCLOAK_URL, and never names the secret", () => {
    const secret = { TEAM_CLIENT_SECRET: "sentinel-secret" };
    expect(() => parseTeamConfig(secret, "http://localhost:8080/other", origins)).toThrow(TeamConfigError);
    try {
      parseTeamConfig({ ...secret, KEYCLOAK_URL: "keycloak:8080" }, issuer, origins);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(TeamConfigError);
      expect(String(error)).toContain("KEYCLOAK_URL");
      expect(String(error)).not.toContain("sentinel-secret");
    }
  });

  it("calls Keycloak at KEYCLOAK_URL, or else at the start of the issuer, in the issuer's realm", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      calls.push(String(url));
      return calls.length === 1 ? tokenAnswer() : new Response("null", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const inside = parseTeamConfig({ TEAM_CLIENT_SECRET: "s", KEYCLOAK_URL: "http://identity:8080/" }, issuer, origins);
      expect(await inside?.get("00000000-0000-4000-8000-000000000000")).toBeNull();
      expect(calls).toEqual([
        "http://identity:8080/realms/eventstorming/protocol/openid-connect/token",
        "http://identity:8080/admin/realms/eventstorming/users/00000000-0000-4000-8000-000000000000",
      ]);
      calls.length = 0;
      const fromIssuer = parseTeamConfig({ TEAM_CLIENT_SECRET: "s" }, issuer, origins);
      await fromIssuer?.get("00000000-0000-4000-8000-000000000000");
      expect(calls[0]).toBe("http://localhost:8080/realms/eventstorming/protocol/openid-connect/token");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
