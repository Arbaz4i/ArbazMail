import React, { useState } from 'react';
import {
  Archive,
  Clock,
  Command,
  FileEdit,
  Inbox,
  Mail,
  Palette,
  PenSquare,
  Plus,
  Puzzle,
  Send,
  Settings,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { BackendStatus, FolderId, MailAccount } from '../types/mail';
import { FolderCounts } from '../utils/mailEngine';

interface SidebarProps {
  accounts: MailAccount[];
  selectedAccountId: string | 'all';
  onSelectAccount: (accountId: string | 'all') => void;
  activeFolder: FolderId;
  onSelectFolder: (folder: FolderId) => void;
  labels: string[];
  activeLabel: string | null;
  onSelectLabel: (label: string | null) => void;
  onAddLabel: (label: string) => void;
  counts: FolderCounts;
  snoozeEnabled: boolean;
  backendStatus: BackendStatus;
  onCompose: () => void;
  onOpenPlugins: () => void;
  onOpenThemes: () => void;
  onOpenAccounts: () => void;
  onOpenCommandPalette: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  accounts,
  selectedAccountId,
  onSelectAccount,
  activeFolder,
  onSelectFolder,
  labels,
  activeLabel,
  onSelectLabel,
  onAddLabel,
  counts,
  snoozeEnabled,
  backendStatus,
  onCompose,
  onOpenPlugins,
  onOpenThemes,
  onOpenAccounts,
  onOpenCommandPalette,
  mobileOpen,
  onCloseMobile,
}) => {
  const [addingLabel, setAddingLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');

  const handleCreateLabel = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newLabelName.trim();
    if (cleaned) {
      onAddLabel(cleaned);
      setNewLabelName('');
      setAddingLabel(false);
    }
  };

  const folderItems: Array<{
    id: FolderId;
    label: string;
    icon: React.ReactNode;
    count?: number;
    accentCount?: boolean;
    hidden?: boolean;
  }> = [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: <Inbox className="w-4 h-4 shrink-0" />,
      count: counts.inboxUnread,
      accentCount: counts.inboxUnread > 0,
    },
    {
      id: 'starred',
      label: 'Starred',
      icon: <Star className="w-4 h-4 shrink-0" />,
      count: counts.starred,
    },
    {
      id: 'snoozed',
      label: 'Snoozed',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      count: counts.snoozed,
      hidden: !snoozeEnabled,
    },
    {
      id: 'scheduled',
      label: 'Scheduled',
      icon: <Send className="w-4 h-4 shrink-0" />,
      count: counts.scheduled,
      hidden: !snoozeEnabled,
    },
    {
      id: 'sent',
      label: 'Sent',
      icon: <Send className="w-4 h-4 shrink-0" />,
      count: counts.sent,
    },
    {
      id: 'drafts',
      label: 'Drafts',
      icon: <FileEdit className="w-4 h-4 shrink-0" />,
      count: counts.drafts,
    },
    {
      id: 'archive',
      label: 'Archive',
      icon: <Archive className="w-4 h-4 shrink-0" />,
      count: counts.archive,
    },
    {
      id: 'trash',
      label: 'Trash',
      icon: <Trash2 className="w-4 h-4 shrink-0" />,
      count: counts.trash,
    },
  ];

  const sidebarContent = (
    <div
      className="flex flex-col h-full w-[252px] shrink-0 select-none border-r"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Brand & Command Palette */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Mail className="w-4 h-4" />
          </div>
          <span className="font-semibold text-[15px] tracking-tight whitespace-nowrap">
            Arbaz4i Mail
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            title="Command palette (Ctrl+K)"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-mono transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            <Command className="w-3 h-3" />
            <span>K</span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Primary Compose Action */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            onCompose();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-fg)',
          }}
        >
          <PenSquare className="w-4 h-4 shrink-0" />
          <span>Compose</span>
        </button>
      </div>

      {/* Account Switcher */}
      <div className="px-3 pb-3">
        <label htmlFor="account-filter-select" className="sr-only">
          Filter by mail account
        </label>
        <div className="flex items-center gap-1.5">
          <select
            id="account-filter-select"
            value={selectedAccountId}
            onChange={(e) => onSelectAccount(e.target.value)}
            className="flex-1 min-w-0 text-xs font-medium rounded-md px-2.5 py-2 border outline-none transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">All accounts ({accounts.length})</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.email}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              onOpenAccounts();
              onCloseMobile();
            }}
            aria-label="Manage mail accounts"
            title="Connect or manage mail accounts"
            className="p-2 rounded-md border transition-colors hover:bg-[var(--bg-hover)] shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Folders & Labels */}
      <nav aria-label="Mailbox folders" className="flex-1 overflow-y-auto px-2 space-y-5">
        <div className="space-y-0.5">
          {folderItems
            .filter((item) => !item.hidden)
            .map((item) => {
              const isSelected = activeLabel === null && activeFolder === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectLabel(null);
                    onSelectFolder(item.id);
                    onCloseMobile();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
                    color: isSelected ? 'var(--accent-text)' : 'var(--text-secondary)',
                    fontWeight: isSelected ? 600 : 500,
                  }}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className="text-xs font-mono tabular-nums pl-2"
                      style={{
                        color: item.accentCount
                          ? 'var(--accent-text)'
                          : 'var(--text-muted)',
                        fontWeight: item.accentCount ? 600 : 400,
                      }}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {/* Labels Section */}
        <div>
          <div className="flex items-center justify-between px-2.5 pb-1.5">
            <span
              className="text-[11px] font-semibold tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              Labels
            </span>
            <button
              type="button"
              onClick={() => setAddingLabel((v) => !v)}
              aria-label="Create new label"
              className="p-1 rounded hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-muted)' }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {addingLabel && (
            <form onSubmit={handleCreateLabel} className="px-2 pb-2 flex gap-1">
              <input
                type="text"
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                placeholder="Label name..."
                autoFocus
                className="flex-1 min-w-0 text-xs px-2 py-1.5 rounded border outline-none"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                className="px-2 py-1.5 rounded text-xs font-medium whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                Add
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            {labels.map((label) => {
              const isSelected = activeLabel === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    onSelectLabel(isSelected ? null : label);
                    onCloseMobile();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
                    color: isSelected ? 'var(--accent-text)' : 'var(--text-secondary)',
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  <Tag className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Bottom Workspace Tools */}
      <div
        className="p-2 border-t space-y-0.5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => {
            onOpenPlugins();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Puzzle className="w-4 h-4 shrink-0" />
            <span>Plugins & Tweaks</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenThemes();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Palette className="w-4 h-4 shrink-0" />
            <span>Themes</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenAccounts();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] font-medium hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 shrink-0" />
            <span>Accounts & Sync</span>
          </span>
          <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
            {backendStatus === 'connected' ? 'Sync' : 'Local'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-full shrink-0">{sidebarContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
