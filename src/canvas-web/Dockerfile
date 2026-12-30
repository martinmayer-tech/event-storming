# Build context: repository root.
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
# The lockfile names the proximity SDK file, so every install needs it (ADR-0213).
COPY vendor vendor
COPY src/board-model/package.json src/board-model/
COPY src/canvas-web/package.json src/canvas-web/
RUN pnpm install --frozen-lockfile --filter @event-storming/canvas-web...
COPY src/board-model src/board-model
COPY src/canvas-web src/canvas-web
# The page shows the product version and the commit of the build (0000213, ADR-0215).
COPY product.yml ./
ARG APP_COMMIT=""
ENV APP_COMMIT=${APP_COMMIT}
ARG VITE_SYNC_URL=""
ENV VITE_SYNC_URL=${VITE_SYNC_URL}
ARG VITE_OIDC_AUTHORITY=""
ENV VITE_OIDC_AUTHORITY=${VITE_OIDC_AUTHORITY}
ARG VITE_OIDC_CLIENT_ID=""
ENV VITE_OIDC_CLIENT_ID=${VITE_OIDC_CLIENT_ID}
# Extra origins for an identity provider that spreads its endpoints, separated by commas.
ARG VITE_CONNECT_ORIGINS=""
ENV VITE_CONNECT_ORIGINS=${VITE_CONNECT_ORIGINS}
RUN pnpm --filter @event-storming/canvas-web build
# The response headers name the same servers as the page (ADR-0155).
RUN node --experimental-strip-types --input-type=module -e \
  "import { nginxHeaders } from './src/canvas-web/securityHeaders.ts'; process.stdout.write(nginxHeaders(process.env))" \
  > security-headers.conf
# The discovery file names the same sync server as the page (ADR-0196).
RUN node --experimental-strip-types --input-type=module -e \
  "import { nginxDiscovery } from './src/canvas-web/discovery.ts'; process.stdout.write(nginxDiscovery(process.env))" \
  > discovery.conf

FROM nginx:1.30.9-alpine
COPY src/canvas-web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/discovery.conf /etc/nginx/discovery.conf
COPY --from=build /app/src/canvas-web/dist /usr/share/nginx/html
EXPOSE 5173
