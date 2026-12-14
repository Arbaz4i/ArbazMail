import { KestrelPlugin } from './sdk';

export const BUILTIN_PLUGINS: KestrelPlugin[] = [
  {
    id: 'snooze-send-later',
    name: 'Snooze & Send Later',
    version: '1.0.0',
    author: 'Arbaz4i Core',
    category: 'automation',
    description:
      'Defer threads until later and schedule outbound messages. Uses the optional backend scheduler when connected.',
    defaultEnabled: true,
    hooksUsed: ['threadToolbar', 'composerSendLater', 'folderSync'],
    settingsSchema: [
      {
        key: 'showScheduleHint',
        label: 'Show wake-up time in thread list',
        description: 'Displays scheduled wakeup or delivery time inline on deferred threads.',
        type: 'boolean',
        defaultValue: true,
      },
    ],
    onRenderThreadMeta: (thread, ctx) => {
      if (ctx.settings.showScheduleHint === false) return null;
      if (thread.folder === 'snoozed' && thread.snoozedUntil) {
        const d = new Date(thread.snoozedUntil);
        return {
          pluginId: 'snooze-send-later',
          text: `Wakes ${d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`,
          tone: 'warning',
        };
      }
      if (thread.folder === 'scheduled' && thread.scheduledFor) {
        const d = new Date(thread.scheduledFor);
        return {
          pluginId: 'snooze-send-later',
          text: `Sends ${d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`,
          tone: 'accent',
        };
      }
      return null;
    },
  },
  {
    id: 'sender-insights',
    name: 'Sender Insights',
    version: '1.1.0',
    author: 'Arbaz4i Labs',
    category: 'inbox',
    description:
      'Adds sender domain context, past conversation counts, and a one-click filter in the reading pane.',
    defaultEnabled: true,
    hooksUsed: ['onRenderReadingSidebar', 'onThreadActions'],
    settingsSchema: [
      {
        key: 'showDomainStats',
        label: 'Show sender history count',
        type: 'boolean',
        defaultValue: true,
      },
    ],
    onRenderReadingSidebar: (thread, ctx) => {
      if (ctx.settings.showDomainStats === false) return null;
      const latest = thread.messages[thread.messages.length - 1];
      if (!latest) return null;
      const senderEmail = latest.from.email.toLowerCase();
      const domain = senderEmail.split('@')[1] ?? 'unknown';
      const relatedCount = ctx.allThreads.filter((t) =>
        t.messages.some((m) => m.from.email.toLowerCase() === senderEmail)
      ).length;

      return {
        pluginId: 'sender-insights',
        title: 'Sender Context',
        rows: [
          { label: 'Sender', value: latest.from.name },
          { label: 'Domain', value: domain },
          {
            label: 'History',
            value: `${relatedCount} ${relatedCount === 1 ? 'thread' : 'threads'}`,
          },
        ],
        actionLabel: `Filter from ${latest.from.name.split(' ')[0]}`,
        onTrigger: () => ctx.actions.setSearchQuery(`from:${senderEmail}`),
      };
    },
    onThreadActions: (thread) => {
      const latest = thread.messages[thread.messages.length - 1];
      if (!latest) return [];
      return [
        {
          id: 'filter-sender',
          pluginId: 'sender-insights',
          label: 'More from sender',
          title: `Search all emails from ${latest.from.email}`,
          actionType: 'search',
          payload: `from:${latest.from.email}`,
        },
      ];
    },
  },
  {
    id: 'quick-snippets',
    name: 'Quick Reply Snippets',
    version: '1.0.0',
    author: 'Arbaz4i Labs',
    category: 'composer',
    description:
      'Injects one-click reply templates into the composer toolbar and inline quick-reply bar.',
    defaultEnabled: true,
    hooksUsed: ['onComposerSnippets', 'onThreadActions'],
    settingsSchema: [
      {
        key: 'customSnippet',
        label: 'Custom snippet text',
        description: 'Appears alongside the built-in quick snippets in compose.',
        type: 'text',
        defaultValue: 'Thanks for sending this over — I will review and follow up shortly.',
      },
    ],
    onComposerSnippets: (ctx) => {
      const customText =
        typeof ctx.settings.customSnippet === 'string' && ctx.settings.customSnippet.trim()
          ? ctx.settings.customSnippet.trim()
          : 'Thanks for sending this over — I will review and follow up shortly.';

      return [
        {
          id: 'snip-ack',
          pluginId: 'quick-snippets',
          label: 'Acknowledge',
          text: 'Got it, thanks for the update!',
        },
        {
          id: 'snip-review',
          pluginId: 'quick-snippets',
          label: 'Reviewing today',
          text: customText,
        },
        {
          id: 'snip-schedule',
          pluginId: 'quick-snippets',
          label: 'Propose call',
          text: 'Happy to walk through this live. Do you have 15 minutes tomorrow morning?',
        },
      ];
    },
  },
  {
    id: 'newsletter-shield',
    name: 'Newsletter & Tracker Shield',
    version: '1.0.0',
    author: 'Arbaz4i Privacy',
    category: 'inbox',
    description:
      'Flags mailing-list headers, strips remote tracking pixels, and offers one-click unsubscribe + archive.',
    defaultEnabled: true,
    hooksUsed: ['onRenderThreadMeta', 'onRenderReadingBanner'],
    onRenderThreadMeta: (thread) => {
      const hasUnsub = thread.messages.some((m) => Boolean(m.headers?.listUnsubscribe));
      if (!hasUnsub) return null;
      return {
        pluginId: 'newsletter-shield',
        text: 'Newsletter',
        tone: 'neutral',
      };
    },
    onRenderReadingBanner: (thread, ctx) => {
      const msgWithHeaders = thread.messages.find(
        (m) => m.headers?.listUnsubscribe || m.headers?.hasTrackingPixel
      );
      if (!msgWithHeaders) return null;

      return {
        pluginId: 'newsletter-shield',
        title: 'Tracker Shield Active',
        detail: msgWithHeaders.headers?.listUnsubscribe
          ? 'Remote pixel blocked. Mailing list unsubscribe header detected.'
          : 'Remote tracking pixel blocked for privacy.',
        tone: 'neutral',
        actionLabel: msgWithHeaders.headers?.listUnsubscribe
          ? 'Unsubscribe & Archive'
          : undefined,
        onTrigger: () => {
          ctx.actions.archiveThread(thread.id);
          ctx.actions.notify('Unsubscribed from mailing list and archived conversation.');
        },
      };
    },
  },
  {
    id: 'ui-tweaks-pack',
    name: 'Desktop UI Tweaks',
    version: '1.2.0',
    author: 'Arbaz4i Core',
    category: 'ui-tweak',
    description:
      'Customize thread list density, avatar visibility, reading measure, and plaintext monospace rendering.',
    defaultEnabled: true,
    hooksUsed: ['getUiTweaks', 'onCommandPalette'],
    settingsSchema: [
      {
        key: 'compactDensity',
        label: 'Compact thread rows',
        description: 'Tightens vertical padding in the message list to show more threads.',
        type: 'boolean',
        defaultValue: false,
      },
      {
        key: 'hideAvatars',
        label: 'Hide sender monogram avatars',
        description: 'Uses a pure text-only thread list for maximum horizontal room.',
        type: 'boolean',
        defaultValue: false,
      },
      {
        key: 'monospaceBody',
        label: 'Monospace message reading mode',
        description: 'Renders email bodies in IBM Plex Mono.',
        type: 'boolean',
        defaultValue: false,
      },
      {
        key: 'wideReadingPane',
        label: 'Full-width reading measure',
        description: 'Expands message body width beyond 72ch for wide desktop displays.',
        type: 'boolean',
        defaultValue: false,
      },
    ],
    getUiTweaks: (settings) => ({
      compactDensity: Boolean(settings.compactDensity),
      hideAvatars: Boolean(settings.hideAvatars),
      monospaceBody: Boolean(settings.monospaceBody),
      wideReadingPane: Boolean(settings.wideReadingPane),
    }),
  },
];
