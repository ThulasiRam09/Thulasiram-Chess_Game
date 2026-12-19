FROM node:22-slim AS base

WORKDIR /app

# Install all dependencies (including TypeScript/Vite build deps)
COPY package*.json ./
RUN npm ci

# Copy application source
COPY . .

# Build frontend (dist/) and backend (dist-server/)
RUN npm run build:all

# Production runtime environment
ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

CMD ["node", "dist-server/index.js"]
