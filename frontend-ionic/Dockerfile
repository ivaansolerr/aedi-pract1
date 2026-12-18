FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL
ARG VITE_PUBLIC_APP_ORIGIN
RUN npm run build && test -s dist/index.html && test -s dist/sw.js && test -s dist/manifest.webmanifest

FROM caddy:2-alpine AS web
COPY --from=build /app/dist /srv
COPY pwa-routes.caddy /etc/caddy/pwa-routes.caddy

FROM web AS easypanel
COPY Caddyfile.easypanel /etc/caddy/Caddyfile

FROM web AS standalone
