# LAZARUS backend: the whole stack (operator, 5 hosts, watchtower, content, api) in one container.
# Keys and host state are NOT in the image. They live on a volume at /data/.lazarus.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends procps ca-certificates tar \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile

ENV LAZARUS_HOME=/data/.lazarus \
    LZ_API_PORT=7300 \
    NODE_ENV=production
EXPOSE 7300

CMD ["bash", "deploy/railway-start.sh"]
