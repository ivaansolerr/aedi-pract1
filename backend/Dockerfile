FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY server.js schema.sql ./
USER node
EXPOSE 4000
CMD ["node", "server.js"]
