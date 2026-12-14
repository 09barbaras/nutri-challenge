# Development-mode image for reviewers: `docker compose up` at the repo root.
# Local development runs Vite on the host instead (see docs/features/F0-skeleton.md).
FROM node:24-alpine

WORKDIR /app

# Dependencies first, so code-only changes reuse this layer.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
