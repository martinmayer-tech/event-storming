# Baseline failures

None inherited. The first clean-clone run failed 1 test, `update-check.test.ts` "x of NaN leaves the stored state unchanged". Local progress tests ran against the same test database at that time and reset it. The full suite then ran alone, and every test passed.
