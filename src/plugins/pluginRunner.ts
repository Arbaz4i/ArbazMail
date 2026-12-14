import { MailThread } from '../types/mail';
import {
  CustomPluginDefinition,
  KestrelPlugin,
  PluginCommandItem,
  PluginComposerSnippet,
  PluginHostActions,
  PluginReadingBanner,
  PluginReadingSidebarBlock,
  PluginRuntimeContext,
  PluginThreadAction,
  PluginThreadMeta,
  PluginUiTweaks,
} from './sdk';

export type PluginSettingsStore = Record<string, Record<string, boolean | string>>;

export function getDefaultPluginEnabledMap(
  plugins: KestrelPlugin[]
): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const p of plugins) {
    map[p.id] = p.defaultEnabled;
  }
  return map;
}

export function getDefaultPluginSettings(
  plugins: KestrelPlugin[]
): PluginSettingsStore {
  const store: PluginSettingsStore = {};
  for (const p of plugins) {
    if (!p.settingsSchema) continue;
    store[p.id] = {};
    for (const field of p.settingsSchema) {
      store[p.id][field.key] = field.defaultValue;
    }
  }
  return store;
}

export function compileCustomPlugin(def: CustomPluginDefinition): KestrelPlugin {
  const keyword = def.matchKeyword.trim().toLowerCase();

  const matchesThread = (thread: MailThread): boolean => {
    if (!keyword) return false;
    const text = [
      thread.subject,
      ...thread.participants.flatMap((p) => [p.name, p.email]),
      ...thread.messages.map((m) => m.body),
    ]
      .join(' ')
      .toLowerCase();
    return text.includes(keyword);
  };

  const hooksUsed: string[] = [];
  if (def.badgeText.trim()) hooksUsed.push('onRenderThreadMeta');
  if (def.bannerNote.trim()) hooksUsed.push('onRenderReadingBanner');
  if (def.snippetText.trim()) hooksUsed.push('onComposerSnippets');
  if (
    def.uiTweaks.compactDensity ||
    def.uiTweaks.hideAvatars ||
    def.uiTweaks.monospaceBody ||
    def.uiTweaks.wideReadingPane ||
    def.uiTweaks.customAccentHex
  ) {
    hooksUsed.push('getUiTweaks');
  }

  return {
    id: def.id,
    name: def.name,
    version: '1.0.0',
    author: 'Custom Plugin',
    category: def.category,
    description: def.description || 'User-created inbox extension.',
    defaultEnabled: def.enabled,
    isCustom: true,
    hooksUsed,
    getUiTweaks: () => def.uiTweaks,
    onRenderThreadMeta:
      def.badgeText.trim() && keyword
        ? (thread) => {
            if (!matchesThread(thread)) return null;
            return {
              pluginId: def.id,
              text: def.badgeText.trim(),
              tone: 'accent',
            };
          }
        : undefined,
    onRenderReadingBanner:
      def.bannerNote.trim() && keyword
        ? (thread) => {
            if (!matchesThread(thread)) return null;
            return {
              pluginId: def.id,
              title: def.name,
              detail: def.bannerNote.trim(),
              tone: 'accent',
            };
          }
        : undefined,
    onComposerSnippets: def.snippetText.trim()
      ? () => [
          {
            id: `${def.id}_snippet`,
            pluginId: def.id,
            label: def.snippetLabel.trim() || def.name,
            text: def.snippetText.trim(),
          },
        ]
      : undefined,
  };
}

export function resolveActivePlugins(
  builtinPlugins: KestrelPlugin[],
  customPlugins: CustomPluginDefinition[],
  enabledMap: Record<string, boolean>
): KestrelPlugin[] {
  const compiledCustom = customPlugins.map(compileCustomPlugin);
  const all = [...builtinPlugins, ...compiledCustom];
  return all.filter((p) =>
    p.isCustom ? enabledMap[p.id] ?? p.defaultEnabled : enabledMap[p.id] ?? p.defaultEnabled
  );
}

export function collectUiTweaks(
  activePlugins: KestrelPlugin[],
  settingsStore: PluginSettingsStore
): PluginUiTweaks {
  const merged: PluginUiTweaks = {
    compactDensity: false,
    hideAvatars: false,
    monospaceBody: false,
    wideReadingPane: false,
  };

  for (const plugin of activePlugins) {
    if (!plugin.getUiTweaks) continue;
    const tweaks = plugin.getUiTweaks(settingsStore[plugin.id] ?? {});
    if (tweaks.compactDensity) merged.compactDensity = true;
    if (tweaks.hideAvatars) merged.hideAvatars = true;
    if (tweaks.monospaceBody) merged.monospaceBody = true;
    if (tweaks.wideReadingPane) merged.wideReadingPane = true;
    if (tweaks.customAccentHex) merged.customAccentHex = tweaks.customAccentHex;
  }

  return merged;
}

export function buildPluginContext(
  pluginId: string,
  base: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginRuntimeContext {
  return {
    ...base,
    settings: settingsStore[pluginId] ?? {},
  };
}

export function collectThreadMeta(
  activePlugins: KestrelPlugin[],
  thread: MailThread,
  baseCtx: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginThreadMeta[] {
  const items: PluginThreadMeta[] = [];
  for (const plugin of activePlugins) {
    if (!plugin.onRenderThreadMeta) continue;
    const res = plugin.onRenderThreadMeta(
      thread,
      buildPluginContext(plugin.id, baseCtx, settingsStore)
    );
    if (res) items.push(res);
  }
  return items;
}

export function collectThreadActions(
  activePlugins: KestrelPlugin[],
  thread: MailThread,
  baseCtx: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginThreadAction[] {
  const actions: PluginThreadAction[] = [];
  for (const plugin of activePlugins) {
    if (!plugin.onThreadActions) continue;
    actions.push(
      ...plugin.onThreadActions(
        thread,
        buildPluginContext(plugin.id, baseCtx, settingsStore)
      )
    );
  }
  return actions;
}

export function collectReadingBanners(
  activePlugins: KestrelPlugin[],
  thread: MailThread,
  baseCtx: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginReadingBanner[] {
  const banners: PluginReadingBanner[] = [];
  for (const plugin of activePlugins) {
    if (!plugin.onRenderReadingBanner) continue;
    const banner = plugin.onRenderReadingBanner(
      thread,
      buildPluginContext(plugin.id, baseCtx, settingsStore)
    );
    if (banner) banners.push(banner);
  }
  return banners;
}

export function collectReadingSidebarBlocks(
  activePlugins: KestrelPlugin[],
  thread: MailThread,
  baseCtx: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginReadingSidebarBlock[] {
  const blocks: PluginReadingSidebarBlock[] = [];
  for (const plugin of activePlugins) {
    if (!plugin.onRenderReadingSidebar) continue;
    const block = plugin.onRenderReadingSidebar(
      thread,
      buildPluginContext(plugin.id, baseCtx, settingsStore)
    );
    if (block) blocks.push(block);
  }
  return blocks;
}

export function collectComposerSnippets(
  activePlugins: KestrelPlugin[],
  baseCtx: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginComposerSnippet[] {
  const snippets: PluginComposerSnippet[] = [];
  for (const plugin of activePlugins) {
    if (!plugin.onComposerSnippets) continue;
    snippets.push(
      ...plugin.onComposerSnippets(
        buildPluginContext(plugin.id, baseCtx, settingsStore)
      )
    );
  }
  return snippets;
}

export function collectPluginCommands(
  activePlugins: KestrelPlugin[],
  baseCtx: Omit<PluginRuntimeContext, 'settings'>,
  settingsStore: PluginSettingsStore
): PluginCommandItem[] {
  const commands: PluginCommandItem[] = [];
  for (const plugin of activePlugins) {
    if (!plugin.onCommandPalette) continue;
    commands.push(
      ...plugin.onCommandPalette(buildPluginContext(plugin.id, baseCtx, settingsStore))
    );
  }
  return commands;
}

export function executeThreadAction(
  action: PluginThreadAction,
  thread: MailThread,
  hostActions: PluginHostActions
): void {
  switch (action.actionType) {
    case 'search':
      if (action.payload) hostActions.setSearchQuery(action.payload);
      break;
    case 'archive':
      hostActions.archiveThread(thread.id);
      break;
    case 'label':
      if (action.payload) hostActions.toggleLabel(thread.id, action.payload);
      break;
    case 'reply-template':
      if (action.payload) hostActions.openComposeWithReply(thread, action.payload);
      break;
    case 'custom-notice':
      if (action.payload) hostActions.notify(action.payload);
      break;
  }
}
