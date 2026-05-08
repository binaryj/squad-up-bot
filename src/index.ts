import { createDiscordClient } from "./discord.js";
import { createServer, startServer } from "./server.js";
import { VoiceStateCache } from "./state.js";

const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const AUTH_TOKEN = process.env.AUTH_TOKEN;
const PORT = Number(process.env.PORT ?? 3000);

if (!DISCORD_BOT_TOKEN) {
    console.error("DISCORD_BOT_TOKEN env var is required");
    process.exit(1);
}
if (!AUTH_TOKEN) {
    console.error("AUTH_TOKEN env var is required");
    process.exit(1);
}

const cache = new VoiceStateCache();
createDiscordClient(DISCORD_BOT_TOKEN, cache);
const app = createServer(cache, AUTH_TOKEN);
startServer(app, PORT);
