import { DraftMessage, MailAccount, MailThread } from '../types/mail';

export const SEED_ACCOUNTS: MailAccount[] = [
  {
    id: 'acc_work',
    name: 'Jordan Mercer',
    email: 'jordan@kestrel.studio',
    provider: 'fastmail',
    color: '#2563eb',
    imapHost: 'imap.fastmail.com',
    imapPort: 993,
    smtpHost: 'smtp.fastmail.com',
    smtpPort: 465,
    useTls: true,
    signature: 'Jordan Mercer\nPrincipal Designer · Kestrel Studio',
    syncEnabled: true,
    connectedAt: '2026-10-12T09:00:00.000Z',
  },
  {
    id: 'acc_personal',
    name: 'Jordan M.',
    email: 'jordan.mercer@icloud.com',
    provider: 'icloud',
    color: '#0d9488',
    imapHost: 'imap.mail.me.com',
    imapPort: 993,
    smtpHost: 'smtp.mail.me.com',
    smtpPort: 587,
    useTls: true,
    signature: 'Sent from Arbaz4i Mail',
    syncEnabled: true,
    connectedAt: '2026-11-04T16:30:00.000Z',
  },
];

export const SEED_LABELS: string[] = [
  'Work',
  'Design',
  'Engineering',
  'Finance',
  'Receipts',
];

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

export function createSeedThreads(): MailThread[] {
  return [
    {
      id: 'thr_design_tokens',
      accountId: 'acc_work',
      subject: 'Desktop Typography & Contrast Review for v2.4',
      participants: [
        { name: 'Elena Vance', email: 'elena@northstar.design' },
        { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
        { name: 'Marcus Chen', email: 'marcus@kestrel.studio' },
      ],
      messages: [
        {
          id: 'msg_dt_1',
          threadId: 'thr_design_tokens',
          accountId: 'acc_work',
          from: { name: 'Elena Vance', email: 'elena@northstar.design' },
          to: [
            { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
            { name: 'Marcus Chen', email: 'marcus@kestrel.studio' },
          ],
          subject: 'Desktop Typography & Contrast Review for v2.4',
          body: `Hi Jordan and Marcus,\n\nI ran the accessibility pass across all four built-in themes this morning. Graphite Dark and Midnight Slate both pass WCAG AA across message headers, quoted replies, and tabular timestamps.\n\nOne small suggestion before we cut the release branch: let's bump the thread snippet line-height slightly in Compact mode so sender names never feel crowded on 13-inch laptops.\n\nAttached the updated token sheet and comparison notes.`,
          timestamp: minutesAgo(145),
          isUnread: false,
          attachments: [
            {
              id: 'att_tokens_json',
              name: 'theme-contrast-audit.json',
              sizeBytes: 18420,
              mimeType: 'application/json',
              previewText: '{\n  "studio-light": { "aaRatio": 7.8, "minFontPx": 12 },\n  "graphite-dark": { "aaRatio": 6.4, "minFontPx": 12 }\n}',
            },
          ],
        },
        {
          id: 'msg_dt_2',
          threadId: 'thr_design_tokens',
          accountId: 'acc_work',
          from: { name: 'Marcus Chen', email: 'marcus@kestrel.studio' },
          to: [
            { name: 'Elena Vance', email: 'elena@northstar.design' },
            { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
          ],
          subject: 'Re: Desktop Typography & Contrast Review for v2.4',
          body: `Agreed on the Compact mode spacing. I also wired the Plugin SDK hooks so UI tweaks can override row height and reading measure without touching core components.\n\nJordan, let us know if you want to sign off on the final Nordic Mist surface borders today.`,
          timestamp: minutesAgo(18),
          isUnread: true,
        },
      ],
      folder: 'inbox',
      labels: ['Design', 'Work'],
      isStarred: true,
      isUnread: true,
      lastMessageAt: minutesAgo(18),
    },
    {
      id: 'thr_plugin_rfc',
      accountId: 'acc_work',
      subject: 'Plugin SDK Feedback: Thread Action & Banner Hooks',
      participants: [
        { name: 'Samir Patel', email: 'samir@kestrel.studio' },
        { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
      ],
      messages: [
        {
          id: 'msg_pr_1',
          threadId: 'thr_plugin_rfc',
          accountId: 'acc_work',
          from: { name: 'Samir Patel', email: 'samir@kestrel.studio' },
          to: [{ name: 'Jordan Mercer', email: 'jordan@kestrel.studio' }],
          subject: 'Plugin SDK Feedback: Thread Action & Banner Hooks',
          body: `Hey Jordan,\n\nI tested the new extension API by writing a quick CRM lookup plugin and a custom keyboard command. Keeping the hooks pure (thread + context in, UI descriptor out) makes extensions super fast and predictable.\n\nCan we also add a Composer Snippet slot so teams can drop canned replies right from the compose toolbar?`,
          timestamp: minutesAgo(64),
          isUnread: true,
        },
      ],
      folder: 'inbox',
      labels: ['Engineering', 'Work'],
      isStarred: false,
      isUnread: true,
      lastMessageAt: minutesAgo(64),
    },
    {
      id: 'thr_newsletter_sys',
      accountId: 'acc_personal',
      subject: 'Dense Interfaces Weekly: Keyboard-First Mail Clients',
      participants: [
        { name: 'Dense Interfaces', email: 'digest@denseinterfaces.io' },
      ],
      messages: [
        {
          id: 'msg_nl_1',
          threadId: 'thr_newsletter_sys',
          accountId: 'acc_personal',
          from: { name: 'Dense Interfaces', email: 'digest@denseinterfaces.io' },
          to: [{ name: 'Jordan M.', email: 'jordan.mercer@icloud.com' }],
          subject: 'Dense Interfaces Weekly: Keyboard-First Mail Clients',
          body: `Issue #48 — Crafting Calm Desktop Web Apps\n\n1. Why 3-pane layouts still win for triage speed.\n2. Using CSS custom properties for instant zero-flicker theme switching.\n3. Local-first state with optional background worker sync for scheduled delivery.\n\nRead the full essay online or reply directly to share your favorite desktop shortcuts.`,
          timestamp: minutesAgo(230),
          isUnread: false,
          headers: {
            listUnsubscribe: 'mailto:unsubscribe@denseinterfaces.io?subject=unsubscribe',
            hasTrackingPixel: true,
          },
        },
      ],
      folder: 'inbox',
      labels: ['Design'],
      isStarred: false,
      isUnread: false,
      lastMessageAt: minutesAgo(230),
    },
    {
      id: 'thr_invoice_q4',
      accountId: 'acc_work',
      subject: 'Invoice #INV-2026-119 — Cloud Build Runners',
      participants: [
        { name: 'Billing Team', email: 'billing@buildgrid.dev' },
        { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
      ],
      messages: [
        {
          id: 'msg_inv_1',
          threadId: 'thr_invoice_q4',
          accountId: 'acc_work',
          from: { name: 'Billing Team', email: 'billing@buildgrid.dev' },
          to: [{ name: 'Jordan Mercer', email: 'jordan@kestrel.studio' }],
          subject: 'Invoice #INV-2026-119 — Cloud Build Runners',
          body: `Hello Jordan,\n\nYour monthly statement for Linux and macOS ARM build runners is ready.\n\nInvoice Number: INV-2026-119\nAmount Due: $148.00 USD\nStatus: Paid via Visa ending in 4242\n\nLet us know if you need updated billing contacts on the account.`,
          timestamp: minutesAgo(510),
          isUnread: false,
          attachments: [
            {
              id: 'att_inv_pdf',
              name: 'INV-2026-119.pdf',
              sizeBytes: 94210,
              mimeType: 'application/pdf',
              previewText: 'Invoice #INV-2026-119 — Total Paid: $148.00 USD — BuildGrid Cloud Inc.',
            },
          ],
        },
      ],
      folder: 'inbox',
      labels: ['Finance', 'Receipts'],
      isStarred: false,
      isUnread: false,
      lastMessageAt: minutesAgo(510),
    },
    {
      id: 'thr_flight_sea',
      accountId: 'acc_personal',
      subject: 'Trip Confirmation: San Francisco to Seattle (Dec 19)',
      participants: [
        { name: 'Pacific Airways', email: 'itinerary@pacificair.com' },
      ],
      messages: [
        {
          id: 'msg_flt_1',
          threadId: 'thr_flight_sea',
          accountId: 'acc_personal',
          from: { name: 'Pacific Airways', email: 'itinerary@pacificair.com' },
          to: [{ name: 'Jordan M.', email: 'jordan.mercer@icloud.com' }],
          subject: 'Trip Confirmation: San Francisco to Seattle (Dec 19)',
          body: `Confirmation Code: KST842\n\nDeparture: SFO Terminal 2 · 08:40 AM\nArrival: SEA Main Terminal · 10:55 AM\nSeat: 11A (Window)\n\nCheck-in opens 24 hours before departure.`,
          timestamp: minutesAgo(1440),
          isUnread: true,
        },
      ],
      folder: 'inbox',
      labels: ['Receipts'],
      isStarred: true,
      isUnread: true,
      lastMessageAt: minutesAgo(1440),
    },
    {
      id: 'thr_security_digest',
      accountId: 'acc_work',
      subject: 'Weekly Dependency Audit: Zero High-Severity Alerts',
      participants: [
        { name: 'Security Bot', email: 'security@kestrel.studio' },
      ],
      messages: [
        {
          id: 'msg_sec_1',
          threadId: 'thr_security_digest',
          accountId: 'acc_work',
          from: { name: 'Security Bot', email: 'security@kestrel.studio' },
          to: [{ name: 'Jordan Mercer', email: 'jordan@kestrel.studio' }],
          subject: 'Weekly Dependency Audit: Zero High-Severity Alerts',
          body: `Automated scan completed across kestrel-desktop and mail-sync-worker.\n\n- 0 critical or high vulnerabilities\n- 2 minor devDependency updates available\n- TLS certificate renewals healthy (84 days remaining)`,
          timestamp: minutesAgo(2880),
          isUnread: false,
        },
      ],
      folder: 'archive',
      labels: ['Engineering', 'Work'],
      isStarred: false,
      isUnread: false,
      lastMessageAt: minutesAgo(2880),
    },
    {
      id: 'thr_sent_roadmap',
      accountId: 'acc_work',
      subject: 'Q1 Roadmap Priorities & Plugin Marketplace Notes',
      participants: [
        { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
        { name: 'Elena Vance', email: 'elena@northstar.design' },
        { name: 'Samir Patel', email: 'samir@kestrel.studio' },
      ],
      messages: [
        {
          id: 'msg_rm_1',
          threadId: 'thr_sent_roadmap',
          accountId: 'acc_work',
          from: { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
          to: [
            { name: 'Elena Vance', email: 'elena@northstar.design' },
            { name: 'Samir Patel', email: 'samir@kestrel.studio' },
          ],
          subject: 'Q1 Roadmap Priorities & Plugin Marketplace Notes',
          body: `Team,\n\nLet's keep our core desktop client blazingly fast and offline-capable first. Optional server features like Snooze and Send Later should enhance the experience seamlessly without ever blocking core reading, searching, or composing.\n\nBest,\nJordan`,
          timestamp: minutesAgo(420),
          isUnread: false,
        },
      ],
      folder: 'sent',
      labels: ['Work'],
      isStarred: false,
      isUnread: false,
      lastMessageAt: minutesAgo(420),
    },
  ];
}

export function createSeedDrafts(): DraftMessage[] {
  return [
    {
      id: 'draft_welcome_notes',
      accountId: 'acc_work',
      mode: 'new',
      to: 'community@kestrel.studio',
      cc: '',
      bcc: '',
      subject: 'Writing your first Arbaz4i Mail inbox plugin',
      body: `Hey everyone,\n\nHere is a quick walkthrough of how to register a thread badge, custom action button, or UI tweak in under 20 lines of TypeScript...\n`,
      attachments: [],
      updatedAt: minutesAgo(95),
    },
  ];
}
