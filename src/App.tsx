import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BUILTIN_THEMES,
  BackendStatus,
  DraftMessage,
  FolderId,
  MailAccount,
  MailThread,
  ThemeId,
} from './types/mail';
import {
  appendReplyToThread,
  archiveThread,
  computeFolderCounts,
  createOutboundThread,
  dispatchScheduledThreads,
  filterThreads,
  moveThreadToInbox,
  permanentlyDeleteThread,
  setThreadUnread,
  snoozeThread,
  toggleLabelOnThread,
  toggleStarThread,
  trashThread,
  wakeSnoozedThreads,
} from './utils/mailEngine';
import {
  createSeedDrafts,
  createSeedThreads,
  SEED_ACCOUNTS,
  SEED_LABELS,
} from './data/seedMail';
import { BUILTIN_PLUGINS } from './plugins/builtinPlugins';
import {
  collectComposerSnippets,
  collectPluginCommands,
  collectUiTweaks,
  getDefaultPluginEnabledMap,
  getDefaultPluginSettings,
  PluginSettingsStore,
  resolveActivePlugins,
} from './plugins/pluginRunner';
import { CustomPluginDefinition, PluginHostActions } from './plugins/sdk';
import {
  cancelBackendSendLater,
  cancelBackendSnooze,
  checkBackendHealth,
  pollBackendScheduler,
  scheduleBackendSendLater,
  scheduleBackendSnooze,
} from './services/backendClient';
import { Sidebar } from './components/Sidebar';
import { ThreadList } from './components/ThreadList';
import { ReadingPane } from './components/ReadingPane';
import { ComposeModal } from './components/ComposeModal';
import { PluginManagerModal } from './components/PluginManagerModal';
import { AccountModal } from './components/AccountModal';
import { ThemeModal } from './components/ThemeModal';
import { CommandEntry, CommandPalette } from './components/CommandPalette';

const STORAGE_KEYS = {
  accounts: 'kestrel.accounts.v1',
  threads: 'kestrel.threads.v1',
  drafts: 'kestrel.drafts.v1',
  labels: 'kestrel.labels.v1',
  theme: 'kestrel.theme.v1',
  pluginEnabled: 'kestrel.pluginEnabled.v1',
  pluginSettings: 'kestrel.pluginSettings.v1',
  customPlugins: 'kestrel.customPlugins.v1',
  localOnly: 'kestrel.localOnly.v1',
};

function loadJson<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export default function App() {
  const [accounts, setAccounts] = useState<MailAccount[]>(() =>
    loadJson(STORAGE_KEYS.accounts, () => SEED_ACCOUNTS)
  );
  const [threads, setThreads] = useState<MailThread[]>(() =>
    loadJson(STORAGE_KEYS.threads, () => createSeedThreads())
  );
  const [drafts, setDrafts] = useState<DraftMessage[]>(() =>
    loadJson(STORAGE_KEYS.drafts, () => createSeedDrafts())
  );
  const [labels, setLabels] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.labels, () => SEED_LABELS)
  );
  const [themeId, setThemeId] = useState<ThemeId>(() =>
    loadJson(STORAGE_KEYS.theme, () => 'studio-light')
  );
  const [pluginEnabled, setPluginEnabled] = useState<Record<string, boolean>>(() =>
    loadJson(STORAGE_KEYS.pluginEnabled, () =>
      getDefaultPluginEnabledMap(BUILTIN_PLUGINS)
    )
  );
  const [pluginSettings, setPluginSettings] = useState<PluginSettingsStore>(() =>
    loadJson(STORAGE_KEYS.pluginSettings, () =>
      getDefaultPluginSettings(BUILTIN_PLUGINS)
    )
  );
  const [customPlugins, setCustomPlugins] = useState<CustomPluginDefinition[]>(() =>
    loadJson(STORAGE_KEYS.customPlugins, () => [])
  );
  const [localOnlyMode, setLocalOnlyMode] = useState<boolean>(() =>
    loadJson(STORAGE_KEYS.localOnly, () => false)
  );

  const [selectedAccountId, setSelectedAccountId] = useState<string | 'all'>('all');
  const [activeFolder, setActiveFolder] = useState<FolderId>('inbox');
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [activeDraft, setActiveDraft] = useState<DraftMessage | null>(null);
  const [showPluginsModal, setShowPluginsModal] = useState(false);
  const [showAccountsModal, setShowAccountsModal] = useState(false);
  const [showThemesModal, setShowThemesModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileReaderOpen, setMobileReaderOpen] = useState(false);

  const [backendStatus, setBackendStatus] = useState<BackendStatus>('offline');
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Persist core mail state locally
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.threads, JSON.stringify(threads));
  }, [threads]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(drafts));
  }, [drafts]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.labels, JSON.stringify(labels));
  }, [labels]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(themeId));
    const themeObj = BUILTIN_THEMES.find((t) => t.id === themeId);
    const root = document.documentElement;
    root.setAttribute('data-theme', themeId);
    if (themeObj?.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [themeId]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.pluginEnabled,
      JSON.stringify(pluginEnabled)
    );
  }, [pluginEnabled]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.pluginSettings,
      JSON.stringify(pluginSettings)
    );
  }, [pluginSettings]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.customPlugins,
      JSON.stringify(customPlugins)
    );
  }, [customPlugins]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.localOnly,
      JSON.stringify(localOnlyMode)
    );
  }, [localOnlyMode]);

  // Check optional backend health
  useEffect(() => {
    let cancelled = false;
    checkBackendHealth(localOnlyMode).then((res) => {
      if (cancelled) return;
      if (localOnlyMode) {
        setBackendStatus('local-only');
      } else {
        setBackendStatus(res.available ? 'connected' : 'offline');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [localOnlyMode]);

  // Poll optional backend scheduler for Snooze wakeups & Send Later dispatches
  useEffect(() => {
    if (backendStatus !== 'connected') return;

    const hasPending = threads.some(
      (t) => t.folder === 'snoozed' || t.folder === 'scheduled'
    );
    if (!hasPending) return;

    const tick = async () => {
      const result = await pollBackendScheduler();
      const nowIso = new Date().toISOString();

      setThreads((prev) => {
        const woken = wakeSnoozedThreads(prev, nowIso);
        const dispatched = dispatchScheduledThreads(woken.threads, nowIso);

        // Also honor explicit backend due IDs if clocks differ slightly
        let next = dispatched.threads;
        const wokenSet = new Set([...woken.wokenIds, ...(result?.dueSnoozes ?? [])]);
        const sentSet = new Set([
          ...dispatched.dispatchedIds,
          ...(result?.dueSends ?? []),
        ]);

        if (wokenSet.size > 0 || sentSet.size > 0) {
          next = next.map((t) => {
            if (wokenSet.has(t.id) && t.folder === 'snoozed') {
              return {
                ...t,
                folder: 'inbox',
                snoozedUntil: undefined,
                isUnread: true,
                lastMessageAt: nowIso,
              };
            }
            if (sentSet.has(t.id) && t.folder === 'scheduled') {
              return {
                ...t,
                folder: 'sent',
                scheduledFor: undefined,
                lastMessageAt: nowIso,
              };
            }
            return t;
          });
        }
        return next;
      });
    };

    const interval = setInterval(tick, 3000);
    return () => clearInterval(interval);
  }, [backendStatus, threads]);

  // Active plugins & UI tweaks
  const activePlugins = useMemo(
    () => resolveActivePlugins(BUILTIN_PLUGINS, customPlugins, pluginEnabled),
    [customPlugins, pluginEnabled]
  );

  const uiTweaks = useMemo(
    () => collectUiTweaks(activePlugins, pluginSettings),
    [activePlugins, pluginSettings]
  );

  const snoozePluginEnabled = useMemo(
    () => activePlugins.some((p) => p.id === 'snooze-send-later'),
    [activePlugins]
  );

  // Filtered threads & counts
  const visibleThreads = useMemo(
    () =>
      filterThreads(threads, {
        folder: activeFolder,
        accountId: selectedAccountId,
        labelFilter: activeLabel,
        unreadOnly,
        searchQuery,
      }),
    [threads, activeFolder, selectedAccountId, activeLabel, unreadOnly, searchQuery]
  );

  const counts = useMemo(
    () => computeFolderCounts(threads, selectedAccountId, drafts.length),
    [threads, selectedAccountId, drafts.length]
  );

  const selectedThread = useMemo(() => {
    if (selectedThreadId) {
      const found = visibleThreads.find((t) => t.id === selectedThreadId);
      if (found) return found;
    }
    return visibleThreads[0] ?? null;
  }, [visibleThreads, selectedThreadId]);

  // Auto-save draft changes into drafts list
  const upsertDraft = useCallback((updated: DraftMessage) => {
    setActiveDraft(updated);
    setDrafts((prev) => {
      const exists = prev.some((d) => d.id === updated.id);
      if (exists) {
        return prev.map((d) => (d.id === updated.id ? updated : d));
      }
      return [updated, ...prev];
    });
  }, []);

  const openNewCompose = useCallback(() => {
    const defaultAccount =
      (selectedAccountId !== 'all'
        ? accounts.find((a) => a.id === selectedAccountId)
        : accounts[0]) ?? accounts[0];
    if (!defaultAccount) return;

    const sig = defaultAccount.signature ? `\n\n${defaultAccount.signature}` : '';
    const draft: DraftMessage = {
      id: `draft_${Date.now()}`,
      accountId: defaultAccount.id,
      mode: 'new',
      to: '',
      cc: '',
      bcc: '',
      subject: '',
      body: sig,
      attachments: [],
      updatedAt: new Date().toISOString(),
    };
    upsertDraft(draft);
  }, [accounts, selectedAccountId, upsertDraft]);

  const openReplyCompose = useCallback(
    (
      thread: MailThread,
      mode: 'reply' | 'replyAll' | 'forward',
      presetBody?: string
    ) => {
      const account =
        accounts.find((a) => a.id === thread.accountId) ?? accounts[0];
      if (!account) return;
      const latest = thread.messages[thread.messages.length - 1];

      let to = '';
      let cc = '';
      let subject = thread.subject;

      if (mode === 'reply') {
        to = latest.from.email === account.email
          ? latest.to.map((r) => r.email).join(', ')
          : latest.from.email;
        subject = thread.subject.startsWith('Re:')
          ? thread.subject
          : `Re: ${thread.subject}`;
      } else if (mode === 'replyAll') {
        const recipients = new Set<string>();
        [latest.from, ...latest.to, ...(latest.cc ?? [])].forEach((p) => {
          if (p.email.toLowerCase() !== account.email.toLowerCase()) {
            recipients.add(p.email);
          }
        });
        to = Array.from(recipients).join(', ');
        subject = thread.subject.startsWith('Re:')
          ? thread.subject
          : `Re: ${thread.subject}`;
      } else {
        subject = thread.subject.startsWith('Fwd:')
          ? thread.subject
          : `Fwd: ${thread.subject}`;
      }

      const quoted = `\n\n--- On ${new Date(latest.timestamp).toLocaleString()}, ${latest.from.name} wrote:\n${latest.body}`;
      const body = presetBody
        ? `${presetBody}\n\n${account.signature || ''}${quoted}`
        : `\n\n${account.signature || ''}${quoted}`;

      upsertDraft({
        id: `draft_${Date.now()}`,
        accountId: account.id,
        replyToThreadId: mode === 'forward' ? undefined : thread.id,
        mode,
        to,
        cc,
        bcc: '',
        subject,
        body,
        attachments: [],
        updatedAt: new Date().toISOString(),
      });
    },
    [accounts, upsertDraft]
  );

  // Thread operations
  const handleSelectThread = useCallback((threadId: string) => {
    setSelectedThreadId(threadId);
    setMobileReaderOpen(true);
    setThreads((prev) => setThreadUnread(prev, threadId, false));
  }, []);

  const handleArchiveThread = useCallback(
    (threadId: string) => {
      setThreads((prev) => archiveThread(prev, threadId));
      setSelectedIds((prev) => prev.filter((id) => id !== threadId));
      notify('Conversation archived.');
    },
    [notify]
  );

  const handleTrashThread = useCallback(
    (threadId: string) => {
      setThreads((prev) => trashThread(prev, threadId));
      setSelectedIds((prev) => prev.filter((id) => id !== threadId));
      void cancelBackendSnooze(threadId);
      void cancelBackendSendLater(threadId);
      notify('Moved to Trash.');
    },
    [notify]
  );

  const handleRestoreThread = useCallback(
    (threadId: string) => {
      setThreads((prev) => moveThreadToInbox(prev, threadId));
      void cancelBackendSnooze(threadId);
      notify('Moved back to Inbox.');
    },
    [notify]
  );

  const handleDeleteForever = useCallback(
    (threadId: string) => {
      setThreads((prev) => permanentlyDeleteThread(prev, threadId));
      notify('Conversation deleted permanently.');
    },
    [notify]
  );

  const handleToggleStar = useCallback((threadId: string) => {
    setThreads((prev) => toggleStarThread(prev, threadId));
  }, []);

  const handleToggleUnread = useCallback((threadId: string, unread: boolean) => {
    setThreads((prev) => setThreadUnread(prev, threadId, unread));
  }, []);

  const handleToggleLabel = useCallback((threadId: string, label: string) => {
    setThreads((prev) => toggleLabelOnThread(prev, threadId, label));
  }, []);

  const handleSnoozeThread = useCallback(
    async (threadId: string, wakeAtIso: string) => {
      const ok = await scheduleBackendSnooze(threadId, wakeAtIso);
      if (!ok) {
        notify('Backend scheduler is offline. Snooze requires backend connection.');
        return;
      }
      setThreads((prev) => snoozeThread(prev, threadId, wakeAtIso));
      notify(
        `Snoozed until ${new Date(wakeAtIso).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })}.`
      );
    },
    [notify]
  );

  const handleSendDraft = useCallback(
    (draft: DraftMessage) => {
      const account =
        accounts.find((a) => a.id === draft.accountId) ?? accounts[0];
      if (!account) return;

      if (draft.replyToThreadId) {
        setThreads((prev) =>
          appendReplyToThread(prev, {
            threadId: draft.replyToThreadId!,
            account,
            to: draft.to,
            cc: draft.cc,
            body: draft.body,
            attachments: draft.attachments,
          })
        );
      } else {
        const outbound = createOutboundThread({
          account,
          to: draft.to,
          cc: draft.cc,
          subject: draft.subject,
          body: draft.body,
          attachments: draft.attachments,
        });
        setThreads((prev) => [outbound, ...prev]);
      }

      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      setActiveDraft(null);
      notify(`Message sent from ${account.email}.`);
    },
    [accounts, notify]
  );

  const handleSendLaterDraft = useCallback(
    async (draft: DraftMessage, sendAtIso: string) => {
      const account =
        accounts.find((a) => a.id === draft.accountId) ?? accounts[0];
      if (!account) return;

      const scheduledThread = createOutboundThread({
        account,
        to: draft.to,
        cc: draft.cc,
        subject: draft.subject,
        body: draft.body,
        attachments: draft.attachments,
        scheduledFor: sendAtIso,
      });

      const ok = await scheduleBackendSendLater(scheduledThread.id, sendAtIso);
      if (!ok) {
        notify('Backend scheduler is offline. Send Later requires backend connection.');
        return;
      }

      setThreads((prev) => [scheduledThread, ...prev]);
      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      setActiveDraft(null);
      notify(
        `Scheduled for ${new Date(sendAtIso).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })}.`
      );
    },
    [accounts, notify]
  );

  const handleQuickReplySend = useCallback(
    (thread: MailThread, body: string) => {
      const account =
        accounts.find((a) => a.id === thread.accountId) ?? accounts[0];
      if (!account) return;
      const latest = thread.messages[thread.messages.length - 1];
      const replyTo =
        latest.from.email === account.email
          ? latest.to.map((r) => r.email).join(', ')
          : latest.from.email;

      setThreads((prev) =>
        appendReplyToThread(prev, {
          threadId: thread.id,
          account,
          to: replyTo,
          body,
        })
      );
      notify('Reply sent.');
    },
    [accounts, notify]
  );

  // Plugin host context
  const pluginHostActions: PluginHostActions = useMemo(
    () => ({
      setSearchQuery,
      archiveThread: handleArchiveThread,
      toggleLabel: handleToggleLabel,
      openComposeWithReply: (thread, presetBody) =>
        openReplyCompose(thread, 'reply', presetBody),
      notify,
      setTheme: setThemeId,
    }),
    [handleArchiveThread, handleToggleLabel, notify, openReplyCompose]
  );

  const pluginBaseCtx = useMemo(
    () => ({
      allThreads: threads,
      accounts,
      backendStatus,
      actions: pluginHostActions,
    }),
    [threads, accounts, backendStatus, pluginHostActions]
  );

  const composerSnippets = useMemo(
    () => collectComposerSnippets(activePlugins, pluginBaseCtx, pluginSettings),
    [activePlugins, pluginBaseCtx, pluginSettings]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (
        isEditing ||
        activeDraft ||
        showPluginsModal ||
        showAccountsModal ||
        showThemesModal ||
        showCommandPalette
      ) {
        return;
      }

      if (e.key === 'c' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        openNewCompose();
      } else if (e.key === 'j' && visibleThreads.length > 0) {
        e.preventDefault();
        const idx = visibleThreads.findIndex((t) => t.id === selectedThread?.id);
        const next = visibleThreads[Math.min(idx + 1, visibleThreads.length - 1)];
        if (next) handleSelectThread(next.id);
      } else if (e.key === 'k' && visibleThreads.length > 0) {
        e.preventDefault();
        const idx = visibleThreads.findIndex((t) => t.id === selectedThread?.id);
        const prev = visibleThreads[Math.max(idx - 1, 0)];
        if (prev) handleSelectThread(prev.id);
      } else if (e.key === 'e' && selectedThread && selectedThread.folder === 'inbox') {
        e.preventDefault();
        handleArchiveThread(selectedThread.id);
      } else if (e.key === 's' && selectedThread) {
        e.preventDefault();
        handleToggleStar(selectedThread.id);
      } else if (e.key === 'r' && selectedThread) {
        e.preventDefault();
        openReplyCompose(selectedThread, 'reply');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeDraft,
    handleArchiveThread,
    handleSelectThread,
    handleToggleStar,
    openNewCompose,
    openReplyCompose,
    selectedThread,
    showAccountsModal,
    showCommandPalette,
    showPluginsModal,
    showThemesModal,
    visibleThreads,
  ]);

  const commandEntries: CommandEntry[] = useMemo(() => {
    const base: CommandEntry[] = [
      {
        id: 'cmd-compose',
        label: 'Compose new message',
        group: 'Mail',
        shortcut: 'C',
        onRun: openNewCompose,
      },
      {
        id: 'cmd-inbox',
        label: 'Go to Inbox',
        group: 'Folders',
        onRun: () => {
          setActiveLabel(null);
          setActiveFolder('inbox');
        },
      },
      {
        id: 'cmd-starred',
        label: 'Go to Starred',
        group: 'Folders',
        onRun: () => {
          setActiveLabel(null);
          setActiveFolder('starred');
        },
      },
      {
        id: 'cmd-archive',
        label: 'Go to Archive',
        group: 'Folders',
        onRun: () => {
          setActiveLabel(null);
          setActiveFolder('archive');
        },
      },
      {
        id: 'cmd-plugins',
        label: 'Open Plugins & UI Tweaks',
        group: 'Extend',
        onRun: () => setShowPluginsModal(true),
      },
      {
        id: 'cmd-accounts',
        label: 'Connect or manage mail accounts',
        group: 'Settings',
        onRun: () => setShowAccountsModal(true),
      },
      ...BUILTIN_THEMES.map((t) => ({
        id: `cmd-theme-${t.id}`,
        label: `Switch theme to ${t.name}`,
        group: 'Theme',
        onRun: () => setThemeId(t.id),
      })),
    ];

    const pluginCmds = collectPluginCommands(
      activePlugins,
      pluginBaseCtx,
      pluginSettings
    ).map((pc) => ({
      id: `plugin-${pc.pluginId}-${pc.id}`,
      label: pc.label,
      group: 'Plugin',
      onRun: pc.onRun,
    }));

    return [...base, ...pluginCmds];
  }, [activePlugins, openNewCompose, pluginBaseCtx, pluginSettings]);

  return (
    <div
      className="h-screen w-screen overflow-hidden flex"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <Sidebar
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        onSelectAccount={(id) => {
          setSelectedAccountId(id);
          setSelectedIds([]);
        }}
        activeFolder={activeFolder}
        onSelectFolder={(folder) => {
          setActiveFolder(folder);
          setSelectedIds([]);
          setMobileReaderOpen(false);
        }}
        labels={labels}
        activeLabel={activeLabel}
        onSelectLabel={(lbl) => {
          setActiveLabel(lbl);
          setSelectedIds([]);
          setMobileReaderOpen(false);
        }}
        onAddLabel={(lbl) => {
          if (!labels.includes(lbl)) {
            setLabels((prev) => [...prev, lbl]);
          }
        }}
        counts={counts}
        snoozeEnabled={snoozePluginEnabled}
        backendStatus={backendStatus}
        onCompose={openNewCompose}
        onOpenPlugins={() => setShowPluginsModal(true)}
        onOpenThemes={() => setShowThemesModal(true)}
        onOpenAccounts={() => setShowAccountsModal(true)}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <ThreadList
        folder={activeFolder}
        activeLabel={activeLabel}
        threads={visibleThreads}
        drafts={drafts}
        accounts={accounts}
        selectedThreadId={selectedThread?.id ?? null}
        selectedIds={selectedIds}
        searchQuery={searchQuery}
        unreadOnly={unreadOnly}
        uiTweaks={uiTweaks}
        activePlugins={activePlugins}
        pluginBaseCtx={pluginBaseCtx}
        pluginSettings={pluginSettings}
        onSearchChange={setSearchQuery}
        onToggleUnreadOnly={() => setUnreadOnly((v) => !v)}
        onSelectThread={handleSelectThread}
        onOpenDraft={(draft) => setActiveDraft(draft)}
        onDeleteDraft={(draftId) => {
          setDrafts((prev) => prev.filter((d) => d.id !== draftId));
          notify('Draft discarded.');
        }}
        onToggleSelectId={(id) =>
          setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
          )
        }
        onSelectAll={() => setSelectedIds(visibleThreads.map((t) => t.id))}
        onClearSelection={() => setSelectedIds([])}
        onBulkArchive={() => {
          selectedIds.forEach((id) => setThreads((prev) => archiveThread(prev, id)));
          notify(`Archived ${selectedIds.length} conversations.`);
          setSelectedIds([]);
        }}
        onBulkTrash={() => {
          selectedIds.forEach((id) => setThreads((prev) => trashThread(prev, id)));
          notify(`Moved ${selectedIds.length} conversations to Trash.`);
          setSelectedIds([]);
        }}
        onBulkMarkRead={(unread) => {
          selectedIds.forEach((id) =>
            setThreads((prev) => setThreadUnread(prev, id, unread))
          );
          setSelectedIds([]);
        }}
        onArchiveOne={handleArchiveThread}
        onTrashOne={handleTrashThread}
        onToggleStarOne={handleToggleStar}
        onCompose={openNewCompose}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        hiddenOnMobile={mobileReaderOpen}
      />

      <ReadingPane
        thread={selectedThread}
        accounts={accounts}
        labels={labels}
        snoozeEnabled={snoozePluginEnabled}
        backendStatus={backendStatus}
        uiTweaks={uiTweaks}
        activePlugins={activePlugins}
        pluginBaseCtx={pluginBaseCtx}
        pluginSettings={pluginSettings}
        onBackMobile={() => setMobileReaderOpen(false)}
        onReply={openReplyCompose}
        onQuickReplySend={handleQuickReplySend}
        onArchive={handleArchiveThread}
        onRestoreToInbox={handleRestoreThread}
        onTrash={handleTrashThread}
        onDeleteForever={handleDeleteForever}
        onToggleStar={handleToggleStar}
        onToggleUnread={handleToggleUnread}
        onToggleLabel={handleToggleLabel}
        onSnooze={handleSnoozeThread}
        visibleOnMobile={mobileReaderOpen}
      />

      {/* Modals */}
      {activeDraft && (
        <ComposeModal
          draft={activeDraft}
          accounts={accounts}
          snippets={composerSnippets}
          sendLaterEnabled={snoozePluginEnabled}
          backendStatus={backendStatus}
          onChangeDraft={upsertDraft}
          onSend={handleSendDraft}
          onSendLater={handleSendLaterDraft}
          onDiscardDraft={(draftId) => {
            setDrafts((prev) => prev.filter((d) => d.id !== draftId));
            setActiveDraft(null);
            notify('Draft discarded.');
          }}
          onClose={() => setActiveDraft(null)}
        />
      )}

      {showPluginsModal && (
        <PluginManagerModal
          builtinPlugins={BUILTIN_PLUGINS}
          customPlugins={customPlugins}
          enabledMap={pluginEnabled}
          settingsStore={pluginSettings}
          onTogglePlugin={(pluginId, enabled) =>
            setPluginEnabled((prev) => ({ ...prev, [pluginId]: enabled }))
          }
          onUpdateSetting={(pluginId, key, value) =>
            setPluginSettings((prev) => ({
              ...prev,
              [pluginId]: { ...(prev[pluginId] ?? {}), [key]: value },
            }))
          }
          onAddCustomPlugin={(def) => {
            setCustomPlugins((prev) => [...prev, def]);
            setPluginEnabled((prev) => ({ ...prev, [def.id]: true }));
            notify(`Registered plugin "${def.name}".`);
          }}
          onDeleteCustomPlugin={(id) => {
            setCustomPlugins((prev) => prev.filter((p) => p.id !== id));
            notify('Custom plugin removed.');
          }}
          onClose={() => setShowPluginsModal(false)}
        />
      )}

      {showAccountsModal && (
        <AccountModal
          accounts={accounts}
          backendStatus={backendStatus}
          localOnlyMode={localOnlyMode}
          onToggleLocalOnlyMode={setLocalOnlyMode}
          onAddAccount={(acc) => {
            setAccounts((prev) => [...prev, acc]);
            notify(`Connected ${acc.email}.`);
          }}
          onToggleAccountSync={(id) =>
            setAccounts((prev) =>
              prev.map((a) =>
                a.id === id ? { ...a, syncEnabled: !a.syncEnabled } : a
              )
            )
          }
          onRemoveAccount={(id) => {
            setAccounts((prev) => prev.filter((a) => a.id !== id));
            if (selectedAccountId === id) setSelectedAccountId('all');
            notify('Account disconnected.');
          }}
          onClose={() => setShowAccountsModal(false)}
        />
      )}

      {showThemesModal && (
        <ThemeModal
          activeTheme={themeId}
          onSelectTheme={(t) => {
            setThemeId(t);
            notify(`Theme switched to ${BUILTIN_THEMES.find((x) => x.id === t)?.name}.`);
          }}
          onClose={() => setShowThemesModal(false)}
        />
      )}

      {showCommandPalette && (
        <CommandPalette
          commands={commandEntries}
          onClose={() => setShowCommandPalette(false)}
        />
      )}

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-modal)',
            color: 'var(--text-primary)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
