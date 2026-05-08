// Voice-state cache. Maps guildId → channelId → userId → Occupant.
// Updated by Discord gateway events; queried by the HTTP server.

export interface Occupant {
    userId: string;
    username: string;
    displayName: string;
    avatarUrl: string;
}

export class VoiceStateCache {
    private state = new Map<string, Map<string, Map<string, Occupant>>>();

    /**
     * Place (or replace) a user's voice state in the given channel. If the
     * user is currently in another channel of this guild, they are removed
     * from there first — Discord guarantees a user is in at most one voice
     * channel per guild.
     */
    setUserVoiceState(guildId: string, channelId: string, occupant: Occupant): void {
        this.removeUser(guildId, occupant.userId);
        let guild = this.state.get(guildId);
        if (!guild) {
            guild = new Map();
            this.state.set(guildId, guild);
        }
        let channel = guild.get(channelId);
        if (!channel) {
            channel = new Map();
            guild.set(channelId, channel);
        }
        channel.set(occupant.userId, occupant);
    }

    /** Remove a user from any voice channel they're in within this guild. */
    removeUser(guildId: string, userId: string): void {
        const guild = this.state.get(guildId);
        if (!guild) return;
        for (const [channelId, channel] of guild) {
            if (channel.delete(userId) && channel.size === 0) {
                guild.delete(channelId);
            }
        }
    }

    /** Wipe a guild's cache (used on initial GUILD_CREATE for clean re-sync). */
    clearGuild(guildId: string): void {
        this.state.delete(guildId);
    }

    /** Snapshot of the guild's occupants, keyed by channelId. */
    getGuildOccupants(guildId: string): Record<string, Occupant[]> {
        const guild = this.state.get(guildId);
        if (!guild) return {};
        const out: Record<string, Occupant[]> = {};
        for (const [channelId, channel] of guild) {
            out[channelId] = Array.from(channel.values());
        }
        return out;
    }
}
