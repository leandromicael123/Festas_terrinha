FROM node:22-bookworm-slim AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

FROM base AS build
RUN npm run build

FROM caddy:2-alpine AS producao
COPY --from=build /app/dist /srv/site
COPY Caddyfile /etc/caddy/Caddyfile

FROM base AS desenvolvimento
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
