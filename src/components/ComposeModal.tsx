import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  CalendarClock,
  Code,
  Italic,
  List,
  Paperclip,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  Attachment,
  BackendStatus,
  DraftMessage,
  MailAccount,
} from '../types/mail';
import { PluginComposerSnippet } from '../plugins/sdk';
import { formatBytes } from '../utils/mailEngine';
import { SnoozePopover } from './SnoozePopover';

interface ComposeModalProps {
  draft: DraftMessage;
  accounts: MailAccount[];
  snippets: PluginComposerSnippet[];
  sendLaterEnabled: boolean;
  backendStatus: BackendStatus;
  onChangeDraft: (updated: DraftMessage) => void;
  onSend: (draft: DraftMessage) => void;
  onSendLater: (draft: DraftMessage, sendAtIso: string) => void;
  onDiscardDraft: (draftId: string) => void;
  onClose: () => void;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  draft,
  accounts,
  snippets,
  sendLaterEnabled,
  backendStatus,
  onChangeDraft,
  onSend,
  onSendLater,
  onDiscardDraft,
  onClose,
}) => {
  const [showCcBcc, setShowCcBcc] = useState(Boolean(draft.cc || draft.bcc));
  const [showSendLater, setShowSendLater] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const updateField = <K extends keyof DraftMessage>(
    key: K,
    value: DraftMessage[K]
  ) => {
    setError('');
    onChangeDraft({
      ...draft,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const applyWrapFormat = (prefix: string, suffix: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draft.body.slice(start, end) || 'text';
    const next =
      draft.body.slice(0, start) + prefix + selected + suffix + draft.body.slice(end);
    updateField('body', next);
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: Attachment[] = Array.from(files).map((file) => ({
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
    }));
    updateField('attachments', [...draft.attachments, ...added]);
    e.target.value = '';
  };

  const validateBeforeSend = (): boolean => {
    if (!draft.to.trim()) {
      setError('Enter at least one recipient email address.');
      return false;
    }
    if (!draft.body.trim() && !draft.subject.trim()) {
      setError('Add a subject or message body before sending.');
      return false;
    }
    return true;
  };

  const handleSendClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBeforeSend()) return;
    onSend(draft);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Compose message"
    >
      <form
        onSubmit={handleSendClick}
        className="w-full max-w-2xl rounded-xl border flex flex-col max-h-[90vh]"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-semibold truncate">
              {draft.mode === 'new'
                ? 'New message'
                : draft.mode === 'forward'
                  ? 'Forward message'
                  : 'Reply'}
            </h2>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              · Draft saved
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDiscardDraft(draft.id)}
              aria-label="Discard draft"
              title="Discard draft"
              className="p-1.5 rounded hover:bg-[var(--danger-soft)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close composer"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recipients & Subject */}
        <div className="divide-y divide-[var(--border-subtle)] text-sm">
          <div className="flex items-center gap-3 px-4 py-2">
            <label
              htmlFor="compose-from"
              className="w-14 text-xs font-medium shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              From
            </label>
            <select
              id="compose-from"
              value={draft.accountId}
              onChange={(e) => updateField('accountId', e.target.value)}
              className="flex-1 bg-transparent text-xs font-medium outline-none py-1"
              style={{ color: 'var(--text-primary)' }}
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id} style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  {acc.name} &lt;{acc.email}&gt;
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 px-4 py-2">
            <label
              htmlFor="compose-to"
              className="w-14 text-xs font-medium shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              To
            </label>
            <input
              id="compose-to"
              type="text"
              value={draft.to}
              onChange={(e) => updateField('to', e.target.value)}
              placeholder="recipient@example.com"
              className="flex-1 bg-transparent text-xs outline-none py-1"
            />
            {!showCcBcc && (
              <button
                type="button"
                onClick={() => setShowCcBcc(true)}
                className="text-xs font-medium hover:underline shrink-0 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                Cc / Bcc
              </button>
            )}
          </div>

          {showCcBcc && (
            <>
              <div className="flex items-center gap-3 px-4 py-2">
                <label
                  htmlFor="compose-cc"
                  className="w-14 text-xs font-medium shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Cc
                </label>
                <input
                  id="compose-cc"
                  type="text"
                  value={draft.cc}
                  onChange={(e) => updateField('cc', e.target.value)}
                  placeholder="Comma-separated emails"
                  className="flex-1 bg-transparent text-xs outline-none py-1"
                />
              </div>
              <div className="flex items-center gap-3 px-4 py-2">
                <label
                  htmlFor="compose-bcc"
                  className="w-14 text-xs font-medium shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Bcc
                </label>
                <input
                  id="compose-bcc"
                  type="text"
                  value={draft.bcc}
                  onChange={(e) => updateField('bcc', e.target.value)}
                  placeholder="Comma-separated emails"
                  className="flex-1 bg-transparent text-xs outline-none py-1"
                />
              </div>
            </>
          )}

          <div className="flex items-center gap-3 px-4 py-2">
            <label
              htmlFor="compose-subject"
              className="w-14 text-xs font-medium shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              Subject
            </label>
            <input
              id="compose-subject"
              type="text"
              value={draft.subject}
              onChange={(e) => updateField('subject', e.target.value)}
              placeholder="Subject line"
              className="flex-1 bg-transparent text-xs font-medium outline-none py-1"
            />
          </div>
        </div>

        {/* Formatting & Plugin Snippet Toolbar */}
        <div
          className="flex items-center justify-between gap-2 px-4 py-2 border-y flex-wrap"
          style={{
            backgroundColor: 'var(--bg-sidebar)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyWrapFormat('**', '**')}
              aria-label="Bold text"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyWrapFormat('_', '_')}
              aria-label="Italic text"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyWrapFormat('\n- ', '')}
              aria-label="Insert bullet item"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyWrapFormat('`', '`')}
              aria-label="Inline code"
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Code className="w-3.5 h-3.5" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleAttachFiles}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach files"
              className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span>Attach</span>
            </button>
          </div>

          {snippets.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Snippets:
              </span>
              {snippets.map((snip) => (
                <button
                  key={`${snip.pluginId}-${snip.id}`}
                  type="button"
                  onClick={() =>
                    updateField(
                      'body',
                      draft.body ? `${draft.body}\n\n${snip.text}` : snip.text
                    )
                  }
                  className="px-2 py-0.5 rounded border text-[11px] font-medium hover:bg-[var(--bg-hover)] cursor-pointer"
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
        </div>

        {/* Body */}
        <div className="flex-1 p-4 overflow-y-auto min-h-[200px]">
          <label htmlFor="compose-body" className="sr-only">
            Message body
          </label>
          <textarea
            id="compose-body"
            ref={bodyRef}
            rows={10}
            value={draft.body}
            onChange={(e) => updateField('body', e.target.value)}
            placeholder="Write your message..."
            className="w-full h-full min-h-[190px] bg-transparent text-sm leading-relaxed outline-none resize-none"
          />

          {draft.attachments.length > 0 && (
            <div className="mt-3 pt-3 border-t flex flex-wrap gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
              {draft.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded border text-xs"
                  style={{
                    backgroundColor: 'var(--bg-sidebar)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span className="font-medium">{att.name}</span>
                  <span className="font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatBytes(att.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() =>
                      updateField(
                        'attachments',
                        draft.attachments.filter((a) => a.id !== att.id)
                      )
                    }
                    className="p-0.5 rounded hover:bg-[var(--bg-hover)]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between gap-3 px-4 py-3 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="text-xs" style={{ color: 'var(--danger)' }}>
            {error}
          </div>

          <div className="flex items-center gap-2">
            {sendLaterEnabled && draft.mode === 'new' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (validateBeforeSend()) {
                      setShowSendLater((v) => !v);
                    }
                  }}
                  aria-expanded={showSendLater}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium hover:bg-[var(--bg-hover)] whitespace-nowrap cursor-pointer"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Send later</span>
                </button>
                {showSendLater && (
                  <div className="absolute right-0 bottom-full mb-2 z-50">
                    <SnoozePopover
                      mode="send-later"
                      backendStatus={backendStatus}
                      onSchedule={(iso) => onSendLater(draft, iso)}
                      onClose={() => setShowSendLater(false)}
                    />
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
