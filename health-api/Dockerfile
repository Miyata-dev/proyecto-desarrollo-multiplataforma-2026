FROM node:22-alpine AS builder
WORKDIR /app

COPY health-api/package*.json ./
RUN npm ci
RUN npm install typescript @types/node

COPY health-api/ .

RUN npx prisma generate
RUN npx tsc
RUN npm prune --production

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/generated ./dist/generated
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]