# NightCloud Server — 0.4.5 pilot

## Local test
Node.js 24, from source checkout:
```sh
node server/server.cjs init Developer
npm run server
```
Create the DB once, keep the printed owner token privately. Open http://127.0.0.1:8787 in a browser and use that token. Existing DB is preserved; new permissions are available to owner and can be added to existing Admin roles manually. No password or SoundCloud credentials needed. In NightCloud open Profile → NightCloud account, enter the server address and personal token. The app keeps the token in main-process memory only; login is required after restart. Refresh to see updated roles, announcements and maintenance flag. Blocked accounts and old tokens after rotation lose API access; existing displayed information refreshes manually.

## Private pilot hosting (Linux VPS, Docker Compose, domain)
This configuration is for a small invited pilot, not a fully hardened public signup service. Reserve a VPS, install Docker and Compose, point a DNS A/AAAA record at it, and permit TCP 80/443 (and secured SSH). Clone this repo. Set NC_DOMAIN in .env to your domain (no scheme). Do not use the example domain.
```sh
cp .env.example .env
# edit .env to set your actual domain
docker compose build server
docker compose run --rm --no-deps server init Developer
docker compose up -d
docker compose ps
```
Caddy terminates HTTPS; the Node HTTP listener is not published to host ports. Open https://YOUR_DOMAIN and log in using the owner token. Never share owner or user tokens in chat or commit them. Existing local DB migration requires privately copying db.json into the named volume and checking ownership; do not reinitialize an existing DB. Back up the nc-data volume encrypted, stop server for consistent backup, test restore. Only the owner should assign Admin after verifying identity; godusrrlfm is an intended name, not a verified identity. Admin can manage lower-priority users but never Developer. Maintenance is informational; local playback continues. Announcements are plain text. No automatic social features or SoundCloud identity sync. Rate limit is per connection IP; behind proxy clients share a limit, suitable only for small pilot. Before broader rollout require security review, database migration/concurrency design, abuse controls, stronger identity/session recovery, monitoring, backup policy and load tests. No VPS or DNS provisioned by this commit.
