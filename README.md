# Squad Up Bot

Companion Discord gateway bot for the [Squad Up](https://github.com/binaryj/squad-up) Decky Loader plugin. Holds a WebSocket connection to Discord, caches voice channel occupants per-guild in memory, and exposes them over a small HTTP API for the [Squad Up Worker](https://github.com/binaryj/squad-up-worker) to query.

Live voice state (who is in which voice channel right now) is only available via Discord's gateway — the REST API does not expose it. That's why this service exists alongside the Worker.

## Architecture

```
Plugin (frontend)
    │
    ▼
Cloudflare Worker  ─── X-Auth-Token ──▶  This service (Discord gateway)
                                              │
                                              ▼
                                         Discord Gateway
                                         (VOICE_STATE_UPDATE)
```

The Worker holds the bot token and the shared `AUTH_TOKEN`; the bot trusts requests bearing the `X-Auth-Token` header and rejects everything else with 401.

## Local development

```sh
npm install
cp .env.example .env
# Fill in DISCORD_BOT_TOKEN and AUTH_TOKEN.
npm run dev
```

The dev script (`tsx watch`) live-reloads on file changes. Hit the API:

```sh
curl -H "X-Auth-Token: $AUTH_TOKEN" http://localhost:3000/voice-state/<guild-id>
```

Returns `{ channels: { "<channelId>": [{userId, username, displayName, avatarUrl}, …], … } }`.

## Production

```sh
npm install
npm run build
DISCORD_BOT_TOKEN=… AUTH_TOKEN=… PORT=3000 npm start
```

The bot is hosted by the author on a small Linux VM behind a Cloudflare Tunnel that exposes it as `bot.squad-up.vip`. Run under a process supervisor (systemd, pm2) so it auto-restarts. The bot has no persistent storage — voice state is rebuilt from the gateway on every restart.

## Files

- `src/state.ts` — in-memory voice state cache.
- `src/discord.ts` — discord.js gateway client, voice state event hooks.
- `src/server.ts` — Hono HTTP server, auth middleware, routes.
- `src/index.ts` — bootstraps state + gateway + server from env vars.

## Data and privacy

This bot service is part of the Squad Up project's hosted backend. What data it sees, how long it retains it, and what it does (and doesn't) collect is documented in the plugin's [PRIVACY.md](https://github.com/binaryj/squad-up/blob/main/PRIVACY.md). In short: it subscribes to `Guilds` + `GuildVoiceStates` gateway intents only (both non-privileged), holds voice presence in memory, never writes to disk, and never logs user identities.

This service is not designed for self-hosting at this time — the plugin doesn't expose a configurable backend URL — but the source is published for transparency.

## License

[BSD-3-Clause](LICENSE) © 2026 binaryj
