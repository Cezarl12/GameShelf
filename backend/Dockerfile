FROM node:22-slim

WORKDIR /app

# OpenSSL este necesar pentru Prisma Engine pe Debian slim
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

EXPOSE 3000

# Aplică migrările automat la pornire, apoi pornește serverul
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]