# Build context: repository root.
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY src/board-model/package.json src/board-model/
COPY src/canvas-web/package.json src/canvas-web/
RUN pnpm install --frozen-lockfile --filter @event-storming/canvas-web...
COPY src/board-model src/board-model
COPY src/canvas-web src/canvas-web
ARG VITE_SYNC_URL=""
ENV VITE_SYNC_URL=${VITE_SYNC_URL}
ARG VITE_OIDC_AUTHORITY=""
ENV VITE_OIDC_AUTHORITY=${VITE_OIDC_AUTHORITY}
ARG VITE_OIDC_CLIENT_ID=""
ENV VITE_OIDC_CLIENT_ID=${VITE_OIDC_CLIENT_ID}
RUN pnpm --filter @event-storming/canvas-web build

FROM nginx:1.30.9-alpine
COPY src/canvas-web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/src/canvas-web/dist /usr/share/nginx/html
EXPOSE 5173
