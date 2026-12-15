# syntax=docker/dockerfile:1.7
# Build context = backend/ . One image build, two runnable targets:
#   docker build -f Dockerfile --target api    -t engimeet-api    backend
#   docker build -f Dockerfile --target worker -t engimeet-worker backend
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.34.9 --activate
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
COPY tsconfig.json tsup.config.ts ./
COPY src src
RUN pnpm build
RUN pnpm prune --prod

FROM node:22-alpine AS runtime-base
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache tini && addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/dist ./dist
COPY --chown=app:app package.json ./
USER app
ENTRYPOINT ["/sbin/tini", "--"]

FROM runtime-base AS api
EXPOSE 5000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=5 CMD wget -qO- http://localhost:5000/health || exit 1
CMD ["node", "dist/server.js"]

FROM runtime-base AS worker
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD ps -o comm | grep -q node || exit 1
CMD ["node", "dist/worker.js"]
