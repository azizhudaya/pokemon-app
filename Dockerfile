# vgc-web: static export served by unprivileged nginx (~5 MB resident).
#
# The build stage runs on the build machine's native platform: its output is
# plain HTML/JS, so only the nginx runtime stage needs to match the VPS
# (linux/amd64). Never build on the VPS (shortlink PRD CD-01: a Next build
# peaks at 1–1.5 GB and would OOM Postgres).

FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_BASE_PATH=/vgc
RUN npm run build && node scripts/csp-header.mjs out > /app/csp.conf

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/csp.conf /etc/nginx/snippets/csp.conf
COPY --from=build /app/out /usr/share/nginx/html/vgc
EXPOSE 8080
