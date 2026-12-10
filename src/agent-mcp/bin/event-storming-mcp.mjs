#!/usr/bin/env node
// Runs the TypeScript source through tsx, as the sync server does (ADR-0022).
// board-model exports TypeScript source, so a plain tsc build would not run under Node.
import { register } from "tsx/esm/api";

register();
await import("../src/main.ts");
