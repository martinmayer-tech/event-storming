// 0000186 REQ-002: EVENT_STORMING_URL takes the web or sync address, with or without a scheme (ADR-0196).
import { describe, expect, it } from "vitest";
import { parseConfig } from "../src/config";

const TOKEN = "esa_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";
const urlOf = (value: string) => parseConfig({ EVENT_STORMING_URL: value, EVENT_STORMING_TOKEN: TOKEN }).url;

describe("req-002-address-forms (0000186)", () => {
  it.each([
    ["event-storming.domain.com", "https://event-storming.domain.com"],
    ["sync.event-storming.domain.com", "https://sync.event-storming.domain.com"],
    ["https://event-storming.domain.com", "https://event-storming.domain.com"],
    ["https://sync.event-storming.domain.com", "https://sync.event-storming.domain.com"],
  ])("AC-1: the domain form %s reads as %s", (value, url) => {
    expect(urlOf(value)).toBe(url);
  });

  it.each([
    ["localhost:1234", "http://localhost:1234"],
    ["127.0.0.1:1234", "http://127.0.0.1:1234"],
    ["http://localhost:1234", "http://localhost:1234"],
    ["localhost:5173", "http://localhost:5173"],
    ["localhost", "http://localhost"],
    ["[::1]:1234", "http://[::1]:1234"],
  ])("AC-2: the local form %s reads as %s", (value, url) => {
    expect(urlOf(value)).toBe(url);
  });

  it.each([
    ["  event-storming.domain.com/  ", "https://event-storming.domain.com"],
    [" https://event-storming.domain.com// ", "https://event-storming.domain.com"],
    ["localhost:5173/", "http://localhost:5173"],
  ])("AC-3: surrounding spaces and a trailing slash go: %j", (value, url) => {
    expect(urlOf(value)).toBe(url);
  });

  it.each(["http://event-storming.domain.com", "http://sync.event-storming.domain.com", "   ", "event storming.com", "ftp://x.com"])(
    "AC-4: refuses %j and names the variable only",
    (value) => {
      expect(() => urlOf(value)).toThrow("EVENT_STORMING_URL is invalid");
    },
  );
});
