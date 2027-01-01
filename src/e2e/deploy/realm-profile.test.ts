import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../../..");
const profile = JSON.parse(readFileSync(path.join(root, "deploy/server/user-profile.json"), "utf8"));
const REALMS = ["deploy/keycloak/eventstorming-realm.json", "deploy/server/realm/eventstorming-realm.json"];

interface Attribute {
  name: string;
  required?: unknown;
  validations?: { pattern?: { pattern: string } };
}

describe("0000229 REQ-004 and REQ-005: the username policy in both realms (ADR-0234)", () => {
  it.each(REALMS)("AC-1: %s holds username edits, the set-up role, and the same user profile", (file) => {
    const realm = JSON.parse(readFileSync(path.join(root, file), "utf8"));
    expect(realm.editUsernameAllowed).toBe(true);
    expect(realm.roles.realm.map((role: { name: string }) => role.name)).toContain("account-setup");
    const [provider] = realm.components["org.keycloak.userprofile.UserProfileProvider"];
    expect(provider.providerId).toBe("declarative-user-profile");
    expect(JSON.parse(provider.config["kc.user.profile.config"][0])).toEqual(profile);
  });

  it("REQ-004 AC-3: the profile keeps names optional and refuses short names and service-account names", () => {
    const attributes: Attribute[] = profile.attributes;
    const byName = new Map(attributes.map((attribute) => [attribute.name, attribute]));
    expect(byName.get("firstName")?.required).toBeUndefined();
    expect(byName.get("lastName")?.required).toBeUndefined();
    expect(byName.get("email")?.required).toEqual({ roles: ["user"] });
    const rule = new RegExp(byName.get("username")?.validations?.pattern?.pattern ?? "$^");
    for (const good of ["alice", "alice.b-2", "a_b"]) expect(rule.test(good)).toBe(true);
    for (const bad of ["ab", "Alice", "-a", "service-account-sync", "a".repeat(65)]) expect(rule.test(bad)).toBe(false);
  });

  it.each([["ab"], ["service-account-x"], ["Alice"]])("REQ-005 AC-4: add-user.sh refuses %s before it calls anything", (name) => {
    const result = spawnSync(path.join(root, "deploy/server/add-user.sh"), [name, "a@example.com", "A", "B"], {
      encoding: "utf8",
      env: { PATH: "/usr/bin:/bin" },
    });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Not a username");
  });
});
