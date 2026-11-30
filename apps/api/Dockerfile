# Build context = repository root:  docker build -f apps/api/Dockerfile -t webtivora-api .
# ---------- build: compile the shared package and the API ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace=@webtivora/shared --workspace=@webtivora/api --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build:shared && npm run build -w @webtivora/api

# ---------- production dependencies only (no test tools, no TypeScript compiler) ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --omit=dev --workspace=@webtivora/shared --workspace=@webtivora/api --include-workspace-root

# ---------- runtime ----------
FROM node:22-alpine AS run
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/apps/api/dist ./apps/api/dist
# Source + scripts are kept so one-off commands work in the container: `npm run admin:create`, `npm run db:indexes`.
COPY apps/api/package.json ./apps/api/package.json
COPY apps/api/src ./apps/api/src
COPY apps/api/scripts ./apps/api/scripts
COPY package.json ./package.json
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -qO- http://127.0.0.1:4000/api/v1/live || exit 1
WORKDIR /app/apps/api
CMD ["node", "dist/server.js"]
