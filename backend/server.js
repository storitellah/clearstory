/**
 * Narretrieve Consent — backend server.
 *
 * Serves the PWA frontend and a small JSON API:
 *   POST /api/submit                    field app submits a signed consent PDF → emailed + stored
 *   GET  /api/assignment/:code          field app resolves an assignment PIN code (public, code-gated)
 *   GET  /api/assignment/:code/form     download the client consent PDF attached to an assignment
 *   POST /api/admin/login               admin password → signed session token
 *   GET  /api/admin/submissions         list stored submissions
 *   GET  /api/admin/submissions/:id/pdf download a submission PDF
 *   POST /api/admin/submissions/:id/resend  retry emailing a submission
 *   DELETE /api/admin/submissions/:id   delete a stored submission
 *   POST /api/admin/pins                generate an assignment PIN code
 *   GET  /api/admin/pins                list PIN codes
 *   PATCH /api/admin/pins/:id           activate / deactivate a PIN
 *   DELETE /api/admin/pins/:id          delete a PIN
 *   POST /api/admin/client-forms        upload a client's own consent form PDF
 *   GET  /api/admin/client-forms        list uploaded client forms
 *   GET  /api/admin/client-forms/:id/pdf download an uploaded client form
 *   DELETE /api/admin/client-forms/:id  delete an uploaded client form
 *   GET  /api/health                    connectivity probe used by the PWA sync queue
 */

require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const path = require('path');
const crypto = require('crypto');

const store = require('./store');
const { sendSubmissionEmail } = require('./email');

store.init();

const app = express();
app.disable('x-powered-by');
// PDFs + bio photos travel as base64 JSON; cap well below memory limits.
app.use(express.json({ limit: '30mb' }));

/* ---------------- security headers ---------------- */

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  next();
});

/* ---------------- helpers ---------------- */

const MAX_FIELD = 500;

/** Trim, strip control characters, and cap length of a user-supplied string. */
function clean(value, max = MAX_FIELD) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function isPdfBase64(b64, maxBytes = 20 * 1024 * 1024) {
  if (typeof b64 !== 'string' || b64.length === 0) return false;
  if (b64.length > (maxBytes * 4) / 3 + 4) return false;
  let head;
  try {
    head = Buffer.from(b64.slice(0, 12), 'base64').toString('latin1');
  } catch {
    return false;
  }
  return head.startsWith('%PDF');
}

function safeFilename(name) {
  return (
    clean(name, 120)
      .replace(/[^a-zA-Z0-9 _.-]/g, '')
      .replace(/\s+/g, '-') || 'consent-form'
  );
}

/* ---------------- admin auth ---------------- */

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const TOKEN_SECRET =
  process.env.ADMIN_TOKEN_SECRET ||
  crypto.createHash('sha256').update(`nrt-token:${ADMIN_PASSWORD}`).digest('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12h admin session

function signToken() {
  const exp = String(Date.now() + TOKEN_TTL_MS);
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(exp).digest('hex');
  return `${exp}.${sig}`;
}

function verifyToken(token) {
  if (typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(exp).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

// Simple brute-force damper on the login endpoint.
const loginAttempts = new Map(); // ip -> { count, until }
function loginLimiter(req, res, next) {
  const ip = req.ip || 'unknown';
  const rec = loginAttempts.get(ip);
  if (rec && rec.until > Date.now()) {
    return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
  }
  next();
}
function noteLoginFailure(ip) {
  const rec = loginAttempts.get(ip) || { count: 0, until: 0 };
  rec.count += 1;
  if (rec.count >= 5) {
    rec.until = Date.now() + 60 * 1000;
    rec.count = 0;
  }
  loginAttempts.set(ip, rec);
}

function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ error: 'Admin is not configured. Set ADMIN_PASSWORD in backend/.env' });
  }
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!verifyToken(token)) return res.status(401).json({ error: 'Not authorized' });
  next();
}

/* ---------------- public API ---------------- */

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.post('/api/admin/login', loginLimiter, (req, res) => {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ error: 'Admin is not configured. Set ADMIN_PASSWORD in backend/.env' });
  }
  const supplied = String(req.body?.password || '');
  const a = crypto.createHash('sha256').update(supplied).digest();
  const b = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    noteLoginFailure(req.ip || 'unknown');
    return res.status(401).json({ error: 'Wrong password' });
  }
  res.json({ token: signToken(), expiresInMs: TOKEN_TTL_MS });
});

/** Field app: resolve an assignment PIN code into assignment details. */
app.get('/api/assignment/:code', (req, res) => {
  const code = clean(req.params.code, 12).toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return res.status(400).json({ error: 'Invalid code format' });
  const pin = store.resolvePin(code);
  if (!pin) return res.status(404).json({ error: 'Code not found, expired, or deactivated' });
  const clientForm = pin.clientFormId ? store.findClientForm(pin.clientFormId) : null;
  res.json({
    code: pin.code,
    projectName: pin.projectName,
    projectLocation: pin.projectLocation,
    clientName: pin.clientName,
    notes: pin.notes,
    clientForm: clientForm
      ? { id: clientForm.id, name: clientForm.name, clientName: clientForm.clientName }
      : null,
  });
});

/** Field app: download the client consent form PDF attached to an assignment code. */
app.get('/api/assignment/:code/form', (req, res) => {
  const code = clean(req.params.code, 12).toUpperCase();
  const pin = store.listPins().find((p) => p.code === code && p.active);
  const form = pin && pin.clientFormId ? store.findClientForm(pin.clientFormId) : null;
  const buf = form ? store.readPdf(form.fileId) : null;
  if (!buf) return res.status(404).json({ error: 'No client form for this code' });
  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', `attachment; filename="${safeFilename(form.name)}.pdf"`);
  res.send(buf);
});

/** Field app: submit a signed consent form (PDF + metadata). */
app.post('/api/submit', async (req, res) => {
  const { meta, pdfBase64 } = req.body || {};
  if (!meta || typeof meta !== 'object') return res.status(400).json({ error: 'Missing meta' });
  if (!isPdfBase64(pdfBase64)) return res.status(400).json({ error: 'Missing or invalid PDF' });

  const cleanMeta = {
    id: clean(meta.id, 64) || crypto.randomBytes(8).toString('hex'),
    participantName: clean(meta.participantName, 120),
    projectName: clean(meta.projectName, 160),
    projectLocation: clean(meta.projectLocation, 160),
    date: clean(meta.date, 40),
    signedAt: clean(meta.signedAt, 40),
    language: clean(meta.language, 8) || 'en',
    staffName: clean(meta.staffName, 120),
    assignmentCode: clean(meta.assignmentCode, 12),
    formType: meta.formType === 'client' ? 'client' : 'standard',
  };
  if (!cleanMeta.participantName || !cleanMeta.projectName) {
    return res.status(400).json({ error: 'participantName and projectName are required' });
  }

  // Idempotency: the offline queue may retry — never store or email twice.
  const existing = store.findSubmission(cleanMeta.id);
  if (existing && existing.emailStatus === 'sent') {
    return res.json({ ok: true, id: existing.id, emailStatus: 'sent', duplicate: true });
  }

  const filename = `Narretrieve-Consent-${safeFilename(cleanMeta.participantName)}-${safeFilename(cleanMeta.date)}.pdf`;
  const rec = existing || store.addSubmission(cleanMeta, pdfBase64);

  let emailStatus = 'skipped';
  let emailError = null;
  try {
    const provider = await sendSubmissionEmail(cleanMeta, pdfBase64, filename);
    emailStatus = 'sent';
    store.updateSubmission(rec.id, { emailStatus, emailProvider: provider, emailError: null });
  } catch (err) {
    emailStatus = 'failed';
    emailError = err.message;
    store.updateSubmission(rec.id, { emailStatus, emailError });
    console.error(`[submit] email failed for ${rec.id}:`, err.message);
  }

  // The submission itself succeeded (stored server-side) even if email failed;
  // admin can retry from the dashboard, so tell the app it is safe to mark synced.
  res.json({ ok: true, id: rec.id, emailStatus, emailError });
});

/* ---------------- admin API ---------------- */

app.get('/api/admin/submissions', requireAdmin, (req, res) => {
  res.json({ submissions: store.listSubmissions() });
});

app.get('/api/admin/submissions/:id/pdf', requireAdmin, (req, res) => {
  const rec = store.findSubmission(clean(req.params.id, 64));
  const buf = rec ? store.readPdf(rec.fileId) : null;
  if (!buf) return res.status(404).json({ error: 'Not found' });
  const filename = `Narretrieve-Consent-${safeFilename(rec.participantName)}-${safeFilename(rec.date)}.pdf`;
  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buf);
});

app.post('/api/admin/submissions/:id/resend', requireAdmin, async (req, res) => {
  const rec = store.findSubmission(clean(req.params.id, 64));
  const buf = rec ? store.readPdf(rec.fileId) : null;
  if (!rec || !buf) return res.status(404).json({ error: 'Not found' });
  const filename = `Narretrieve-Consent-${safeFilename(rec.participantName)}-${safeFilename(rec.date)}.pdf`;
  try {
    const provider = await sendSubmissionEmail(rec, buf.toString('base64'), filename);
    store.updateSubmission(rec.id, { emailStatus: 'sent', emailProvider: provider, emailError: null });
    res.json({ ok: true, emailStatus: 'sent' });
  } catch (err) {
    store.updateSubmission(rec.id, { emailStatus: 'failed', emailError: err.message });
    res.status(502).json({ error: err.message });
  }
});

app.delete('/api/admin/submissions/:id', requireAdmin, (req, res) => {
  const ok = store.deleteSubmission(clean(req.params.id, 64));
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.post('/api/admin/pins', requireAdmin, (req, res) => {
  const projectName = clean(req.body?.projectName, 160);
  if (!projectName) return res.status(400).json({ error: 'projectName is required' });
  const clientFormId = clean(req.body?.clientFormId, 64);
  if (clientFormId && !store.findClientForm(clientFormId)) {
    return res.status(400).json({ error: 'Unknown clientFormId' });
  }
  let expiresAt = null;
  if (req.body?.expiresAt) {
    const d = new Date(req.body.expiresAt);
    if (Number.isNaN(d.getTime())) return res.status(400).json({ error: 'Invalid expiresAt' });
    expiresAt = d.toISOString();
  }
  const pin = store.createPin({
    projectName,
    projectLocation: clean(req.body?.projectLocation, 160),
    clientName: clean(req.body?.clientName, 160),
    notes: clean(req.body?.notes, 500),
    clientFormId: clientFormId || null,
    expiresAt,
  });
  res.json({ pin });
});

app.get('/api/admin/pins', requireAdmin, (req, res) => {
  res.json({ pins: store.listPins() });
});

app.patch('/api/admin/pins/:id', requireAdmin, (req, res) => {
  const pin = store.setPinActive(clean(req.params.id, 64), !!req.body?.active);
  if (!pin) return res.status(404).json({ error: 'Not found' });
  res.json({ pin });
});

app.delete('/api/admin/pins/:id', requireAdmin, (req, res) => {
  store.deletePin(clean(req.params.id, 64));
  res.json({ ok: true });
});

app.post('/api/admin/client-forms', requireAdmin, (req, res) => {
  const name = clean(req.body?.name, 160);
  const { pdfBase64 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name is required' });
  if (!isPdfBase64(pdfBase64)) return res.status(400).json({ error: 'Missing or invalid PDF' });
  const rec = store.addClientForm(
    { name, clientName: clean(req.body?.clientName, 160), notes: clean(req.body?.notes, 500) },
    pdfBase64
  );
  res.json({ clientForm: rec });
});

app.get('/api/admin/client-forms', requireAdmin, (req, res) => {
  res.json({ clientForms: store.listClientForms() });
});

app.get('/api/admin/client-forms/:id/pdf', requireAdmin, (req, res) => {
  const rec = store.findClientForm(clean(req.params.id, 64));
  const buf = rec ? store.readPdf(rec.fileId) : null;
  if (!buf) return res.status(404).json({ error: 'Not found' });
  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', `attachment; filename="${safeFilename(rec.name)}.pdf"`);
  res.send(buf);
});

app.delete('/api/admin/client-forms/:id', requireAdmin, (req, res) => {
  const ok = store.deleteClientForm(clean(req.params.id, 64));
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

/* ---------------- static frontend ---------------- */

const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(
  express.static(FRONTEND_DIR, {
    setHeaders(res, filePath) {
      // The service worker and HTML must always revalidate so updates roll out.
      if (filePath.endsWith('sw.js') || filePath.endsWith('.html') || filePath.endsWith('.webmanifest')) {
        res.set('Cache-Control', 'no-cache');
      }
    },
  })
);

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Narretrieve Consent running on http://localhost:${PORT}`);
  if (!process.env.RESEND_API_KEY && !process.env.SENDGRID_API_KEY) {
    console.warn('WARNING: no email provider configured (RESEND_API_KEY / SENDGRID_API_KEY). Submissions will be stored but not emailed.');
  }
  if (!process.env.ADMIN_PASSWORD) {
    console.warn('WARNING: ADMIN_PASSWORD not set — the admin dashboard is disabled until you set it.');
  }
});
