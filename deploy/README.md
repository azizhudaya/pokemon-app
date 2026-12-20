# Deploying vgc-web

Live at **https://app.afhs.my.id/vgc/**, on the shared afh-infra VPS.
It's a static export served by unprivileged nginx (~3 MB RAM, 48 MB limit).

**Releases go through CI/CD only.** Push to `main` and `.github/workflows/deploy.yml` runs:

```
checks (typecheck · lint · test · build) → image (linux/amd64 → ghcr.io/azizhudaya/vgc-web:<sha>) → deploy → smoke test
```

Pull requests run the four checks only. Never build on the VPS (a Next build peaks at 1–1.5 GB, shortlink
PRD CD-01), and never ship images or compose files to it by hand (global rule 2).

| Piece | Where |
|---|---|
| Image | `ghcr.io/azizhudaya/vgc-web:<git sha>`, plus `:main` |
| Server side | `/srv/vgc/`: `docker-compose.yml` and `.env` (`GIT_SHA=`), both written by `vps-deploy.sh` |
| Route | `afh-infra/Caddyfile`, `@vgc path /vgc /vgc/*` on `app.afhs.my.id` → `vgc-web:8080` |
| Registry | `afh-infra/docs/NETWORKS.md` |
| Shorten | shortlink API `OWN_URL_ALLOW_PREFIXES=app.afhs.my.id/vgc/` |

## How the deploy step works

The pipeline connects with an SSH key that the VPS pins to one script, `/srv/vgc/vps-deploy.sh`
(source: `deploy/vps-deploy.sh`), via `command="…",restrict` in `authorized_keys`. That key can't open a
shell, forward ports or run anything else. The script:

1. accepts only a 40-character git SHA as the tag;
2. validates the incoming `docker-compose.yml` before touching anything live;
3. logs in to GHCR with the job's short-lived `GITHUB_TOKEN` (logged out on exit), pulls, and runs
   `up --wait` until the healthcheck passes;
4. on failure, restores the previous compose file and tag and restarts the old release.

## One-time setup (done by the owner)

Until these are in place, the `deploy` job is skipped and CI only tests and publishes images.

1. **Key pair for CI**, on your machine:
   `ssh-keygen -t ed25519 -N '' -C vgc-ci -f vgc-ci`
2. **On the VPS**: copy `deploy/vps-deploy.sh` to `/srv/vgc/vps-deploy.sh` (`chmod 755`), then add this
   line to `~ubuntu/.ssh/authorized_keys`:
   `command="/srv/vgc/vps-deploy.sh",restrict <contents of vgc-ci.pub>`
3. **GitHub → pokemon-app → Settings**:
   - Environments: create `production`. Optionally add yourself as a required reviewer, which gives
     each deploy a manual approval gate.
   - Secrets: `VPS_HOST` = `43.157.251.14`, `VPS_USER` = `ubuntu`, `VPS_SSH_KEY` = contents of `vgc-ci`,
     `VPS_KNOWN_HOSTS` = output of `ssh-keyscan -t ed25519 43.157.251.14`.
   - Variables: `DEPLOY_ENABLED` = `true`.
4. Delete the local `vgc-ci` private key, then re-run the latest `ci-cd` workflow on `main`.

**Rollback:** revert the bad commit on `main` and push. The pipeline redeploys the previous code as a new
release.

## CSP

`scripts/csp-header.mjs` hashes every inline script in `out/` at build time, so the CSP needs no
`'unsafe-inline'` for scripts. If a new external host is needed (fonts, analytics, another sprite CDN),
add it to the policy there. Known, intentionally blocked:

- **Cloudflare Web Analytics beacon:** Cloudflare injects it at the edge. Allow
  `https://static.cloudflareinsights.com` (script-src) and `https://cloudflareinsights.com`
  (connect-src) if you want those stats.
- **zod's `new Function` probe:** caught by zod, which falls back to non-JIT validation.
