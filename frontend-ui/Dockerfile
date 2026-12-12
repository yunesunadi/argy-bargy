FROM node:22-slim AS base
WORKDIR /app

FROM base AS packages
COPY package.json package-lock.json ./
RUN npm ci

FROM packages AS dev
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]

FROM packages AS build
COPY . .
RUN npm run build

FROM base AS production
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
