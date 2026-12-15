# syntax=docker/dockerfile:1.7
# Self-contained production web image serving the compiled SPA via Nginx.
FROM node:22-alpine AS build
RUN corepack enable && corepack prepare pnpm@10.34.9 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG VITE_API_URL=""
ARG VITE_SITE_URL="https://engimate.sibiri.com"
ARG VITE_RECAPTCHA_SITE_KEY=""
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_SITE_URL=${VITE_SITE_URL} \
    VITE_RECAPTCHA_SITE_KEY=${VITE_RECAPTCHA_SITE_KEY}
RUN pnpm build

FROM nginx:stable-alpine
ENV API_UPSTREAM=http://backend:5000
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 CMD wget -qO- http://127.0.0.1:80/healthz || exit 1
