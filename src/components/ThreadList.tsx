import React from 'react';
import {
  Archive,
  Check,
  MailOpen,
  Menu,
  Paperclip,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DraftMessage, FolderId, MailAccount, MailThread } from '../types/mail';
import { PluginRuntimeContext, PluginUiTweaks } from '../plugins/sdk';
import { collectThreadMeta, PluginSettingsStore } from '../plugins/pluginRunner';
import { KestrelPlugin } from '../plugins/sdk';
import { formatShortTime } from '../utils/mailEngine';

interface ThreadListProps {
  folder: FolderId;
  activeLabel: string | null;
  threads: MailThread[];
  drafts: DraftMessage[];
  accounts: MailAccount[];
  selectedThreadId: string | null;
  selectedIds: string[];
  searchQuery: string;
  unreadOnly: boolean;
  uiTweaks: PluginUiTweaks;
  activePlugins: KestrelPlugin[];
  pluginBaseCtx: Omit<PluginRuntimeContext, 'settings'>;
  pluginSettings: PluginSettingsStore;
  onSearchChange: (q: string) => void;
  onToggleUnreadOnly: () => void;
  onSelectThread: (threadId: string) => void;
  onOpenDraft: (draft: DraftMessage) => void;
  onDeleteDraft: (draftId: string) => void;
  onToggleSelectId: (threadId: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onBulkArchive: () => void;
  onBulkTrash: () => void;
  onBulkMarkRead: (unread: boolean) => void;
  onArchiveOne: (threadId: string) => void;
  onTrashOne: (threadId: string) => void;
  onToggleStarOne: (threadId: string) => void;
  onCompose: () => void;
  onOpenMobileSidebar: () => void;
  hiddenOnMobile: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name.slice(0, 2) || '?').toUpperCase();
}

export const ThreadList: React.FC<ThreadListProps> = ({
  folder,
  activeLabel,
  threads,
  drafts,
  accounts,
  selectedThreadId,
  selectedIds,
  searchQuery,
  unreadOnly,
  uiTweaks,
  activePlugins,
  pluginBaseCtx,
  pluginSettings,
  onSearchChange,
  onToggleUnreadOnly,
  onSelectThread,
  onOpenDraft,
  onDeleteDraft,
  onToggleSelectId,
  onSelectAll,
  onClearSelection,
  onBulkArchive,
  onBulkTrash,
  onBulkMarkRead,
  onArchiveOne,
  onTrashOne,
  onToggleStarOne,
  onCompose,
  onOpenMobileSidebar,
  hiddenOnMobile,
}) => {
  const folderTitle = activeLabel
    ? `Label: ${activeLabel}`
    : folder.charAt(0).toUpperCase() + folder.slice(1);

  const isDraftsView = folder === 'drafts' && !activeLabel && !searchQuery.trim();
  const compact = Boolean(uiTweaks.compactDensity);

  return (
    <section
      aria-label="Conversation list"
      className={`${
        hiddenOnMobile ? 'hidden md:flex' : 'flex'
      } flex-col h-full w-full md:w-[350px] lg:w-[376px] shrink-0 border-r`}
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Search & Header */}
      <div
        className="px-3.5 pt-3 pb-2.5 border-b space-y-2.5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open mailbox navigation"
              className="lg:hidden p-1.5 -ml-1 rounded-md hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm font-semibold truncate">{folderTitle}</h1>
            <span
              className="text-xs font-mono tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {isDraftsView ? drafts.length : threads.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isDraftsView && (
              <button
                type="button"
                onClick={onToggleUnreadOnly}
                aria-pressed={unreadOnly}
                className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border"
                style={{
                  backgroundColor: unreadOnly ? 'var(--accent-soft)' : 'transparent',
                  borderColor: unreadOnly ? 'var(--accent)' : 'var(--border-subtle)',
                  color: unreadOnly ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                Unread only
              </button>
            )}
            <button
              type="button"
              onClick={onCompose}
              aria-label="Compose new message"
              className="lg:hidden px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              Compose
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="search"
            aria-label="Search messages"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search mail (from:, is:unread, has:attachment)..."
            className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md border outline-none transition-colors"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 p-0.5 rounded hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedIds.length > 0 && !isDraftsView && (
        <div
          className="flex items-center justify-between px-3.5 py-2 border-b text-xs"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={
                selectedIds.length === threads.length ? onClearSelection : onSelectAll
              }
              className="font-medium underline cursor-pointer"
              style={{ color: 'var(--accent-text)' }}
            >
              {selectedIds.length === threads.length ? 'None' : 'All'}
            </button>
            <span className="font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {selectedIds.length} selected
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onBulkMarkRead(false)}
              aria-label="Mark selected as read"
              title="Mark read"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-primary)' }}
            >
              <MailOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onBulkArchive}
              aria-label="Archive selected"
              title="Archive"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-primary)' }}
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onBulkTrash}
              aria-label="Move selected to trash"
              title="Delete"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--danger)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* List Viewport */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
        {isDraftsView ? (
          drafts.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium">No saved drafts</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Compose a new message to save a draft automatically.
              </p>
            </div>
          ) : (
            drafts.map((draft) => {
              const account = accounts.find((a) => a.id === draft.accountId);
              return (
                <div
                  key={draft.id}
                  className="group flex items-start justify-between gap-2 px-3.5 py-3 hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDraft(draft)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate" style={{ color: 'var(--danger)' }}>
                        Draft · {draft.to || 'No recipient'}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {formatShortTime(draft.updatedAt)}
                      </span>
                    </div>
                    <p className="text-[13px] font-medium truncate mt-0.5">
                      {draft.subject || '(No subject)'}
                    </p>
                    <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {draft.body.trim() || 'Empty draft'}
                      {account ? ` · ${account.email}` : ''}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(draft.id)}
                    aria-label={`Discard draft ${draft.subject || 'untitled'}`}
                    className="p-1.5 rounded hover:bg-[var(--bg-surface)] opacity-70 hover:opacity-100"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )
        ) : threads.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium">
              {searchQuery.trim() ? 'No matching conversations' : `Nothing in ${folderTitle}`}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {searchQuery.trim()
                ? 'Try clearing filters or searching another sender or keyword.'
                : 'Messages moved or received in this view will appear here.'}
            </p>
            {(searchQuery.trim() || unreadOnly) && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  if (unreadOnly) onToggleUnreadOnly();
                }}
                className="mt-2 px-3 py-1.5 rounded-md text-xs font-medium border hover:bg-[var(--bg-hover)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          threads.map((thread) => {
            const isSelected = thread.id === selectedThreadId;
            const isChecked = selectedIds.includes(thread.id);
            const latest = thread.messages[thread.messages.length - 1];
            const sender = latest?.from ?? thread.participants[0];
            const hasAttachments = thread.messages.some(
              (m) => (m.attachments?.length ?? 0) > 0
            );
            const pluginMeta = collectThreadMeta(
              activePlugins,
              thread,
              pluginBaseCtx,
              pluginSettings
            );

            return (
              <div
                key={thread.id}
                data-thread-id={thread.id}
                className={`group relative flex items-start gap-2.5 px-3.5 ${
                  compact ? 'py-2' : 'py-3'
                } transition-colors hover:bg-[var(--bg-hover)]`}
                style={{
                  backgroundColor: isSelected
                    ? 'var(--bg-active)'
                    : undefined,
                }}
              >
                {/* Selection checkbox / Avatar column */}
                <div className="pt-0.5 flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    aria-label={`Select conversation ${thread.subject}`}
                    onClick={() => onToggleSelectId(thread.id)}
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                      isChecked
                        ? ''
                        : 'opacity-40 group-hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: isChecked ? 'var(--accent)' : 'transparent',
                      borderColor: isChecked ? 'var(--accent)' : 'var(--border-strong)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    {isChecked && <Check className="w-3 h-3" />}
                  </button>

                  {!uiTweaks.hideAvatars && !compact && (
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {getInitials(sender?.name || 'U')}
                    </div>
                  )}
                </div>

                {/* Main clickable row button */}
                <button
                  type="button"
                  onClick={() => onSelectThread(thread.id)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[13px] truncate ${
                        thread.isUnread ? 'font-bold' : 'font-medium'
                      }`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {sender?.name || sender?.email}
                      {thread.messages.length > 1 && (
                        <span
                          className="ml-1.5 text-[11px] font-mono tabular-nums font-normal"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          ({thread.messages.length})
                        </span>
                      )}
                    </span>
                    <span
                      className="text-[11px] font-mono tabular-nums shrink-0"
                      style={{
                        color: thread.isUnread
                          ? 'var(--accent-text)'
                          : 'var(--text-muted)',
                        fontWeight: thread.isUnread ? 600 : 400,
                      }}
                    >
                      {formatShortTime(thread.lastMessageAt)}
                    </span>
                  </div>

                  <p
                    className={`text-[13px] truncate mt-0.5 ${
                      thread.isUnread ? 'font-semibold' : 'font-normal'
                    }`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {thread.subject}
                  </p>

                  {!compact && (
                    <p
                      className="text-xs truncate mt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {latest?.body.replace(/\s+/g, ' ').trim()}
                    </p>
                  )}

                  {/* Clean Zero-Pill Metadata Line */}
                  {(thread.labels.length > 0 ||
                    hasAttachments ||
                    pluginMeta.length > 0 ||
                    thread.isUnread) && (
                    <div
                      className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 mt-1 text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {thread.isUnread && (
                        <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                          Unread
                        </span>
                      )}
                      {hasAttachments && (
                        <>
                          {thread.isUnread && <span aria-hidden="true">·</span>}
                          <span className="inline-flex items-center gap-0.5">
                            <Paperclip className="w-3 h-3" />
                            <span>Attachment</span>
                          </span>
                        </>
                      )}
                      {thread.labels.map((lbl, idx) => (
                        <React.Fragment key={lbl}>
                          {(thread.isUnread || hasAttachments || idx > 0) && (
                            <span aria-hidden="true">·</span>
                          )}
                          <span>{lbl}</span>
                        </React.Fragment>
                      ))}
                      {pluginMeta.map((meta) => (
                        <React.Fragment key={`${meta.pluginId}-${meta.text}`}>
                          <span aria-hidden="true">·</span>
                          <span
                            className="font-medium"
                            style={{
                              color:
                                meta.tone === 'warning'
                                  ? 'var(--warning)'
                                  : meta.tone === 'accent'
                                    ? 'var(--accent-text)'
                                    : 'var(--text-secondary)',
                            }}
                          >
                            {meta.text}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </button>

                {/* Floating Hover Quick Actions (never steals row width) */}
                <div
                  className="hidden group-hover:flex group-focus-within:flex items-center gap-0.5 absolute right-3 top-2.5 px-1 py-0.5 rounded-md border z-10"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onToggleStarOne(thread.id)}
                    aria-label={
                      thread.isStarred
                        ? `Unstar ${thread.subject}`
                        : `Star ${thread.subject}`
                    }
                    className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{
                      color: thread.isStarred ? 'var(--warning)' : 'var(--text-muted)',
                    }}
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={thread.isStarred ? 'currentColor' : 'none'}
                    />
                  </button>
                  {thread.folder !== 'archive' && (
                    <button
                      type="button"
                      onClick={() => onArchiveOne(thread.id)}
                      aria-label={`Archive ${thread.subject}`}
                      className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onTrashOne(thread.id)}
                    aria-label={`Delete ${thread.subject}`}
                    className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
