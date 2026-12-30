# REQ-003: CI keeps the proximity image in its cache

## Acceptance criteria

- AC-1: the cache key comes from the commit that `docker-compose.yml` pins.
- AC-2: a cache hit loads the image and skips the build, so CI pulls nothing from `public.ecr.aws`.
- AC-3: a miss builds the image with retries and saves it for the next run.
