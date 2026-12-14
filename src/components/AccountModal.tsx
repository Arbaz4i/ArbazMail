import React, { useState } from 'react';
import { CheckCircle2, MailPlus, RefreshCw, Trash2, X } from 'lucide-react';
import { AccountProvider, BackendStatus, MailAccount } from '../types/mail';
import { getProviderDefaults, validateAccountInput } from '../utils/mailEngine';
import { verifyAccountOnBackend } from '../services/backendClient';

interface AccountModalProps {
  accounts: MailAccount[];
  backendStatus: BackendStatus;
  localOnlyMode: boolean;
  onToggleLocalOnlyMode: (localOnly: boolean) => void;
  onAddAccount: (account: MailAccount) => void;
  onToggleAccountSync: (accountId: string) => void;
  onRemoveAccount: (accountId: string) => void;
  onClose: () => void;
}

const ACCOUNT_COLORS = ['#2563eb', '#0d9488', '#7c3aed', '#d97706', '#dc2626'];

export const AccountModal: React.FC<AccountModalProps> = ({
  accounts,
  backendStatus,
  localOnlyMode,
  onToggleLocalOnlyMode,
  onAddAccount,
  onToggleAccountSync,
  onRemoveAccount,
  onClose,
}) => {
  const [provider, setProvider] = useState<AccountProvider>('fastmail');
  const defaults = getProviderDefaults('fastmail');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [imapHost, setImapHost] = useState(defaults.imapHost);
  const [imapPort, setImapPort] = useState(String(defaults.imapPort));
  const [smtpHost, setSmtpHost] = useState(defaults.smtpHost);
  const [smtpPort, setSmtpPort] = useState(String(defaults.smtpPort));
  const [useTls, setUseTls] = useState(true);
  const [signature, setSignature] = useState('Sent from Arbaz4i Mail');
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleProviderChange = (nextProvider: AccountProvider) => {
    setProvider(nextProvider);
    const preset = getProviderDefaults(nextProvider);
    setImapHost(preset.imapHost);
    setImapPort(String(preset.imapPort));
    setSmtpHost(preset.smtpHost);
    setSmtpPort(String(preset.smtpPort));
    setUseTls(preset.useTls);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedImapPort = Number(imapPort);
    const parsedSmtpPort = Number(smtpPort);

    const validation = validateAccountInput({
      name,
      email,
      provider,
      imapHost,
      imapPort: parsedImapPort,
      smtpHost,
      smtpPort: parsedSmtpPort,
      useTls,
      signature,
      color,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    setStatusMessage('');

    const verify = localOnlyMode
      ? { ok: true, message: 'Connected locally (Local-Only mode active).' }
      : await verifyAccountOnBackend({
          email: email.trim(),
          imapHost: imapHost.trim(),
          imapPort: parsedImapPort,
          smtpHost: smtpHost.trim(),
          smtpPort: parsedSmtpPort,
        });

    setSubmitting(false);

    if (!verify.ok) {
      setErrors({ form: verify.message });
      return;
    }

    const newAccount: MailAccount = {
      id: `acc_${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      provider,
      color,
      imapHost: imapHost.trim(),
      imapPort: parsedImapPort,
      smtpHost: smtpHost.trim(),
      smtpPort: parsedSmtpPort,
      useTls,
      signature: signature.trim(),
      syncEnabled: true,
      connectedAt: new Date().toISOString(),
    };

    onAddAccount(newAccount);
    setStatusMessage(verify.message);
    setName('');
    setEmail('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Mail accounts and backend sync"
    >
      <div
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
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-base font-semibold">Accounts & Optional Sync</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Connect IMAP/SMTP mail accounts and configure optional backend scheduling.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close accounts modal"
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Optional Backend Scheduler Mode */}
          <div
            className="p-3.5 rounded-lg border flex items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="space-y-0.5">
              <div className="text-xs font-semibold">
                Optional Backend Scheduler ({backendStatus === 'connected' ? 'Connected' : backendStatus === 'local-only' ? 'Local-Only' : 'Offline'})
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Core mail works offline. Backend enables Snooze wakeups and Send Later queues.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium whitespace-nowrap cursor-pointer">
              <input
                type="checkbox"
                checked={localOnlyMode}
                onChange={(e) => onToggleLocalOnlyMode(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>Local-only mode</span>
            </label>
          </div>

          {/* Connected Accounts */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Connected accounts ({accounts.length})
            </h3>
            <div
              className="divide-y divide-[var(--border-subtle)] rounded-lg border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {acc.name}{' '}
                      <span className="font-mono font-normal" style={{ color: 'var(--text-muted)' }}>
                        &lt;{acc.email}&gt;
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {acc.provider.toUpperCase()} · {acc.imapHost}:{acc.imapPort}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleAccountSync(acc.id)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: acc.syncEnabled ? 'var(--success)' : 'var(--text-muted)',
                      }}
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{acc.syncEnabled ? 'Syncing' : 'Paused'}</span>
                    </button>
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveAccount(acc.id)}
                        aria-label={`Disconnect ${acc.email}`}
                        className="p-1.5 rounded hover:bg-[var(--danger-soft)] cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Connect New Account Form */}
          <form onSubmit={handleConnect} className="space-y-3.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <MailPlus className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
              <span>Connect new mail account</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="acc-provider" className="block text-xs font-medium">
                  Provider
                </label>
                <select
                  id="acc-provider"
                  value={provider}
                  onChange={(e) => handleProviderChange(e.target.value as AccountProvider)}
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="fastmail">Fastmail</option>
                  <option value="gmail">Gmail</option>
                  <option value="icloud">iCloud Mail</option>
                  <option value="outlook">Outlook / 365</option>
                  <option value="imap">Custom IMAP / SMTP</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="acc-name" className="block text-xs font-medium">
                  Display name
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.name ? 'var(--danger)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                {errors.name && (
                  <p className="text-[11px]" style={{ color: 'var(--danger)' }}>
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="acc-email" className="block text-xs font-medium">
                  Email address
                </label>
                <input
                  id="acc-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@studio.dev"
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.email ? 'var(--danger)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                {errors.email && (
                  <p className="text-[11px]" style={{ color: 'var(--danger)' }}>
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1 sm:col-span-1">
                <label htmlFor="acc-imap-host" className="block text-xs font-medium">
                  IMAP host
                </label>
                <input
                  id="acc-imap-host"
                  type="text"
                  value={imapHost}
                  onChange={(e) => setImapHost(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none font-mono"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.imapHost ? 'var(--danger)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="acc-imap-port" className="block text-xs font-medium">
                  IMAP port
                </label>
                <input
                  id="acc-imap-port"
                  type="number"
                  value={imapPort}
                  onChange={(e) => setImapPort(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none font-mono tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.imapPort ? 'var(--danger)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div className="space-y-1 sm:col-span-1">
                <label htmlFor="acc-smtp-host" className="block text-xs font-medium">
                  SMTP host
                </label>
                <input
                  id="acc-smtp-host"
                  type="text"
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none font-mono"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.smtpHost ? 'var(--danger)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="acc-smtp-port" className="block text-xs font-medium">
                  SMTP port
                </label>
                <input
                  id="acc-smtp-port"
                  type="number"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-md border outline-none font-mono tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.smtpPort ? 'var(--danger)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={useTls}
                  onChange={(e) => setUseTls(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                <span>Enforce SSL/TLS encryption</span>
              </label>

              <div className="flex items-center gap-1.5">
                <span className="text-xs mr-1" style={{ color: 'var(--text-muted)' }}>
                  Color:
                </span>
                {ACCOUNT_COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Select color ${swatch}`}
                    onClick={() => setColor(swatch)}
                    className="w-5 h-5 rounded-full border-2 cursor-pointer"
                    style={{
                      backgroundColor: swatch,
                      borderColor: color === swatch ? 'var(--text-primary)' : 'transparent',
                    }}
                  />
                ))}
              </div>
            </div>

            {errors.form && (
              <p className="text-xs" style={{ color: 'var(--danger)' }}>
                {errors.form}
              </p>
            )}

            {statusMessage && (
              <div
                className="flex items-center gap-2 p-2.5 rounded-md text-xs"
                style={{
                  backgroundColor: 'var(--success-soft)',
                  color: 'var(--success)',
                }}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                {submitting ? 'Connecting...' : 'Connect account'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
