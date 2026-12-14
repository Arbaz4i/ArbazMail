export type FolderId =
  | 'inbox'
  | 'starred'
  | 'snoozed'
  | 'scheduled'
  | 'sent'
  | 'drafts'
  | 'archive'
  | 'trash';

export type AccountProvider = 'gmail' | 'icloud' | 'fastmail' | 'outlook' | 'imap';

export type ThemeId =
  | 'studio-light'
  | 'graphite-dark'
  | 'nordic-mist'
  | 'midnight-slate';

export interface MailParticipant {
  name: string;
  email: string;
}

export interface Attachment {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewText?: string;
}

export interface MailMessage {
  id: string;
  threadId: string;
  accountId: string;
  from: MailParticipant;
  to: MailParticipant[];
  cc?: MailParticipant[];
  subject: string;
  body: string;
  timestamp: string; // ISO string
  isUnread: boolean;
  attachments?: Attachment[];
  headers?: {
    listUnsubscribe?: string;
    hasTrackingPixel?: boolean;
  };
}

export interface MailThread {
  id: string;
  accountId: string;
  subject: string;
  participants: MailParticipant[];
  messages: MailMessage[];
  folder: Exclude<FolderId, 'starred'>;
  previousFolder?: Exclude<FolderId, 'starred' | 'snoozed'>;
  labels: string[];
  isStarred: boolean;
  isUnread: boolean;
  snoozedUntil?: string; // ISO string
  scheduledFor?: string; // ISO string
  lastMessageAt: string; // ISO string
}

export interface MailAccount {
  id: string;
  name: string;
  email: string;
  provider: AccountProvider;
  color: string;
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  useTls: boolean;
  signature: string;
  syncEnabled: boolean;
  connectedAt: string;
}

export interface DraftMessage {
  id: string;
  accountId: string;
  replyToThreadId?: string;
  mode: 'new' | 'reply' | 'replyAll' | 'forward';
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  attachments: Attachment[];
  updatedAt: string;
}

export type BackendStatus = 'connected' | 'offline' | 'local-only';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  isDark: boolean;
  preview: {
    canvas: string;
    sidebar: string;
    surface: string;
    accent: string;
    text: string;
  };
}

export const BUILTIN_THEMES: ThemeDefinition[] = [
  {
    id: 'studio-light',
    name: 'Studio Light',
    description: 'Crisp white canvas with neutral slate contrast and cobalt focus.',
    isDark: false,
    preview: {
      canvas: '#ffffff',
      sidebar: '#f6f7f9',
      surface: '#ffffff',
      accent: '#2563eb',
      text: '#111827',
    },
  },
  {
    id: 'graphite-dark',
    name: 'Graphite Dark',
    description: 'Low-glare charcoal surface tuned for extended desktop reading.',
    isDark: true,
    preview: {
      canvas: '#12141a',
      sidebar: '#0d0f14',
      surface: '#181b23',
      accent: '#3b82f6',
      text: '#f3f4f6',
    },
  },
  {
    id: 'nordic-mist',
    name: 'Nordic Mist',
    description: 'Cool mineral daylight palette with crisp fjord blue accents.',
    isDark: false,
    preview: {
      canvas: '#f8fafc',
      sidebar: '#eef3f7',
      surface: '#ffffff',
      accent: '#0284c7',
      text: '#0f172a',
    },
  },
  {
    id: 'midnight-slate',
    name: 'Midnight Slate',
    description: 'Deep obsidian navy with cool ice typography and sky highlights.',
    isDark: true,
    preview: {
      canvas: '#0b101b',
      sidebar: '#070b13',
      surface: '#111827',
      accent: '#38bdf8',
      text: '#f1f5f9',
    },
  },
];
