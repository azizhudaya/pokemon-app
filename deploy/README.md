# Deploying vgc-web

Live at **https://app.afhs.my.id/vgc/**, on the shared afh-infra VPS (`ssh vps`).
It's a static export served by unprivileged nginx (~3 MB RAM, 48 MB limit).

| Piece | Where |
|---|---|
| Image | `ghcr.io/azizhudaya/vgc-web:<tag>`, built off-host, loaded with `docker load` |
| Compose | `/srv/vgc/docker-compose.yml` (copy of `../docker-compose.yml`), tag in `/srv/vgc/.env` (`GIT_SHA=`) |
| Route | `afh-infra/Caddyfile`, `@vgc path /vgc /vgc/*` on `app.afhs.my.id` → `vgc-web:8080` |
| Registry | `afh-infra/docs/NETWORKS.md` |
| Shorten | shortlink API `OWN_URL_ALLOW_PREFIXES=app.afhs.my.id/vgc/` (shortlink branch `vgc-share-links`) |

## Release

Never build on the VPS: a Next build peaks at 1–1.5 GB (shortlink PRD CD-01).

```bash
TAG=$(date +%Y%m%d)-1
# Docker CLI lacks the buildx link on this Mac; call the plugin directly.
/opt/homebrew/lib/docker/cli-plugins/docker-buildx build --platform linux/amd64 --load \
  -t ghcr.io/azizhudaya/vgc-web:$TAG .
docker save ghcr.io/azizhudaya/vgc-web:$TAG | gzip | ssh vps 'gunzip | docker load'
scp docker-compose.yml vps:/srv/vgc/docker-compose.yml
ssh vps "cd /srv/vgc && echo GIT_SHA=$TAG > .env && docker compose up -d"
```

Verify: `curl -sI https://app.afhs.my.id/vgc/champions/` → 200 with a `content-security-policy` header.

**Rollback:** set the previous tag in `/srv/vgc/.env` and run `docker compose up -d`. Old images stay
on the host until pruned.

## CSP

`scripts/csp-header.mjs` hashes every inline script in `out/` at build time, so the CSP needs no
`'unsafe-inline'` for scripts. If a new external host is needed (fonts, analytics, another sprite CDN),
add it to the policy there. Known, intentionally blocked:

- **Cloudflare Web Analytics beacon:** Cloudflare injects it at the edge. Allow
  `https://static.cloudflareinsights.com` (script-src) and `https://cloudflareinsights.com`
  (connect-src) if you want those stats.
- **zod's `new Function` probe:** caught by zod, which falls back to non-JIT validation.

## Caddy gotcha

The Caddyfile is a single-file bind mount. `git pull` replaces the file's inode, so the running container
keeps the old one, and `caddy reload` won't see the change. After pulling infra changes, validate and
then `docker restart caddy` (~2 s blip for every host):

```bash
docker run --rm -e ACME_EMAIL=x@example.com -v /srv/infra/Caddyfile:/etc/caddy/Caddyfile:ro \
  caddy:2.8-alpine caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker restart caddy
```

Mounting the directory instead (`./caddy-conf:/etc/caddy`) would make graceful `caddy reload` work.
