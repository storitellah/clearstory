/* Narretrieve Consent — offline submission queue.
 * Submitted forms are stored in IndexedDB with status 'ready' and pushed to
 * the backend whenever connectivity returns (online event + periodic retry).
 * The backend emails the PDF to hello@narretrieve.com and archives it.
 */
(function () {
  'use strict';

  const RETRY_INTERVAL_MS = 60 * 1000;
  let syncing = false;

  async function serverReachable() {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function pushForm(form) {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        meta: {
          id: form.id,
          participantName: form.data.fullName,
          projectName: form.data.projectName,
          projectLocation: form.data.projectLocation,
          date: form.data.date,
          signedAt: form.signedAt,
          language: form.lang,
          staffName: form.data.staffName,
          assignmentCode: form.data.assignmentCode,
          formType: form.formType || 'standard',
        },
        pdfBase64: form.pdfBase64,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async function syncQueue() {
    if (syncing || !navigator.onLine) return;
    syncing = true;
    try {
      const queued = await window.NRT_DB.queuedForms();
      if (queued.length === 0) return;
      if (!(await serverReachable())) return;

      for (const form of queued) {
        try {
          form.status = 'syncing';
          document.dispatchEvent(new CustomEvent('nrt:formstatus', { detail: form }));
          const result = await pushForm(form);
          form.status = 'synced';
          form.syncedAt = new Date().toISOString();
          form.emailStatus = result.emailStatus;
          await window.NRT_DB.saveForm(form);
        } catch (err) {
          form.status = 'failed';
          form.lastError = String(err.message || err);
          await window.NRT_DB.saveForm(form);
        }
        document.dispatchEvent(new CustomEvent('nrt:formstatus', { detail: form }));
      }
    } finally {
      syncing = false;
    }
  }

  function start() {
    window.addEventListener('online', () => syncQueue());
    setInterval(syncQueue, RETRY_INTERVAL_MS);
    // kick once on startup
    setTimeout(syncQueue, 2000);
  }

  window.NRT_Sync = { start, syncQueue, serverReachable };
})();
