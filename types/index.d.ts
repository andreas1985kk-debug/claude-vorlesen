export type Switches = { now: boolean; chat: boolean | null; projekt: boolean }

declare module 'claude-code' {
  interface PluginState {
    vorlesen: { switches: Switches }
  }
}
