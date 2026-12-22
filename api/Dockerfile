FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL=postgresql://signal:signal@localhost:5432/signal npx prisma generate \
    && chown -R node:node node_modules/.prisma

COPY src ./src
RUN npm run build

USER node
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["npm", "start"]
