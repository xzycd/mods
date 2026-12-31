export type FuseOptions = Partial<Pick<import('claude-code').PluginOptions, keyof typeof import('../.claude-plugin/plugin.json').userConfig>>
