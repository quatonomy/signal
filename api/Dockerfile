FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

USER node
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["npm", "start"]
