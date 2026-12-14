import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Forward,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  Reply,
  ReplyAll,
  Send,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  Attachment,
  BackendStatus,
  MailAccount,
  MailThread,
} from '../types/mail';
import {
  KestrelPlugin,
  PluginRuntimeContext,
  PluginUiTweaks,
} from '../plugins/sdk';
import {
  collectComposerSnippets,
  collectReadingBanners,
  collectReadingSidebarBlocks,
  collectThreadActions,
  executeThreadAction,
  PluginSettingsStore,
} from '../plugins/pluginRunner';
import { formatBytes, formatFullDateTime } from '../utils/mailEngine';
import { SnoozePopover } from './SnoozePopover';

interface ReadingPaneProps {
  thread: MailThread | null;
  accounts: MailAccount[];
  labels: string[];
  snoozeEnabled: boolean;
  backendStatus: BackendStatus;
  uiTweaks: PluginUiTweaks;
  activePlugins: KestrelPlugin[];
  pluginBaseCtx: Omit<PluginRuntimeContext, 'settings'>;
  pluginSettings: PluginSettingsStore;
  onBackMobile: () => void;
  onReply: (thread: MailThread, mode: 'reply' | 'replyAll' | 'forward') => void;
  onQuickReplySend: (thread: MailThread, body: string) => void;
  onArchive: (threadId: string) => void;
  onRestoreToInbox: (threadId: string) => void;
  onTrash: (threadId: string) => void;
  onDeleteForever: (threadId: string) => void;
  onToggleStar: (threadId: string) => void;
  onToggleUnread: (threadId: string, unread: boolean) => void;
  onToggleLabel: (threadId: string, label: string) => void;
  onSnooze: (threadId: string, wakeAtIso: string) => void;
  visibleOnMobile: boolean;
}

export const ReadingPane: React.FC<ReadingPaneProps> = ({
  thread,
  accounts,
  labels,
  snoozeEnabled,
  backendStatus,
  uiTweaks,
  activePlugins,
  pluginBaseCtx,
  pluginSettings,
  onBackMobile,
  onReply,
  onQuickReplySend,
  onArchive,
  onRestoreToInbox,
  onTrash,
  onDeleteForever,
  onToggleStar,
  onToggleUnread,
  onToggleLabel,
  onSnooze,
  visibleOnMobile,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [quickReplyText, setQuickReplyText] = useState('');
  const [showSnoozeMenu, setShowSnoozeMenu] = useState(false);
  const [showLabelMenu, setShowLabelMenu] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null);

  useEffect(() => {
    setShowSnoozeMenu(false);
    setShowLabelMenu(false);
    setQuickReplyText('');
    setPreviewAttachment(null);
    if (thread && thread.messages.length > 0) {
      const latestId = thread.messages[thread.messages.length - 1].id;
      setExpandedIds({ [latestId]: true });
    }
  }, [thread?.id]);

  if (!thread) {
    return (
      <main
        className={`${
          visibleOnMobile ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col items-center justify-center p-8 text-center`}
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <div
          className="w-12 h-12 rounded-xl border flex items-center justify-center mb-4"
          style={{
            backgroundColor: 'var(--bg-sidebar)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <Mail className="w-5 h-5" />
        </div>
        <h2 className="text-base font-semibold">Select a conversation</h2>
        <p className="text-xs mt-1.5 max-w-xs" style={{ color: 'var(--text-muted)' }}>
          Choose a thread from the list or press <span className="font-mono">J</span> /{' '}
          <span className="font-mono">K</span> to navigate between messages.
        </p>
      </main>
    );
  }

  const threadAccount = accounts.find((a) => a.id === thread.accountId);
  const banners = collectReadingBanners(
    activePlugins,
    thread,
    pluginBaseCtx,
    pluginSettings
  );
  const sidebarBlocks = collectReadingSidebarBlocks(
    activePlugins,
    thread,
    pluginBaseCtx,
    pluginSettings
  );
  const pluginActions = collectThreadActions(
    activePlugins,
    thread,
    pluginBaseCtx,
    pluginSettings
  );
  const snippets = collectComposerSnippets(
    activePlugins,
    pluginBaseCtx,
    pluginSettings
  );

  const toggleMessageExpanded = (msgId: string) => {
    setExpandedIds((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const handleQuickSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickReplyText.trim()) return;
    onQuickReplySend(thread, quickReplyText.trim());
    setQuickReplyText('');
  };

  const handleDownloadAttachment = (att: Attachment) => {
    const content = att.previewText ?? `Attachment: ${att.name} (${att.mimeType})`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main
      className={`${
        visibleOnMobile ? 'flex' : 'hidden md:flex'
      } flex-1 flex-col h-full min-w-0`}
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Top Action Toolbar */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-2.5 border-b flex-wrap"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to thread list"
            className="md:hidden p-1.5 -ml-1 rounded-md hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onReply(thread, 'reply')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            <Reply className="w-3.5 h-3.5" />
            <span>Reply</span>
          </button>

          <button
            type="button"
            onClick={() => onReply(thread, 'replyAll')}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ReplyAll className="w-3.5 h-3.5" />
            <span>Reply all</span>
          </button>

          <button
            type="button"
            onClick={() => onReply(thread, 'forward')}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Forward className="w-3.5 h-3.5" />
            <span>Forward</span>
          </button>

          <span
            className="h-4 w-px mx-1"
            style={{ backgroundColor: 'var(--border-subtle)' }}
            aria-hidden="true"
          />

          {thread.folder === 'inbox' ? (
            <button
              type="button"
              onClick={() => onArchive(thread.id)}
              aria-label="Archive conversation"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archive</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRestoreToInbox(thread.id)}
              aria-label="Move to Inbox"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Move to Inbox</span>
            </button>
          )}

          {snoozeEnabled && thread.folder !== 'trash' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSnoozeMenu((v) => !v);
                  setShowLabelMenu(false);
                }}
                aria-expanded={showSnoozeMenu}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Snooze</span>
              </button>
              {showSnoozeMenu && (
                <div className="absolute left-0 top-full mt-1 z-40">
                  <SnoozePopover
                    mode="snooze"
                    backendStatus={backendStatus}
                    onSchedule={(iso) => onSnooze(thread.id, iso)}
                    onClose={() => setShowSnoozeMenu(false)}
                  />
                </div>
              )}
            </div>
          )}

          {/* Labels dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowLabelMenu((v) => !v);
                setShowSnoozeMenu(false);
              }}
              aria-expanded={showLabelMenu}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Labels</span>
            </button>
            {showLabelMenu && (
              <div
                className="absolute left-0 top-full mt-1 w-48 rounded-lg border p-1.5 z-40"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: 'var(--shadow-modal)',
                }}
              >
                {labels.map((lbl) => {
                  const applied = thread.labels.includes(lbl);
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => onToggleLabel(thread.id, lbl)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <span>{lbl}</span>
                      {applied && (
                        <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Plugin-injected Thread Actions */}
          {pluginActions.map((act) => (
            <button
              key={`${act.pluginId}-${act.id}`}
              type="button"
              title={act.title}
              onClick={() =>
                executeThreadAction(act, thread, pluginBaseCtx.actions)
              }
              className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--accent-text)' }}
            >
              <span>{act.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleUnread(thread.id, !thread.isUnread)}
            aria-label={thread.isUnread ? 'Mark as read' : 'Mark as unread'}
            title={thread.isUnread ? 'Mark as read' : 'Mark as unread'}
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <MailOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleStar(thread.id)}
            aria-label={thread.isStarred ? 'Unstar conversation' : 'Star conversation'}
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              color: thread.isStarred ? 'var(--warning)' : 'var(--text-secondary)',
            }}
          >
            <Star
              className="w-4 h-4"
              fill={thread.isStarred ? 'currentColor' : 'none'}
            />
          </button>

          {thread.folder === 'trash' ? (
            <button
              type="button"
              onClick={() => onDeleteForever(thread.id)}
              aria-label="Delete permanently"
              className="px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[var(--danger-soft)] cursor-pointer"
              style={{ color: 'var(--danger)' }}
            >
              Delete forever
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onTrash(thread.id)}
              aria-label="Move conversation to trash"
              className="p-1.5 rounded-md hover:bg-[var(--danger-soft)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Reader + Optional Plugin Sidebar Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className={uiTweaks.wideReadingPane ? 'w-full' : 'max-w-3xl'}>
            {/* Thread Subject & Clean Unboxed Metadata */}
            <header className="pb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {thread.subject}
              </h2>
              <div
                className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-2 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                <span className="capitalize">{thread.folder}</span>
                {threadAccount && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{threadAccount.email}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {thread.messages.length}{' '}
                  {thread.messages.length === 1 ? 'message' : 'messages'}
                </span>
                {thread.snoozedUntil && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: 'var(--warning)' }}>
                      Snoozed until {formatFullDateTime(thread.snoozedUntil)}
                    </span>
                  </>
                )}
                {thread.scheduledFor && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: 'var(--accent-text)' }}>
                      Scheduled for {formatFullDateTime(thread.scheduledFor)}
                    </span>
                  </>
                )}
                {thread.labels.map((lbl) => (
                  <React.Fragment key={lbl}>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onToggleLabel(thread.id, lbl)}
                      title={`Remove label ${lbl}`}
                      className="font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {lbl}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </header>

            {/* Plugin Reading Banners */}
            {banners.length > 0 && (
              <div className="mt-4 space-y-2">
                {banners.map((banner) => (
                  <div
                    key={`${banner.pluginId}-${banner.title}`}
                    className="flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-sidebar)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <span className="font-semibold">{banner.title}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {banner.detail}
                      </span>
                    </div>
                    {banner.actionLabel && banner.onTrigger && (
                      <button
                        type="button"
                        onClick={banner.onTrigger}
                        className="px-2.5 py-1 rounded font-medium whitespace-nowrap shrink-0 border hover:bg-[var(--bg-hover)] cursor-pointer"
                        style={{
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {banner.actionLabel}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Message Thread Stack */}
            <div className="divide-y divide-[var(--border-subtle)]">
              {thread.messages.map((msg, idx) => {
                const isLast = idx === thread.messages.length - 1;
                const isExpanded = Boolean(expandedIds[msg.id] ?? isLast);

                return (
                  <article key={msg.id} className="py-5">
                    <button
                      type="button"
                      onClick={() => toggleMessageExpanded(msg.id)}
                      aria-expanded={isExpanded}
                      className="w-full flex items-start justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="p-0.5 rounded"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold">
                              {msg.from.name}
                            </span>
                            <span
                              className="text-xs font-mono truncate"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              &lt;{msg.from.email}&gt;
                            </span>
                          </div>
                          {isExpanded ? (
                            <p
                              className="text-xs mt-0.5 truncate"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              To: {msg.to.map((r) => r.name || r.email).join(', ')}
                              {msg.cc && msg.cc.length > 0
                                ? ` · Cc: ${msg.cc.map((r) => r.name || r.email).join(', ')}`
                                : ''}
                            </p>
                          ) : (
                            <p
                              className="text-xs mt-0.5 truncate"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {msg.body.replace(/\s+/g, ' ').trim()}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className="text-xs font-mono tabular-nums whitespace-nowrap shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {formatFullDateTime(msg.timestamp)}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="pl-7 pt-4 space-y-4">
                        <div
                          className={`text-[14px] leading-[1.65] whitespace-pre-wrap ${
                            uiTweaks.monospaceBody ? 'font-mono text-[13px]' : ''
                          }`}
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {msg.body}
                        </div>

                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="pt-2 space-y-2">
                            <div
                              className="text-xs font-medium flex items-center gap-1.5"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                              <span className="tabular-nums">
                                {msg.attachments.length}{' '}
                                {msg.attachments.length === 1
                                  ? 'attachment'
                                  : 'attachments'}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {msg.attachments.map((att) => (
                                <div
                                  key={att.id}
                                  className="flex items-center gap-2.5 px-3 py-2 rounded-md border text-xs"
                                  style={{
                                    backgroundColor: 'var(--bg-sidebar)',
                                    borderColor: 'var(--border-subtle)',
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewAttachment(
                                        previewAttachment?.id === att.id ? null : att
                                      )
                                    }
                                    className="font-medium hover:underline cursor-pointer"
                                  >
                                    {att.name}
                                  </button>
                                  <span
                                    className="font-mono tabular-nums"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    {formatBytes(att.sizeBytes)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadAttachment(att)}
                                    aria-label={`Download ${att.name}`}
                                    className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            {previewAttachment &&
                              msg.attachments.some(
                                (a) => a.id === previewAttachment.id
                              ) && (
                                <pre
                                  className="p-3 rounded-md border text-xs font-mono overflow-x-auto"
                                  style={{
                                    backgroundColor: 'var(--bg-sidebar)',
                                    borderColor: 'var(--border-subtle)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  {previewAttachment.previewText ||
                                    `${previewAttachment.name} (${previewAttachment.mimeType})`}
                                </pre>
                              )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Inline Quick Reply Box */}
            {thread.folder !== 'trash' && (
              <form
                onSubmit={handleQuickSend}
                className="mt-4 rounded-lg border p-3.5 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-sidebar)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {snippets.length > 0 && (
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span
                      className="text-[11px] font-medium mr-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Quick snippets:
                    </span>
                    {snippets.map((snip) => (
                      <button
                        key={`${snip.pluginId}-${snip.id}`}
                        type="button"
                        onClick={() =>
                          setQuickReplyText((prev) =>
                            prev ? `${prev}\n${snip.text}` : snip.text
                          )
                        }
                        className="px-2 py-1 rounded text-[11px] font-medium border hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {snip.label}
                      </button>
                    ))}
                  </div>
                )}

                <label htmlFor="quick-reply-textarea" className="sr-only">
                  Quick reply message
                </label>
                <textarea
                  id="quick-reply-textarea"
                  rows={3}
                  value={quickReplyText}
                  onChange={(e) => setQuickReplyText(e.target.value)}
                  placeholder="Write a quick reply..."
                  className="w-full rounded-md border p-2.5 text-sm outline-none resize-y"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onReply(thread, 'reply')}
                    className="text-xs font-medium hover:underline cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Open full composer
                  </button>
                  <button
                    type="submit"
                    disabled={!quickReplyText.trim()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send reply</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Optional Plugin Reading Sidebar */}
        {sidebarBlocks.length > 0 && (
          <aside
            aria-label="Conversation insights"
            className="hidden xl:block w-64 shrink-0 border-l overflow-y-auto p-4 space-y-5"
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {sidebarBlocks.map((block) => (
              <div key={`${block.pluginId}-${block.title}`} className="space-y-2.5">
                <h3
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {block.title}
                </h3>
                <dl className="space-y-1.5 text-xs">
                  {block.rows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--text-muted)' }}>{row.label}</dt>
                      <dd className="font-medium truncate tabular-nums">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                {block.actionLabel && block.onTrigger && (
                  <button
                    type="button"
                    onClick={block.onTrigger}
                    className="w-full py-1.5 px-2.5 rounded-md border text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {block.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </aside>
        )}
      </div>
    </main>
  );
};
