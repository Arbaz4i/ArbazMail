export interface BackendHealthResult {
  available: boolean;
  features: string[];
}

export interface PollSyncResult {
  dueSnoozes: string[];
  dueSends: string[];
}

async function fetchJsonWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 3000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth(
  localOnlyMode: boolean
): Promise<BackendHealthResult> {
  if (localOnlyMode) {
    return { available: false, features: [] };
  }
  try {
    const res = await fetchJsonWithTimeout('/api/health');
    if (!res.ok) return { available: false, features: [] };
    const data = await res.json();
    return {
      available: Boolean(data?.ok),
      features: Array.isArray(data?.features) ? data.features : [],
    };
  } catch {
    return { available: false, features: [] };
  }
}

export async function scheduleBackendSnooze(
  threadId: string,
  wakeAt: string
): Promise<boolean> {
  try {
    const res = await fetchJsonWithTimeout('/api/snooze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId, wakeAt }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function cancelBackendSnooze(threadId: string): Promise<void> {
  try {
    await fetchJsonWithTimeout(`/api/snooze/${encodeURIComponent(threadId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Ignore when offline
  }
}

export async function scheduleBackendSendLater(
  threadId: string,
  sendAt: string
): Promise<boolean> {
  try {
    const res = await fetchJsonWithTimeout('/api/send-later', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId, sendAt }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function cancelBackendSendLater(threadId: string): Promise<void> {
  try {
    await fetchJsonWithTimeout(`/api/send-later/${encodeURIComponent(threadId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Ignore when offline
  }
}

export async function pollBackendScheduler(): Promise<PollSyncResult | null> {
  try {
    const res = await fetchJsonWithTimeout('/api/sync/poll');
    if (!res.ok) return null;
    const data = await res.json();
    return {
      dueSnoozes: Array.isArray(data?.dueSnoozes) ? data.dueSnoozes : [],
      dueSends: Array.isArray(data?.dueSends) ? data.dueSends : [],
    };
  } catch {
    return null;
  }
}

export async function verifyAccountOnBackend(payload: {
  email: string;
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
}): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetchJsonWithTimeout('/api/accounts/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, message: data?.error || 'Verification failed.' };
    }
    return { ok: true, message: data?.message || 'Verified.' };
  } catch {
    return {
      ok: true,
      message: 'Saved locally (backend unavailable for remote socket verification).',
    };
  }
}
