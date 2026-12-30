# The tools that save the databases and prove each backup with a restore drill (ADR-0165, ADR-0214).
# The drill loads each canvas with Yjs, so the image holds Node.js and pinned Yjs packages (MIT licence).
FROM postgres:16-alpine
RUN apk add --no-cache nodejs npm \
  && mkdir /drill \
  && cd /drill \
  && echo '{"private":true,"type":"module"}' >package.json \
  && npm install --omit=dev --no-audit --no-fund --save-exact yjs@13.6.33 lib0@0.2.120 \
  && npm cache clean --force \
  && apk del npm
