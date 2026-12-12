# Multi-stage build for the RISE Next.js app (standalone output).

FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1     npm_config_fetch_retries=6 npm_config_fetch_retry_mintimeout=20000 npm_config_fetch_timeout=180000     npm_config_network_concurrency=6
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate
WORKDIR /app

# ---- dependencies (also used by the one-shot `migrate` service) ----
FROM base AS deps
# Prisma config resolves DATABASE_URL at generate time; a placeholder is enough to build.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm config set store-dir /pnpm/store && pnpm install --frozen-lockfile

# ---- build ----
FROM deps AS builder
COPY . .
RUN pnpm prisma generate && pnpm build

# ---- tools image for migrations / optional demo seed ----
FROM deps AS migrate
COPY --from=builder /app/src/generated ./src/generated
# The seed keeps only manifest entries whose files exist, so the demo images must be present here too.
COPY public/demo ./public/demo
CMD ["pnpm", "prisma", "migrate", "deploy"]

# ---- runtime ----
FROM node:24-bookworm-slim AS runner
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
# ffmpeg is reserved for media processing (showreels); wget powers the container healthcheck.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg wget ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && useradd --create-home --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nextjs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nextjs /app/.next/static ./.next/static
RUN mkdir -p /app/storage/uploads && chown -R nextjs:nextjs /app/storage
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
