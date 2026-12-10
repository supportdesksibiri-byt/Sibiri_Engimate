# syntax=docker/dockerfile:1.7
# Optional self-contained web image. Default production flow copies dist/ to the App VPS (infra/scripts/deploy.sh).
FROM node:22-alpine AS build
RUN corepack enable && corepack prepare pnpm@10.34.9 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:stable-alpine
ENV API_UPSTREAM=http://backend:5000
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
