import { serve } from "@hono/node-server";
import { Hono } from "hono";
import type { VoiceStateCache } from "./state.js";

/**
 * HTTP server. Two routes:
 *   GET /health            — unauthenticated probe (used by Cloudflare Tunnel).
 *   GET /voice-state/:gid  — auth-gated, returns the cache snapshot for one guild.
 *
 * Auth: X-Auth-Token header must match AUTH_TOKEN. The token is shared with
 * the Cloudflare Worker, which is the only intended caller.
 */
export function createServer(cache: VoiceStateCache, authToken: string): Hono {
    const app = new Hono();

    app.get("/health", (c) => c.json({ ok: true }));

    app.use("/voice-state/*", async (c, next) => {
        if (c.req.header("X-Auth-Token") !== authToken) {
            return c.text("unauthorized", 401);
        }
        return next();
    });

    app.get("/voice-state/:guildId", (c) => {
        const guildId = c.req.param("guildId");
        if (!/^\d{17,20}$/.test(guildId)) {
            return c.json({ error: "invalid_guild_id" }, 400);
        }
        return c.json({ channels: cache.getGuildOccupants(guildId) });
    });

    return app;
}

export function startServer(app: Hono, port: number): void {
    serve({ fetch: app.fetch, port }, (info) => {
        console.log(`[bot] http server listening on :${info.port}`);
    });
}
