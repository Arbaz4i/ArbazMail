import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendReplyToThread,
  archiveThread,
  computeFolderCounts,
  createOutboundThread,
  dispatchScheduledThreads,
  filterThreads,
  matchesSearchQuery,
  parseSearchQuery,
  snoozeThread,
  toggleStarThread,
  validateAccountInput,
  wakeSnoozedThreads,
} from './mailEngine';
import type { MailAccount, MailThread } from '../types/mail';

const sampleAccount: MailAccount = {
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
  signature: 'Jordan Mercer\nProduct Engineering',
  syncEnabled: true,
  connectedAt: '2026-12-01T10:00:00.000Z',
};

const baseThreads: MailThread[] = [
  {
    id: 't1',
    accountId: 'acc_work',
    subject: 'Q1 Design System Tokens',
    participants: [
      { name: 'Elena Vance', email: 'elena@northstar.design' },
      { name: 'Jordan Mercer', email: 'jordan@kestrel.studio' },
    ],
    messages: [
      {
        id: 'm1',
        threadId: 't1',
        accountId: 'acc_work',
        from: { name: 'Elena Vance', email: 'elena@northstar.design' },
        to: [{ name: 'Jordan Mercer', email: 'jordan@kestrel.studio' }],
        subject: 'Q1 Design System Tokens',
        body: 'Attached the updated spacing and contrast matrix for review.',
        timestamp: '2026-12-13T18:00:00.000Z',
        isUnread: true,
        attachments: [
          {
            id: 'att1',
            name: 'tokens-v4.json',
            sizeBytes: 14200,
            mimeType: 'application/json',
          },
        ],
      },
    ],
    folder: 'inbox',
    labels: ['Design', 'Work'],
    isStarred: true,
    isUnread: true,
    lastMessageAt: '2026-12-13T18:00:00.000Z',
  },
  {
    id: 't2',
    accountId: 'acc_personal',
    subject: 'Flight Confirmation: SFO to SEA',
    participants: [{ name: 'Alaska Air', email: 'receipts@alaskaair.com' }],
    messages: [
      {
        id: 'm2',
        threadId: 't2',
        accountId: 'acc_personal',
        from: { name: 'Alaska Air', email: 'receipts@alaskaair.com' },
        to: [{ name: 'Jordan Mercer', email: 'jordan@personal.me' }],
        subject: 'Flight Confirmation: SFO to SEA',
        body: 'Your boarding pass and itinerary receipt are enclosed.',
        timestamp: '2026-12-12T12:00:00.000Z',
        isUnread: false,
      },
    ],
    folder: 'inbox',
    labels: ['Receipts'],
    isStarred: false,
    isUnread: false,
    lastMessageAt: '2026-12-12T12:00:00.000Z',
  },
  {
    id: 't3',
    accountId: 'acc_work',
    subject: 'Old Archive Thread',
    participants: [{ name: 'Samir Patel', email: 'samir@kestrel.studio' }],
    messages: [
      {
        id: 'm3',
        threadId: 't3',
        accountId: 'acc_work',
        from: { name: 'Samir Patel', email: 'samir@kestrel.studio' },
        to: [{ name: 'Jordan Mercer', email: 'jordan@kestrel.studio' }],
        subject: 'Old Archive Thread',
        body: 'Closing the loop on Q4 budget.',
        timestamp: '2026-12-01T09:00:00.000Z',
        isUnread: false,
      },
    ],
    folder: 'archive',
    labels: ['Work'],
    isStarred: false,
    isUnread: false,
    lastMessageAt: '2026-12-01T09:00:00.000Z',
  },
];

test('parseSearchQuery extracts operators and plain terms', () => {
  const parsed = parseSearchQuery('from:elena is:unread has:attachment tokens');
  assert.equal(parsed.from, 'elena');
  assert.equal(parsed.isUnread, true);
  assert.equal(parsed.hasAttachment, true);
  assert.deepEqual(parsed.terms, ['tokens']);
});

test('matchesSearchQuery filters accurately by operators and body text', () => {
  assert.equal(matchesSearchQuery(baseThreads[0], 'from:elena has:attachment'), true);
  assert.equal(matchesSearchQuery(baseThreads[1], 'from:elena'), false);
  assert.equal(matchesSearchQuery(baseThreads[1], 'label:receipts boarding'), true);
  assert.equal(matchesSearchQuery(baseThreads[0], 'is:starred contrast'), true);
});

test('filterThreads respects folder, account, label, and sorting', () => {
  const inboxAll = filterThreads(baseThreads, { folder: 'inbox', accountId: 'all' });
  assert.deepEqual(inboxAll.map((t) => t.id), ['t1', 't2']);

  const workInbox = filterThreads(baseThreads, { folder: 'inbox', accountId: 'acc_work' });
  assert.deepEqual(workInbox.map((t) => t.id), ['t1']);

  const workLabel = filterThreads(baseThreads, {
    folder: 'inbox',
    accountId: 'all',
    labelFilter: 'Work',
  });
  assert.deepEqual(workLabel.map((t) => t.id), ['t1', 't3']);
});

test('computeFolderCounts returns accurate totals and unread counts', () => {
  const counts = computeFolderCounts(baseThreads, 'all', 2);
  assert.equal(counts.inbox, 2);
  assert.equal(counts.inboxUnread, 1);
  assert.equal(counts.starred, 1);
  assert.equal(counts.archive, 1);
  assert.equal(counts.drafts, 2);
});

test('archiveThread, toggleStarThread, and appendReplyToThread update state immutably', () => {
  const archived = archiveThread(baseThreads, 't1');
  assert.equal(archived[0].folder, 'archive');
  assert.equal(archived[0].isUnread, false);

  const unstarred = toggleStarThread(baseThreads, 't1');
  assert.equal(unstarred[0].isStarred, false);

  const replied = appendReplyToThread(baseThreads, {
    threadId: 't1',
    account: sampleAccount,
    to: 'elena@northstar.design',
    body: 'Looks great, merging now.',
    nowIso: '2026-12-13T19:00:00.000Z',
  });
  assert.equal(replied[0].messages.length, 2);
  assert.equal(replied[0].messages[1].body, 'Looks great, merging now.');
  assert.equal(replied[0].lastMessageAt, '2026-12-13T19:00:00.000Z');
});

test('snoozeThread and wakeSnoozedThreads transition threads on schedule', () => {
  const snoozed = snoozeThread(baseThreads, 't2', '2026-12-14T09:00:00.000Z');
  assert.equal(snoozed[1].folder, 'snoozed');
  assert.equal(snoozed[1].snoozedUntil, '2026-12-14T09:00:00.000Z');

  const beforeWake = wakeSnoozedThreads(snoozed, '2026-12-14T08:59:00.000Z');
  assert.equal(beforeWake.wokenIds.length, 0);
  assert.equal(beforeWake.threads[1].folder, 'snoozed');

  const afterWake = wakeSnoozedThreads(snoozed, '2026-12-14T09:00:05.000Z');
  assert.deepEqual(afterWake.wokenIds, ['t2']);
  assert.equal(afterWake.threads[1].folder, 'inbox');
  assert.equal(afterWake.threads[1].isUnread, true);
});

test('createOutboundThread and dispatchScheduledThreads move scheduled mail to sent', () => {
  const scheduled = createOutboundThread({
    id: 'sched_1',
    account: sampleAccount,
    to: 'team@kestrel.studio',
    subject: 'Monday Standup Notes',
    body: 'Agenda attached.',
    scheduledFor: '2026-12-14T08:00:00.000Z',
    nowIso: '2026-12-13T21:00:00.000Z',
  });
  assert.equal(scheduled.folder, 'scheduled');

  const result = dispatchScheduledThreads([scheduled], '2026-12-14T08:00:01.000Z');
  assert.deepEqual(result.dispatchedIds, ['sched_1']);
  assert.equal(result.threads[0].folder, 'sent');
  assert.equal(result.threads[0].scheduledFor, undefined);
});

test('validateAccountInput rejects invalid emails and ports', () => {
  const bad = validateAccountInput({
    name: '',
    email: 'not-an-email',
    provider: 'imap',
    imapHost: '',
    imapPort: 99999,
    smtpHost: 'smtp.example.com',
    smtpPort: 465,
    useTls: true,
    signature: '',
    color: '#2563eb',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.imapHost);
  assert.ok(bad.errors.imapPort);

  const good = validateAccountInput({
    name: 'Alex',
    email: 'alex@example.com',
    provider: 'fastmail',
    imapHost: 'imap.fastmail.com',
    imapPort: 993,
    smtpHost: 'smtp.fastmail.com',
    smtpPort: 465,
    useTls: true,
    signature: 'Best, Alex',
    color: '#2563eb',
  });
  assert.equal(good.valid, true);
});
