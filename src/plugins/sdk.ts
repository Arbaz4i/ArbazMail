import { BackendStatus, MailAccount, MailThread, ThemeId } from '../types/mail';

export type PluginCategory = 'inbox' | 'composer' | 'ui-tweak' | 'automation';

export type PluginSettingType = 'boolean' | 'text' | 'select';

export interface PluginSettingField {
  key: string;
  label: string;
  description?: string;
  type: PluginSettingType;
  defaultValue: boolean | string;
  options?: Array<{ label: string; value: string }>;
}

export interface PluginThreadMeta {
  pluginId: string;
  text: string;
  tone?: 'neutral' | 'accent' | 'warning';
}

export interface PluginThreadAction {
  id: string;
  pluginId: string;
  label: string;
  title?: string;
  actionType: 'search' | 'reply-template' | 'archive' | 'label' | 'custom-notice';
  payload?: string;
}

export interface PluginReadingBanner {
  pluginId: string;
  title: string;
  detail: string;
  tone?: 'neutral' | 'accent' | 'warning';
  actionLabel?: string;
  onTrigger?: () => void;
}

export interface PluginReadingSidebarBlock {
  pluginId: string;
  title: string;
  rows: Array<{ label: string; value: string }>;
  actionLabel?: string;
  onTrigger?: () => void;
}

export interface PluginComposerSnippet {
  id: string;
  pluginId: string;
  label: string;
  text: string;
}

export interface PluginUiTweaks {
  compactDensity?: boolean;
  hideAvatars?: boolean;
  monospaceBody?: boolean;
  wideReadingPane?: boolean;
  customAccentHex?: string;
}

export interface PluginCommandItem {
  id: string;
  pluginId: string;
  label: string;
  keywords?: string;
  onRun: () => void;
}

export interface PluginHostActions {
  setSearchQuery: (q: string) => void;
  archiveThread: (threadId: string) => void;
  toggleLabel: (threadId: string, label: string) => void;
  openComposeWithReply: (thread: MailThread, presetBody: string) => void;
  notify: (message: string) => void;
  setTheme: (theme: ThemeId) => void;
}

export interface PluginRuntimeContext {
  allThreads: MailThread[];
  accounts: MailAccount[];
  backendStatus: BackendStatus;
  settings: Record<string, boolean | string>;
  actions: PluginHostActions;
}

export interface KestrelPlugin {
  id: string;
  name: string;
  version: string;
  author: string;
  category: PluginCategory;
  description: string;
  defaultEnabled: boolean;
  isCustom?: boolean;
  hooksUsed: string[];
  settingsSchema?: PluginSettingField[];
  getUiTweaks?: (settings: Record<string, boolean | string>) => PluginUiTweaks;
  onRenderThreadMeta?: (
    thread: MailThread,
    ctx: PluginRuntimeContext
  ) => PluginThreadMeta | null;
  onThreadActions?: (
    thread: MailThread,
    ctx: PluginRuntimeContext
  ) => PluginThreadAction[];
  onRenderReadingBanner?: (
    thread: MailThread,
    ctx: PluginRuntimeContext
  ) => PluginReadingBanner | null;
  onRenderReadingSidebar?: (
    thread: MailThread,
    ctx: PluginRuntimeContext
  ) => PluginReadingSidebarBlock | null;
  onComposerSnippets?: (
    ctx: PluginRuntimeContext
  ) => PluginComposerSnippet[];
  onCommandPalette?: (ctx: PluginRuntimeContext) => PluginCommandItem[];
}

export interface CustomPluginDefinition {
  id: string;
  name: string;
  description: string;
  category: PluginCategory;
  matchKeyword: string;
  badgeText: string;
  bannerNote: string;
  snippetLabel: string;
  snippetText: string;
  uiTweaks: PluginUiTweaks;
  enabled: boolean;
}
