FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages ./packages

RUN npm ci --workspace=apps/web --include-workspace-root

COPY apps/web ./apps/web

EXPOSE 3000

CMD ["npm", "run", "dev", "--workspace=apps/web", "--", "--hostname", "0.0.0.0", "--port", "3000"]
