import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

export interface CommandEntry {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  commands: CommandEntry[];
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  commands,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = commands.filter((cmd) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      cmd.label.toLowerCase().includes(q) || cmd.group.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg rounded-xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="flex items-center gap-2.5 px-3.5 py-2.5 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            autoFocus
            aria-label="Search commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, folder, or theme..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No matching commands.
            </p>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.onRun();
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2 text-left text-xs hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="text-[11px] font-medium w-20 shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {cmd.group}
                  </span>
                  <span className="font-medium truncate">{cmd.label}</span>
                </div>
                {cmd.shortcut && (
                  <span
                    className="text-[11px] font-mono shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {cmd.shortcut}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
