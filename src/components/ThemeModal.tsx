import React from 'react';
import { Check, X } from 'lucide-react';
import { BUILTIN_THEMES, ThemeId } from '../types/mail';

interface ThemeModalProps {
  activeTheme: ThemeId;
  onSelectTheme: (themeId: ThemeId) => void;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  activeTheme,
  onSelectTheme,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Choose appearance theme"
    >
      <div
        className="w-full max-w-xl rounded-xl border flex flex-col"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-base font-semibold">Built-in Themes</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Switch between light and dark desktop palettes instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close theme picker"
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {BUILTIN_THEMES.map((theme) => {
            const selected = activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className="text-left rounded-lg border p-3 transition-colors cursor-pointer space-y-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                  boxShadow: selected ? '0 0 0 1px var(--accent)' : 'none',
                }}
              >
                {/* Mini 3-pane visual swatch */}
                <div
                  className="h-20 rounded-md border overflow-hidden flex"
                  style={{
                    backgroundColor: theme.preview.canvas,
                    borderColor: theme.isDark ? '#272c38' : '#e2e8f0',
                  }}
                >
                  <div
                    className="w-1/4 h-full p-2 space-y-1.5 border-r"
                    style={{
                      backgroundColor: theme.preview.sidebar,
                      borderColor: theme.isDark ? '#272c38' : '#e2e8f0',
                    }}
                  >
                    <div
                      className="h-2 w-full rounded-sm"
                      style={{ backgroundColor: theme.preview.accent }}
                    />
                    <div
                      className="h-1.5 w-3/4 rounded-sm opacity-30"
                      style={{ backgroundColor: theme.preview.text }}
                    />
                    <div
                      className="h-1.5 w-2/3 rounded-sm opacity-20"
                      style={{ backgroundColor: theme.preview.text }}
                    />
                  </div>
                  <div className="flex-1 p-2.5 space-y-1.5">
                    <div
                      className="h-2 w-1/2 rounded-sm opacity-75"
                      style={{ backgroundColor: theme.preview.text }}
                    />
                    <div
                      className="h-1.5 w-full rounded-sm opacity-25"
                      style={{ backgroundColor: theme.preview.text }}
                    />
                    <div
                      className="h-1.5 w-5/6 rounded-sm opacity-20"
                      style={{ backgroundColor: theme.preview.text }}
                    />
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{theme.name}</div>
                    <p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                      {theme.description}
                    </p>
                  </div>
                  {selected && (
                    <span
                      className="p-1 rounded-full shrink-0"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-fg)',
                      }}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
