---
title: "Verification Report - 0000104-web-subject-utf8-decode"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000104-web-subject-utf8-decode

## Started

- The hunt pass 10 probe `subject.mts` ran the canvas-web `localStore.ts` module in Node with UTF-8 tokens.

## Run

1. Before the fix, "jösé" read as "jÃ¶sÃ©", and 200 "é" characters gave null.
2. After the fix, "jösé", "用户-42", and 200 "é" characters read back unchanged.
3. The database name for "jösé" matched `es-canvas:j%C3%B6s%C3%A9:c1`.
4. The unit test failed on the old code and passes on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Module probe and unit test | verified | Steps 1 to 4. `src/canvas-web/test/local-store.test.ts:136`. |
