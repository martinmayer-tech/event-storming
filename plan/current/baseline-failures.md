# Baseline failures

None. The first clean-clone run failed 58 database tests because PostgreSQL on port 5432 was down after a container restart. With the database back, the full suite passed 1218 tests and skipped 1. PR #110 left `main` at 1217 passed and 1 skipped.
