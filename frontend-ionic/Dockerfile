FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL
ARG VITE_PUBLIC_APP_ORIGIN
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv
