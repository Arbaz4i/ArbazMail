import {
  AccountProvider,
  Attachment,
  FolderId,
  MailAccount,
  MailMessage,
  MailParticipant,
  MailThread,
} from '../types/mail';

export interface ParsedSearchQuery {
  terms: string[];
  from?: string;
  to?: string;
  label?: string;
  isUnread?: boolean;
  isStarred?: boolean;
  hasAttachment?: boolean;
}

export interface ThreadFilterOptions {
  folder: FolderId;
  accountId: string | 'all';
  labelFilter?: string | null;
  unreadOnly?: boolean;
  searchQuery?: string;
}

export interface FolderCounts {
  inbox: number;
  inboxUnread: number;
  starred: number;
  snoozed: number;
  scheduled: number;
  sent: number;
  drafts: number;
  archive: number;
  trash: number;
}

export interface AccountFormInput {
  name: string;
  email: string;
  provider: AccountProvider;
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  useTls: boolean;
  signature: string;
  color: string;
}

export function getProviderDefaults(provider: AccountProvider): {
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  useTls: boolean;
} {
  switch (provider) {
    case 'gmail':
      return {
        imapHost: 'imap.gmail.com',
        imapPort: 993,
        smtpHost: 'smtp.gmail.com',
        smtpPort: 465,
        useTls: true,
      };
    case 'icloud':
      return {
        imapHost: 'imap.mail.me.com',
        imapPort: 993,
        smtpHost: 'smtp.mail.me.com',
        smtpPort: 587,
        useTls: true,
      };
    case 'fastmail':
      return {
        imapHost: 'imap.fastmail.com',
        imapPort: 993,
        smtpHost: 'smtp.fastmail.com',
        smtpPort: 465,
        useTls: true,
      };
    case 'outlook':
      return {
        imapHost: 'outlook.office365.com',
        imapPort: 993,
        smtpHost: 'smtp.office365.com',
        smtpPort: 587,
        useTls: true,
      };
    case 'imap':
    default:
      return {
        imapHost: '',
        imapPort: 993,
        smtpHost: '',
        smtpPort: 587,
        useTls: true,
      };
  }
}

export function validateAccountInput(input: AccountFormInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) {
    errors.name = 'Display name is required.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!input.imapHost.trim()) {
    errors.imapHost = 'IMAP server host is required.';
  }
  if (!Number.isFinite(input.imapPort) || input.imapPort < 1 || input.imapPort > 65535) {
    errors.imapPort = 'IMAP port must be between 1 and 65535.';
  }
  if (!input.smtpHost.trim()) {
    errors.smtpHost = 'SMTP server host is required.';
  }
  if (!Number.isFinite(input.smtpPort) || input.smtpPort < 1 || input.smtpPort > 65535) {
    errors.smtpPort = 'SMTP port must be between 1 and 65535.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const parsed: ParsedSearchQuery = { terms: [] };
  const tokens = rawQuery.trim().split(/\s+/).filter(Boolean);

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower.startsWith('from:') && token.length > 5) {
      parsed.from = token.slice(5).toLowerCase();
    } else if (lower.startsWith('to:') && token.length > 3) {
      parsed.to = token.slice(3).toLowerCase();
    } else if (lower.startsWith('label:') && token.length > 6) {
      parsed.label = token.slice(6).toLowerCase();
    } else if (lower === 'is:unread') {
      parsed.isUnread = true;
    } else if (lower === 'is:starred') {
      parsed.isStarred = true;
    } else if (lower === 'has:attachment') {
      parsed.hasAttachment = true;
    } else {
      parsed.terms.push(lower);
    }
  }

  return parsed;
}

export function matchesSearchQuery(thread: MailThread, rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return true;
  }

  const query = parseSearchQuery(trimmed);

  if (query.isUnread && !thread.isUnread) {
    return false;
  }
  if (query.isStarred && !thread.isStarred) {
    return false;
  }
  if (query.hasAttachment) {
    const hasAtt = thread.messages.some((m) => (m.attachments?.length ?? 0) > 0);
    if (!hasAtt) return false;
  }
  if (query.label) {
    const hasLbl = thread.labels.some((l) => l.toLowerCase().includes(query.label!));
    if (!hasLbl) return false;
  }
  if (query.from) {
    const matchesFrom = thread.messages.some(
      (m) =>
        m.from.name.toLowerCase().includes(query.from!) ||
        m.from.email.toLowerCase().includes(query.from!)
    );
    if (!matchesFrom) return false;
  }
  if (query.to) {
    const matchesTo = thread.messages.some((m) =>
      m.to.some(
        (recipient) =>
          recipient.name.toLowerCase().includes(query.to!) ||
          recipient.email.toLowerCase().includes(query.to!)
      )
    );
    if (!matchesTo) return false;
  }

  if (query.terms.length > 0) {
    const haystack = [
      thread.subject,
      ...thread.labels,
      ...thread.participants.flatMap((p) => [p.name, p.email]),
      ...thread.messages.flatMap((m) => [
        m.body,
        m.from.name,
        m.from.email,
        ...(m.attachments?.map((a) => a.name) ?? []),
      ]),
    ]
      .join(' ')
      .toLowerCase();

    for (const term of query.terms) {
      if (!haystack.includes(term)) {
        return false;
      }
    }
  }

  return true;
}

export function filterThreads(
  threads: MailThread[],
  options: ThreadFilterOptions
): MailThread[] {
  const { folder, accountId, labelFilter, unreadOnly, searchQuery } = options;
  const hasSearch = Boolean(searchQuery && searchQuery.trim().length > 0);

  return threads
    .filter((thread) => {
      if (accountId !== 'all' && thread.accountId !== accountId) {
        return false;
      }

      if (labelFilter) {
        if (thread.folder === 'trash') return false;
        if (!thread.labels.includes(labelFilter)) return false;
      } else if (hasSearch) {
        // Global search across all non-trash messages unless viewing Trash
        if (folder === 'trash' && thread.folder !== 'trash') return false;
        if (folder !== 'trash' && thread.folder === 'trash') return false;
      } else if (folder === 'starred') {
        if (!thread.isStarred || thread.folder === 'trash') return false;
      } else if (thread.folder !== folder) {
        return false;
      }

      if (unreadOnly && !thread.isUnread) {
        return false;
      }

      if (hasSearch && !matchesSearchQuery(thread, searchQuery!)) {
        return false;
      }

      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );
}

export function computeFolderCounts(
  threads: MailThread[],
  accountId: string | 'all',
  draftsCount: number
): FolderCounts {
  const counts: FolderCounts = {
    inbox: 0,
    inboxUnread: 0,
    starred: 0,
    snoozed: 0,
    scheduled: 0,
    sent: 0,
    drafts: draftsCount,
    archive: 0,
    trash: 0,
  };

  for (const t of threads) {
    if (accountId !== 'all' && t.accountId !== accountId) {
      continue;
    }
    if (t.isStarred && t.folder !== 'trash') {
      counts.starred += 1;
    }
    if (t.folder === 'inbox') {
      counts.inbox += 1;
      if (t.isUnread) counts.inboxUnread += 1;
    } else if (t.folder === 'snoozed') {
      counts.snoozed += 1;
    } else if (t.folder === 'scheduled') {
      counts.scheduled += 1;
    } else if (t.folder === 'sent') {
      counts.sent += 1;
    } else if (t.folder === 'archive') {
      counts.archive += 1;
    } else if (t.folder === 'trash') {
      counts.trash += 1;
    }
  }

  return counts;
}

export function archiveThread(threads: MailThread[], threadId: string): MailThread[] {
  return threads.map((t) =>
    t.id === threadId
      ? { ...t, folder: 'archive', snoozedUntil: undefined, isUnread: false }
      : t
  );
}

export function trashThread(threads: MailThread[], threadId: string): MailThread[] {
  return threads.map((t) =>
    t.id === threadId ? { ...t, folder: 'trash', snoozedUntil: undefined } : t
  );
}

export function moveThreadToInbox(threads: MailThread[], threadId: string): MailThread[] {
  return threads.map((t) =>
    t.id === threadId ? { ...t, folder: 'inbox', snoozedUntil: undefined } : t
  );
}

export function permanentlyDeleteThread(
  threads: MailThread[],
  threadId: string
): MailThread[] {
  return threads.filter((t) => t.id !== threadId);
}

export function toggleStarThread(threads: MailThread[], threadId: string): MailThread[] {
  return threads.map((t) =>
    t.id === threadId ? { ...t, isStarred: !t.isStarred } : t
  );
}

export function setThreadUnread(
  threads: MailThread[],
  threadId: string,
  isUnread: boolean
): MailThread[] {
  return threads.map((t) =>
    t.id === threadId
      ? {
          ...t,
          isUnread,
          messages: t.messages.map((m, idx) =>
            idx === t.messages.length - 1 ? { ...m, isUnread } : { ...m, isUnread: false }
          ),
        }
      : t
  );
}

export function toggleLabelOnThread(
  threads: MailThread[],
  threadId: string,
  label: string
): MailThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const exists = t.labels.includes(label);
    return {
      ...t,
      labels: exists ? t.labels.filter((l) => l !== label) : [...t.labels, label],
    };
  });
}

export function snoozeThread(
  threads: MailThread[],
  threadId: string,
  wakeAtIso: string
): MailThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const prev =
      t.folder === 'snoozed' ? t.previousFolder ?? 'inbox' : t.folder;
    return {
      ...t,
      previousFolder: prev,
      folder: 'snoozed',
      snoozedUntil: wakeAtIso,
      isUnread: false,
    };
  });
}

export function wakeSnoozedThreads(
  threads: MailThread[],
  nowIso: string
): { threads: MailThread[]; wokenIds: string[] } {
  const nowMs = new Date(nowIso).getTime();
  const wokenIds: string[] = [];

  const updated = threads.map((t) => {
    if (t.folder === 'snoozed' && t.snoozedUntil) {
      const wakeMs = new Date(t.snoozedUntil).getTime();
      if (wakeMs <= nowMs) {
        wokenIds.push(t.id);
        return {
          ...t,
          folder: 'inbox' as const,
          snoozedUntil: undefined,
          isUnread: true,
          lastMessageAt: nowIso,
        };
      }
    }
    return t;
  });

  return { threads: updated, wokenIds };
}

export function parseRecipients(input: string): MailParticipant[] {
  return input
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((entry) => {
      const match = entry.match(/^(.+?)\s*<([^>]+)>$/);
      if (match) {
        return { name: match[1].trim(), email: match[2].trim() };
      }
      const localName = entry.split('@')[0] || entry;
      return { name: localName, email: entry };
    });
}

export function appendReplyToThread(
  threads: MailThread[],
  params: {
    threadId: string;
    account: MailAccount;
    to: string;
    cc?: string;
    body: string;
    attachments?: Attachment[];
    nowIso?: string;
  }
): MailThread[] {
  const now = params.nowIso ?? new Date().toISOString();
  const toList = parseRecipients(params.to);
  const ccList = params.cc ? parseRecipients(params.cc) : [];

  return threads.map((t) => {
    if (t.id !== params.threadId) return t;

    const newMsg: MailMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      threadId: t.id,
      accountId: params.account.id,
      from: { name: params.account.name, email: params.account.email },
      to: toList.length > 0 ? toList : t.participants,
      cc: ccList.length > 0 ? ccList : undefined,
      subject: t.subject.startsWith('Re:') ? t.subject : `Re: ${t.subject}`,
      body: params.body,
      timestamp: now,
      isUnread: false,
      attachments: params.attachments,
    };

    const existingEmails = new Set(t.participants.map((p) => p.email.toLowerCase()));
    const newParticipants = [...t.participants];
    for (const p of [newMsg.from, ...newMsg.to]) {
      if (!existingEmails.has(p.email.toLowerCase())) {
        existingEmails.add(p.email.toLowerCase());
        newParticipants.push(p);
      }
    }

    return {
      ...t,
      participants: newParticipants,
      messages: [...t.messages, newMsg],
      isUnread: false,
      lastMessageAt: now,
    };
  });
}

export function createOutboundThread(params: {
  id?: string;
  account: MailAccount;
  to: string;
  cc?: string;
  subject: string;
  body: string;
  attachments?: Attachment[];
  scheduledFor?: string;
  nowIso?: string;
}): MailThread {
  const now = params.nowIso ?? new Date().toISOString();
  const threadId =
    params.id ?? `thr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const toList = parseRecipients(params.to);
  const ccList = params.cc ? parseRecipients(params.cc) : [];
  const fromParticipant: MailParticipant = {
    name: params.account.name,
    email: params.account.email,
  };

  const msg: MailMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    threadId,
    accountId: params.account.id,
    from: fromParticipant,
    to: toList,
    cc: ccList.length > 0 ? ccList : undefined,
    subject: params.subject.trim() || '(No subject)',
    body: params.body,
    timestamp: now,
    isUnread: false,
    attachments: params.attachments,
  };

  return {
    id: threadId,
    accountId: params.account.id,
    subject: msg.subject,
    participants: [fromParticipant, ...toList],
    messages: [msg],
    folder: params.scheduledFor ? 'scheduled' : 'sent',
    labels: [],
    isStarred: false,
    isUnread: false,
    scheduledFor: params.scheduledFor,
    lastMessageAt: now,
  };
}

export function dispatchScheduledThreads(
  threads: MailThread[],
  nowIso: string
): { threads: MailThread[]; dispatchedIds: string[] } {
  const nowMs = new Date(nowIso).getTime();
  const dispatchedIds: string[] = [];

  const updated = threads.map((t) => {
    if (t.folder === 'scheduled' && t.scheduledFor) {
      const sendMs = new Date(t.scheduledFor).getTime();
      if (sendMs <= nowMs) {
        dispatchedIds.push(t.id);
        return {
          ...t,
          folder: 'sent' as const,
          scheduledFor: undefined,
          lastMessageAt: nowIso,
          messages: t.messages.map((m, idx) =>
            idx === t.messages.length - 1 ? { ...m, timestamp: nowIso } : m
          ),
        };
      }
    }
    return t;
  });

  return { threads: updated, dispatchedIds };
}

export function formatShortTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays >= 0 && diffDays < 7 && date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString([], { weekday: 'short' });
  }

  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatFullDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getSnoozePresets(now: Date = new Date()): Array<{
  id: string;
  label: string;
  sublabel: string;
  iso: string;
}> {
  const laterToday = new Date(now);
  laterToday.setHours(18, 0, 0, 0);
  if (laterToday.getTime() <= now.getTime()) {
    laterToday.setTime(now.getTime() + 3 * 60 * 60 * 1000);
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);

  const nextWeek = new Date(now);
  const day = nextWeek.getDay();
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  nextWeek.setDate(nextWeek.getDate() + daysUntilMonday);
  nextWeek.setHours(9, 0, 0, 0);

  const inTenSeconds = new Date(now.getTime() + 10 * 1000);

  return [
    {
      id: 'later-today',
      label: 'Later today',
      sublabel: laterToday.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      iso: laterToday.toISOString(),
    },
    {
      id: 'tomorrow',
      label: 'Tomorrow morning',
      sublabel: tomorrow.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ', 9:00 AM',
      iso: tomorrow.toISOString(),
    },
    {
      id: 'next-week',
      label: 'Next Monday',
      sublabel: nextWeek.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ', 9:00 AM',
      iso: nextWeek.toISOString(),
    },
    {
      id: 'quick-demo',
      label: 'In 10 seconds',
      sublabel: 'Quick scheduler test',
      iso: inTenSeconds.toISOString(),
    },
  ];
}
