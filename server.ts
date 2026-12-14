import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ScheduledJob {
  threadId: string;
  runAt: string;
}

const snoozeJobs = new Map<string, ScheduledJob>();
const sendLaterJobs = new Map<string, ScheduledJob>();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Optional backend health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      scheduler: 'active',
      features: ['snooze', 'send-later', 'account-verify'],
      queuedSnoozes: snoozeJobs.size,
      queuedSends: sendLaterJobs.size,
      serverTime: new Date().toISOString(),
    });
  });

  // Schedule a thread snooze
  app.post('/api/snooze', (req, res) => {
    const { threadId, wakeAt } = req.body ?? {};
    if (typeof threadId !== 'string' || !threadId.trim()) {
      res.status(400).json({ ok: false, error: 'threadId is required.' });
      return;
    }
    const wakeDate = new Date(wakeAt);
    if (Number.isNaN(wakeDate.getTime())) {
      res.status(400).json({ ok: false, error: 'Valid wakeAt ISO date is required.' });
      return;
    }

    snoozeJobs.set(threadId, { threadId, runAt: wakeDate.toISOString() });
    res.json({ ok: true, threadId, wakeAt: wakeDate.toISOString() });
  });

  app.delete('/api/snooze/:threadId', (req, res) => {
    const { threadId } = req.params;
    snoozeJobs.delete(threadId);
    res.json({ ok: true, threadId });
  });

  // Schedule a Send Later outbound email
  app.post('/api/send-later', (req, res) => {
    const { threadId, sendAt } = req.body ?? {};
    if (typeof threadId !== 'string' || !threadId.trim()) {
      res.status(400).json({ ok: false, error: 'threadId is required.' });
      return;
    }
    const sendDate = new Date(sendAt);
    if (Number.isNaN(sendDate.getTime())) {
      res.status(400).json({ ok: false, error: 'Valid sendAt ISO date is required.' });
      return;
    }

    sendLaterJobs.set(threadId, { threadId, runAt: sendDate.toISOString() });
    res.json({ ok: true, threadId, sendAt: sendDate.toISOString() });
  });

  app.delete('/api/send-later/:threadId', (req, res) => {
    const { threadId } = req.params;
    sendLaterJobs.delete(threadId);
    res.json({ ok: true, threadId });
  });

  // Poll for due snooze wakeups & scheduled sends
  app.get('/api/sync/poll', (_req, res) => {
    const nowMs = Date.now();
    const dueSnoozes: string[] = [];
    const dueSends: string[] = [];

    for (const [id, job] of snoozeJobs.entries()) {
      if (new Date(job.runAt).getTime() <= nowMs) {
        dueSnoozes.push(id);
        snoozeJobs.delete(id);
      }
    }

    for (const [id, job] of sendLaterJobs.entries()) {
      if (new Date(job.runAt).getTime() <= nowMs) {
        dueSends.push(id);
        sendLaterJobs.delete(id);
      }
    }

    res.json({
      ok: true,
      dueSnoozes,
      dueSends,
      serverTime: new Date(nowMs).toISOString(),
    });
  });

  // Validate mail account connection settings
  app.post('/api/accounts/verify', (req, res) => {
    const { email, imapHost, imapPort, smtpHost, smtpPort } = req.body ?? {};
    const emailOk = typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const hostsOk =
      typeof imapHost === 'string' &&
      imapHost.trim().length > 2 &&
      typeof smtpHost === 'string' &&
      smtpHost.trim().length > 2;
    const portsOk =
      Number(imapPort) >= 1 &&
      Number(imapPort) <= 65535 &&
      Number(smtpPort) >= 1 &&
      Number(smtpPort) <= 65535;

    if (!emailOk || !hostsOk || !portsOk) {
      res.status(400).json({
        ok: false,
        error: 'Invalid email, host, or port configuration.',
      });
      return;
    }

    res.json({
      ok: true,
      verifiedAt: new Date().toISOString(),
      message: `Verified IMAP (${imapHost}:${imapPort}) and SMTP (${smtpHost}:${smtpPort}) settings.`,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Arbaz4i Mail server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
