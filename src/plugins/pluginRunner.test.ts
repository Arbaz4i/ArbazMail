import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_PLUGINS } from './builtinPlugins';
import {
  collectComposerSnippets,
  collectReadingBanners,
  collectReadingSidebarBlocks,
  collectThreadMeta,
  collectUiTweaks,
  compileCustomPlugin,
  getDefaultPluginEnabledMap,
  getDefaultPluginSettings,
  resolveActivePlugins,
} from './pluginRunner';
import type { MailThread } from '../types/mail';
import type { CustomPluginDefinition, PluginHostActions } from './sdk';

const noopActions: PluginHostActions = {
  setSearchQuery: () => {},
  archiveThread: () => {},
  toggleLabel: () => {},
  openComposeWithReply: () => {},
  notify: () => {},
  setTheme: () => {},
};

const sampleThread: MailThread = {
  id: 'thr_1',
  accountId: 'acc_work',
  subject: 'Urgent Contract Invoice Review',
  participants: [{ name: 'Client Ops', email: 'ops@acme.io' }],
  messages: [
    {
      id: 'm1',
      threadId: 'thr_1',
      accountId: 'acc_work',
      from: { name: 'Client Ops', email: 'ops@acme.io' },
      to: [{ name: 'Jordan', email: 'jordan@kestrel.studio' }],
      subject: 'Urgent Contract Invoice Review',
      body: 'Please review the Q1 invoice before Friday.',
      timestamp: '2026-12-13T18:00:00.000Z',
      isUnread: true,
      headers: {
        listUnsubscribe: 'mailto:unsub@acme.io',
        hasTrackingPixel: true,
      },
    },
  ],
  folder: 'inbox',
  labels: ['Finance'],
  isStarred: false,
  isUnread: true,
  lastMessageAt: '2026-12-13T18:00:00.000Z',
};

test('builtin plugins collect thread meta, banners, sidebar insights, and snippets', () => {
  const enabledMap = getDefaultPluginEnabledMap(BUILTIN_PLUGINS);
  const settings = getDefaultPluginSettings(BUILTIN_PLUGINS);
  const active = resolveActivePlugins(BUILTIN_PLUGINS, [], enabledMap);

  const ctx = {
    allThreads: [sampleThread],
    accounts: [],
    backendStatus: 'connected' as const,
    actions: noopActions,
  };

  const meta = collectThreadMeta(active, sampleThread, ctx, settings);
  assert.equal(meta.some((m) => m.text === 'Newsletter'), true);

  const banners = collectReadingBanners(active, sampleThread, ctx, settings);
  assert.equal(banners.length, 1);
  assert.equal(banners[0].actionLabel, 'Unsubscribe & Archive');

  const sidebar = collectReadingSidebarBlocks(active, sampleThread, ctx, settings);
  assert.equal(sidebar.length, 1);
  assert.equal(sidebar[0].rows[1].value, 'acme.io');

  const snippets = collectComposerSnippets(active, ctx, settings);
  assert.equal(snippets.length, 3);
});

test('disabling a plugin stops its hooks and UI tweaks from executing', () => {
  const enabledMap = {
    ...getDefaultPluginEnabledMap(BUILTIN_PLUGINS),
    'newsletter-shield': false,
    'ui-tweaks-pack': false,
  };
  const settings = {
    ...getDefaultPluginSettings(BUILTIN_PLUGINS),
    'ui-tweaks-pack': {
      compactDensity: true,
      hideAvatars: true,
      monospaceBody: false,
      wideReadingPane: false,
    },
  };

  const active = resolveActivePlugins(BUILTIN_PLUGINS, [], enabledMap);
  const tweaks = collectUiTweaks(active, settings);
  assert.equal(tweaks.compactDensity, false);
  assert.equal(tweaks.hideAvatars, false);

  const banners = collectReadingBanners(
    active,
    sampleThread,
    {
      allThreads: [sampleThread],
      accounts: [],
      backendStatus: 'offline',
      actions: noopActions,
    },
    settings
  );
  assert.equal(banners.length, 0);
});

test('compileCustomPlugin creates working keyword rules, snippets, and UI tweaks', () => {
  const customDef: CustomPluginDefinition = {
    id: 'custom_vip_invoice',
    name: 'VIP Invoice Radar',
    description: 'Highlights urgent invoices and adds a quick finance snippet.',
    category: 'inbox',
    matchKeyword: 'invoice',
    badgeText: 'Priority Billing',
    bannerNote: 'Flagged by VIP Invoice Radar rule.',
    snippetLabel: 'Finance Approved',
    snippetText: 'Approved for payment in this cycle.',
    uiTweaks: {
      compactDensity: true,
    },
    enabled: true,
  };

  const compiled = compileCustomPlugin(customDef);
  const active = resolveActivePlugins([], [customDef], { [compiled.id]: true });
  const ctx = {
    allThreads: [sampleThread],
    accounts: [],
    backendStatus: 'connected' as const,
    actions: noopActions,
  };

  const meta = collectThreadMeta(active, sampleThread, ctx, {});
  assert.equal(meta.length, 1);
  assert.equal(meta[0].text, 'Priority Billing');

  const snippets = collectComposerSnippets(active, ctx, {});
  assert.equal(snippets[0].label, 'Finance Approved');

  const tweaks = collectUiTweaks(active, {});
  assert.equal(tweaks.compactDensity, true);
});
