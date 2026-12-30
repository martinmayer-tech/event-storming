# Build context: repository root.
FROM node:22-slim AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
# The lockfile names the proximity SDK file, so every install needs it (ADR-0213).
COPY vendor vendor
COPY src/board-model/package.json src/board-model/
COPY src/sync-server/package.json src/sync-server/
RUN pnpm install --frozen-lockfile --filter @event-storming/sync-server...
COPY src/board-model src/board-model
COPY src/sync-server src/sync-server
# GET /api/v1/version answers the product version and the commit of the build (0000213, ADR-0215).
COPY product.yml ./
ARG APP_COMMIT=""
ENV APP_COMMIT=${APP_COMMIT}
ENV NODE_ENV=production PORT=1234
EXPOSE 1234
WORKDIR /app/src/sync-server
USER node
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD node -e "fetch('http://127.0.0.1:1234/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["./node_modules/.bin/tsx", "src/main.ts"]
