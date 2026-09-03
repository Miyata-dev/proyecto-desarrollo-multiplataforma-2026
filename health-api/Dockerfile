FROM node:22-alpine AS builder
WORKDIR /app

COPY health-api/package*.json ./
RUN npm ci

RUN npm install typescript @types/node

COPY health-api/ .

RUN npx tsc
RUN npm prune --production

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app ./

USER node
EXPOSE 3500
CMD ["node", "dist/main.js"]