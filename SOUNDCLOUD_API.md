# Official SoundCloud API — next integration step

Official registration: https://developers.soundcloud.com/docs/api/register-app
API guide: https://developers.soundcloud.com/docs/api/
OpenAPI reference: https://developers.soundcloud.com/docs/api/explorer/

SoundCloud requires Artist Pro for app registration and issues a client ID and a confidential client secret. Keep the secret in a server environment variable or secret manager, never in the public GitHub repository, application bundle, browser renderer, or chat. Register an exact HTTPS callback for the deployed backend. Use Authorization Code with PKCE S256 and state; exchange codes server-side and protect per-user access and single-use refresh tokens. Implement explicit disconnect. Public search can use a server-side client credentials token; account resources require user consent. Stream only tracks with permitted access and respect preview/blocked states and API terms.

Until app registration, backend deployment and end-to-end testing are complete, NightCloud uses local files and opens the official SoundCloud website separately. This preview does not connect to the API. No credentials are included.
