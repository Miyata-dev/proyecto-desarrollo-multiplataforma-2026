FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

# Explicitly install TypeScript and Node types
RUN npm install typescript @types/node

COPY . .

# Compile the file and ignore type errors inside node_modules
RUN npx tsc main.ts --skipLibCheck

RUN npm prune --production

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app ./

USER node

# Fastify typically listens on port 3000 by default
EXPOSE 3000

CMD ["node", "main.js"]