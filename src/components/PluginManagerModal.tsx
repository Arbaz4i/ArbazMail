import React, { useState } from 'react';
import { Code2, Plus, Puzzle, Sliders, Trash2, X } from 'lucide-react';
import {
  CustomPluginDefinition,
  KestrelPlugin,
  PluginCategory,
} from '../plugins/sdk';
import {
  compileCustomPlugin,
  PluginSettingsStore,
} from '../plugins/pluginRunner';

interface PluginManagerModalProps {
  builtinPlugins: KestrelPlugin[];
  customPlugins: CustomPluginDefinition[];
  enabledMap: Record<string, boolean>;
  settingsStore: PluginSettingsStore;
  onTogglePlugin: (pluginId: string, enabled: boolean) => void;
  onUpdateSetting: (pluginId: string, key: string, value: boolean | string) => void;
  onAddCustomPlugin: (plugin: CustomPluginDefinition) => void;
  onDeleteCustomPlugin: (pluginId: string) => void;
  onClose: () => void;
}

type PluginTab = 'installed' | 'tweaks' | 'create' | 'sdk';

export const PluginManagerModal: React.FC<PluginManagerModalProps> = ({
  builtinPlugins,
  customPlugins,
  enabledMap,
  settingsStore,
  onTogglePlugin,
  onUpdateSetting,
  onAddCustomPlugin,
  onDeleteCustomPlugin,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PluginTab>('installed');

  // Custom Plugin Builder state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PluginCategory>('inbox');
  const [matchKeyword, setMatchKeyword] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [bannerNote, setBannerNote] = useState('');
  const [snippetLabel, setSnippetLabel] = useState('');
  const [snippetText, setSnippetText] = useState('');
  const [tweakCompact, setTweakCompact] = useState(false);
  const [tweakMono, setTweakMono] = useState(false);
  const [formError, setFormError] = useState('');

  const allPlugins: KestrelPlugin[] = [
    ...builtinPlugins,
    ...customPlugins.map(compileCustomPlugin),
  ];

  const uiTweaksPlugin = builtinPlugins.find((p) => p.id === 'ui-tweaks-pack');
  const uiTweaksEnabled = enabledMap['ui-tweaks-pack'] ?? true;
  const uiTweaksSettings = settingsStore['ui-tweaks-pack'] ?? {};

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Plugin name is required.');
      return;
    }
    if (
      !badgeText.trim() &&
      !bannerNote.trim() &&
      !snippetText.trim() &&
      !tweakCompact &&
      !tweakMono
    ) {
      setFormError(
        'Configure at least one inbox badge, reading note, composer snippet, or UI tweak.'
      );
      return;
    }

    const def: CustomPluginDefinition = {
      id: `custom_${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Custom inbox extension',
      category,
      matchKeyword: matchKeyword.trim(),
      badgeText: badgeText.trim(),
      bannerNote: bannerNote.trim(),
      snippetLabel: snippetLabel.trim(),
      snippetText: snippetText.trim(),
      uiTweaks: {
        compactDensity: tweakCompact,
        monospaceBody: tweakMono,
      },
      enabled: true,
    };

    onAddCustomPlugin(def);
    setName('');
    setDescription('');
    setMatchKeyword('');
    setBadgeText('');
    setBannerNote('');
    setSnippetLabel('');
    setSnippetText('');
    setTweakCompact(false);
    setTweakMono(false);
    setFormError('');
    setActiveTab('installed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Plugins and UI Tweaks"
    >
      <div
        className="w-full max-w-3xl rounded-xl border flex flex-col max-h-[88vh]"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-base font-semibold">Plugins & UI Tweaks</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Extend the inbox with modular hooks, quick snippets, and layout tweaks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plugin manager"
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          className="flex items-center gap-1 px-5 pt-2.5 border-b overflow-x-auto"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {[
            { id: 'installed', label: 'Installed Plugins', icon: <Puzzle className="w-3.5 h-3.5" /> },
            { id: 'tweaks', label: 'UI Tweaks', icon: <Sliders className="w-3.5 h-3.5" /> },
            { id: 'create', label: 'Create Plugin', icon: <Plus className="w-3.5 h-3.5" /> },
            { id: 'sdk', label: 'Plugin SDK', icon: <Code2 className="w-3.5 h-3.5" /> },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as PluginTab)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'installed' && (
            <div className="divide-y divide-[var(--border-subtle)]">
              {allPlugins.map((plugin) => {
                const enabled = enabledMap[plugin.id] ?? plugin.defaultEnabled;
                const currentSettings = settingsStore[plugin.id] ?? {};

                return (
                  <div key={plugin.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold">{plugin.name}</h3>
                          <span
                            className="text-[11px] font-mono"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            v{plugin.version} · {plugin.author}
                          </span>
                        </div>
                        <p
                          className="text-xs leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {plugin.description}
                        </p>
                        {plugin.hooksUsed.length > 0 && (
                          <p
                            className="text-[11px] font-mono"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Hooks: {plugin.hooksUsed.join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {plugin.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomPlugin(plugin.id)}
                            aria-label={`Remove ${plugin.name}`}
                            className="p-1.5 rounded hover:bg-[var(--danger-soft)] cursor-pointer"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Toggle ${plugin.name}`}
                          onClick={() => onTogglePlugin(plugin.id, !enabled)}
                          className="px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer"
                          style={{
                            backgroundColor: enabled ? 'var(--accent)' : 'var(--bg-input)',
                            borderColor: enabled ? 'var(--accent)' : 'var(--border-strong)',
                            color: enabled ? 'var(--accent-fg)' : 'var(--text-secondary)',
                          }}
                        >
                          {enabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </div>
                    </div>

                    {/* Declarative Plugin Settings */}
                    {enabled && plugin.settingsSchema && plugin.settingsSchema.length > 0 && (
                      <div
                        className="pl-4 space-y-2.5 pt-1"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        {plugin.settingsSchema.map((field) => {
                          const val = currentSettings[field.key] ?? field.defaultValue;
                          if (field.type === 'boolean') {
                            return (
                              <label
                                key={field.key}
                                className="flex items-center justify-between gap-3 text-xs cursor-pointer"
                              >
                                <div>
                                  <span className="font-medium">{field.label}</span>
                                  {field.description && (
                                    <p
                                      className="text-[11px]"
                                      style={{ color: 'var(--text-muted)' }}
                                    >
                                      {field.description}
                                    </p>
                                  )}
                                </div>
                                <input
                                  type="checkbox"
                                  checked={Boolean(val)}
                                  onChange={(e) =>
                                    onUpdateSetting(plugin.id, field.key, e.target.checked)
                                  }
                                  className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                                />
                              </label>
                            );
                          }
                          return (
                            <div key={field.key} className="space-y-1">
                              <label
                                htmlFor={`${plugin.id}-${field.key}`}
                                className="block text-xs font-medium"
                              >
                                {field.label}
                              </label>
                              <input
                                id={`${plugin.id}-${field.key}`}
                                type="text"
                                value={String(val)}
                                onChange={(e) =>
                                  onUpdateSetting(plugin.id, field.key, e.target.value)
                                }
                                className="w-full text-xs px-2.5 py-1.5 rounded-md border outline-none"
                                style={{
                                  backgroundColor: 'var(--bg-input)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--text-primary)',
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'tweaks' && uiTweaksPlugin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <h3 className="text-sm font-semibold">Inbox Layout & Reading Tweaks</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Applied live across the thread list and reading viewport.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePlugin('ui-tweaks-pack', !uiTweaksEnabled)}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer"
                  style={{
                    backgroundColor: uiTweaksEnabled ? 'var(--accent)' : 'var(--bg-input)',
                    borderColor: uiTweaksEnabled ? 'var(--accent)' : 'var(--border-strong)',
                    color: uiTweaksEnabled ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  }}
                >
                  {uiTweaksEnabled ? 'Tweaks Active' : 'Enable Tweaks'}
                </button>
              </div>

              <div className="space-y-3">
                {(uiTweaksPlugin.settingsSchema ?? []).map((field) => {
                  const checked = Boolean(
                    uiTweaksSettings[field.key] ?? field.defaultValue
                  );
                  return (
                    <label
                      key={field.key}
                      className="flex items-center justify-between gap-4 p-3 rounded-lg border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-sidebar)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div className="text-sm font-medium">{field.label}</div>
                        {field.description && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {field.description}
                          </div>
                        )}
                      </div>
                      <input
                        type="checkbox"
                        disabled={!uiTweaksEnabled}
                        checked={checked}
                        onChange={(e) =>
                          onUpdateSetting('ui-tweaks-pack', field.key, e.target.checked)
                        }
                        className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <form onSubmit={handleCreateCustom} className="space-y-4">
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Build a custom inbox plugin using the same hook pipeline. Keyword rules
                attach inline metadata or reading banners; snippets appear in the composer.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="custom-plugin-name" className="block text-xs font-medium">
                    Plugin name
                  </label>
                  <input
                    id="custom-plugin-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Urgent Invoice Radar"
                    className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="custom-plugin-category" className="block text-xs font-medium">
                    Category
                  </label>
                  <select
                    id="custom-plugin-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PluginCategory)}
                    className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="inbox">Inbox enhancement</option>
                    <option value="composer">Composer helper</option>
                    <option value="ui-tweak">UI tweak</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="custom-plugin-desc" className="block text-xs font-medium">
                  Description
                </label>
                <input
                  id="custom-plugin-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What does this plugin add to your workflow?"
                  className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="custom-plugin-keyword" className="block text-xs font-medium">
                    Match keyword or sender (for inbox rule)
                  </label>
                  <input
                    id="custom-plugin-keyword"
                    type="text"
                    value={matchKeyword}
                    onChange={(e) => setMatchKeyword(e.target.value)}
                    placeholder="e.g. invoice, review, pacificair"
                    className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="custom-plugin-badge" className="block text-xs font-medium">
                    Thread list inline label
                  </label>
                  <input
                    id="custom-plugin-badge"
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g. Action Required"
                    className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="custom-plugin-banner" className="block text-xs font-medium">
                  Reading pane banner note (optional)
                </label>
                <input
                  id="custom-plugin-banner"
                  type="text"
                  value={bannerNote}
                  onChange={(e) => setBannerNote(e.target.value)}
                  placeholder="e.g. Verify PO number before approving payment."
                  className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="custom-plugin-snip-label" className="block text-xs font-medium">
                    Composer snippet button label
                  </label>
                  <input
                    id="custom-plugin-snip-label"
                    type="text"
                    value={snippetLabel}
                    onChange={(e) => setSnippetLabel(e.target.value)}
                    placeholder="e.g. Approved"
                    className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="custom-plugin-snip-text" className="block text-xs font-medium">
                    Composer snippet text
                  </label>
                  <input
                    id="custom-plugin-snip-text"
                    type="text"
                    value={snippetText}
                    onChange={(e) => setSnippetText(e.target.value)}
                    placeholder="Text inserted into replies"
                    className="w-full text-xs px-3 py-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-5 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tweakCompact}
                    onChange={(e) => setTweakCompact(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  <span>Force compact thread list</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tweakMono}
                    onChange={(e) => setTweakMono(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  <span>Monospace reader</span>
                </label>
              </div>

              {formError && (
                <p className="text-xs" style={{ color: 'var(--danger)' }}>
                  {formError}
                </p>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  Register plugin
                </button>
              </div>
            </form>
          )}

          {activeTab === 'sdk' && (
            <div className="space-y-3 text-xs">
              <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Every built-in and custom feature uses the same lightweight{' '}
                <code className="font-mono">KestrelPlugin</code> interface defined in{' '}
                <code className="font-mono">src/plugins/sdk.ts</code>. Add new modules to{' '}
                <code className="font-mono">src/plugins/builtinPlugins.ts</code> or create
                one at runtime in the Create Plugin tab.
              </p>
              <pre
                className="p-3.5 rounded-lg border font-mono text-[11px] leading-relaxed overflow-x-auto"
                style={{
                  backgroundColor: 'var(--bg-sidebar)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >{`export const myCustomPlugin: KestrelPlugin = {
  id: 'vip-triage',
  name: 'VIP Triage',
  version: '1.0.0',
  author: 'Your Team',
  category: 'inbox',
  defaultEnabled: true,
  hooksUsed: ['onRenderThreadMeta', 'onRenderReadingBanner'],

  onRenderThreadMeta(thread) {
    if (thread.subject.toLowerCase().includes('urgent')) {
      return { pluginId: 'vip-triage', text: 'Priority', tone: 'warning' };
    }
    return null;
  },

  onComposerSnippets() {
    return [{ id: 'ack', pluginId: 'vip-triage', label: 'On it', text: 'Looking into this now.' }];
  }
};`}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
