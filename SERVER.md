# NightCloud Server — 0.4.6 Security Pilot

This is a closed invited pilot, not a production-ready public signup service. Do not expose port 8787 to the Internet.

## Local setup (Node.js 24)
```sh
node server/server.cjs init Developer
node server/server.cjs enable-2fa Developer
npm run server
```
Use the current main branch of the repository for the server, not an older desktop release source archive. Initialize only once; existing databases are preserved. Run enable-2fa with the server STOPPED; it creates/replaces the authenticator seed for an administrative account by exact name or ID. Keep the printed owner token and authenticator seed private. Add the setup key manually in a TOTP authenticator (time-based, SHA1, six digits, 30 seconds). Never send tokens/seeds in chat or commit them. Open http://127.0.0.1:8787 and log in with the owner token and current six-digit code. Codes are single-use across sessions. Admin sessions last 15 minutes, are stored in memory, and are revoked on logout, restart, account block, token rotation or role changes; one active session per admin. Existing admins must enroll 2FA offline before use. Admins promoted through the panel cannot perform administrative operations until provisioned. Standard account tokens remain usable for the desktop profile/announcements only. In the desktop app use Profile → NightCloud account and the server address/personal token.

## Private VPS pilot (Docker Compose, Caddy, domain)
Reserve a Linux VPS, install Docker and Compose, point DNS at it, and permit TCP 80/443 and secured SSH. Use SSH keys; disable password SSH only after confirming key login. Clone repo, set NC_DOMAIN in .env to your real domain.
```sh
cp .env.example .env
# edit .env
docker compose build server
docker compose run --rm --no-deps server init Developer
docker compose run --rm --no-deps server enable-2fa Developer
docker compose up -d
```
Caddy exposes ONLY GET /api/health, /api/me, /api/announcements over HTTPS. The admin page, login endpoint, and administrative APIs are not routed publicly. Node port 8787 is bound to the host loopback only. From your computer, open a private SSH tunnel (replace SSH_USER and VPS_HOST with your values):
```sh
ssh -N -L 8787:127.0.0.1:8787 SSH_USER@VPS_HOST
```
Open http://127.0.0.1:8787 while the tunnel is running. Administrators need authorized SSH access or a separately reviewed private VPN gateway. Do not share VPS owner credentials. To enroll another administrator, stop the server, run the following from the server terminal, securely share only their authenticator key, then start:
```sh
docker compose stop server
docker compose run --rm --no-deps server enable-2fa ADMIN_ACCOUNT_ID
docker compose up -d
```
For owner emergency recovery, stop server and run `docker compose run --rm --no-deps server recover-owner`; this rotates the owner token and TOTP seed. Local recovery is the corresponding node command. Never run these commands against a live database writer.

## Security / remaining work
Administrative access is enforced by server-side role checks plus separate TOTP sessions. Session tokens hashed in RAM; base account tokens hashed in DB. TOTP seeds must remain readable by the verifier, so database access/backup security is critical. Login successes/failures and administrative mutations are audited; failed codes limited per user and per connection IP. No automatic external alerts yet. Public API rate limit is shared behind the proxy; this is intentionally a small pilot. Maintenance remains informational, local music continues.
Before public use verify externally that only three GET routes are exposed, test SSH firewall and TLS, update dependencies, configure Cloudflare/WAF with origin restriction if desired (not provisioned), monitor and alert on abuse, establish encrypted off-host backups and test recovery, and complete independent security/load review. Do not mistake Docker configuration for a deployed server. Back up the private data volume with server stopped; keep encrypted off-host copies and restrict access. No public registration, SoundCloud identity synchronization, managed DDoS mitigation or automated backup infrastructure is included.
