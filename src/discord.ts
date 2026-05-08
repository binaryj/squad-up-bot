import { Client, Events, GatewayIntentBits, Guild, type VoiceState } from "discord.js";
import type { Occupant, VoiceStateCache } from "./state.js";

/**
 * Connect a Discord gateway client and wire its voice-state events to the
 * cache. Both intents we use (Guilds, GuildVoiceStates) are non-privileged.
 */
export function createDiscordClient(token: string, cache: VoiceStateCache): Client {
    const client = new Client({
        intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
    });

    // ClientReady fires after the initial guild cache is fully populated.
    // discord.js v14 does NOT emit GuildCreate for the initial guilds, so we
    // sync them here.
    client.once(Events.ClientReady, (c) => {
        console.log(`[bot] gateway connected as ${c.user.tag}`);
        for (const guild of c.guilds.cache.values()) {
            syncGuild(guild, cache);
        }
    });

    // GuildCreate fires when the bot is added to a new guild after ready.
    client.on(Events.GuildCreate, (guild) => syncGuild(guild, cache));

    client.on(Events.GuildDelete, (guild) => {
        cache.clearGuild(guild.id);
        console.log(`[bot] dropped voice state cache for guild ${guild.id}`);
    });

    client.on(Events.VoiceStateUpdate, (_oldState, newState) => {
        const guildId = newState.guild.id;
        const userId = newState.id;
        if (!newState.channelId) {
            cache.removeUser(guildId, userId);
            return;
        }
        const occupant = voiceStateToOccupant(newState);
        if (occupant) cache.setUserVoiceState(guildId, newState.channelId, occupant);
    });

    client.on(Events.Error, (err) => {
        console.error("[bot] gateway error:", err);
    });

    void client.login(token);
    return client;
}

function syncGuild(guild: Guild, cache: VoiceStateCache) {
    cache.clearGuild(guild.id);
    let n = 0;
    for (const vs of guild.voiceStates.cache.values()) {
        const occupant = voiceStateToOccupant(vs);
        if (occupant && vs.channelId) {
            cache.setUserVoiceState(guild.id, vs.channelId, occupant);
            n++;
        }
    }
    console.log(`[bot] synced ${n} voice state(s) for guild ${guild.name} (${guild.id})`);
}

function voiceStateToOccupant(vs: VoiceState): Occupant | null {
    const member = vs.member;
    if (!member) return null;
    const user = member.user;
    return {
        userId: user.id,
        username: user.username,
        displayName: member.displayName ?? user.globalName ?? user.username,
        avatarUrl: member.displayAvatarURL({ size: 64 }),
    };
}
