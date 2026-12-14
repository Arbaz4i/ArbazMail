import React, { useState } from 'react';
import { CalendarClock, Info } from 'lucide-react';
import { BackendStatus } from '../types/mail';
import { getSnoozePresets } from '../utils/mailEngine';

interface SnoozePopoverProps {
  mode: 'snooze' | 'send-later';
  backendStatus: BackendStatus;
  onSchedule: (isoDate: string) => void;
  onClose: () => void;
}

export const SnoozePopover: React.FC<SnoozePopoverProps> = ({
  mode,
  backendStatus,
  onSchedule,
  onClose,
}) => {
  const presets = getSnoozePresets();
  const defaultCustom = new Date(Date.now() + 2 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
  const [customDateTime, setCustomDateTime] = useState(defaultCustom);
  const [error, setError] = useState('');

  const backendReady = backendStatus === 'connected';
  const title = mode === 'snooze' ? 'Snooze conversation until' : 'Schedule send for';

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = new Date(customDateTime);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      setError('Choose a future date and time.');
      return;
    }
    setError('');
    onSchedule(parsed.toISOString());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      className="w-72 rounded-lg border p-3 z-40"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-strong)',
        boxShadow: 'var(--shadow-modal)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="flex items-center justify-between pb-2 mb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <span className="text-xs font-semibold flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5" style={{ color: 'var(--accent-text)' }} />
          <span>{title}</span>
        </span>
      </div>

      {!backendReady ? (
        <div
          className="rounded-md p-2.5 text-xs space-y-1.5"
          style={{
            backgroundColor: 'var(--warning-soft)',
            color: 'var(--warning)',
          }}
        >
          <div className="font-semibold flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Backend scheduler required</span>
          </div>
          <p className="leading-relaxed opacity-90">
            {mode === 'snooze' ? 'Snooze' : 'Send Later'} requires the optional backend
            scheduler to be connected (currently in{' '}
            {backendStatus === 'local-only' ? 'Local-Only mode' : 'offline state'}).
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-1">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSchedule(preset.iso);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left text-xs transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <span className="font-medium">{preset.label}</span>
                <span className="font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {preset.sublabel}
                </span>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleCustomSubmit}
            className="mt-2.5 pt-2.5 border-t space-y-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <label
              htmlFor={`custom-schedule-${mode}`}
              className="block text-[11px] font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Custom date & time
            </label>
            <input
              id={`custom-schedule-${mode}`}
              type="datetime-local"
              value={customDateTime}
              onChange={(e) => setCustomDateTime(e.target.value)}
              className="w-full text-xs px-2 py-1.5 rounded border outline-none font-mono"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            {error && (
              <p className="text-[11px]" style={{ color: 'var(--danger)' }}>
                {error}
              </p>
            )}
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1 rounded text-xs font-medium hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                Schedule
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};
