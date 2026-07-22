/**
 * Tiny file-backed store for submissions metadata, assignment PIN codes,
 * and uploaded client consent forms. Keeps the backend deployable on any
 * plain Node host with a persistent disk — no database required.
 *
 * PDFs (submissions + client form uploads) are stored as files under
 * DATA_DIR/files, metadata in DATA_DIR/db.json.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILES_DIR = path.join(DATA_DIR, 'files');
const DB_PATH = path.join(DATA_DIR, 'db.json');

let db = null;

function init() {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch {
      db = null;
    }
  }
  if (!db) db = { submissions: [], pins: [], clientForms: [] };
  for (const key of ['submissions', 'pins', 'clientForms']) {
    if (!Array.isArray(db[key])) db[key] = [];
  }
  persist();
}

function persist() {
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_PATH);
}

function id() {
  return crypto.randomBytes(8).toString('hex');
}

/* ---------- PDF files ---------- */

function savePdf(fileId, base64) {
  // fileId is always server-generated (hex), so the path stays inside FILES_DIR.
  fs.writeFileSync(path.join(FILES_DIR, `${fileId}.pdf`), Buffer.from(base64, 'base64'));
}

function readPdf(fileId) {
  if (!/^[a-f0-9]{16}$/.test(fileId)) return null;
  const p = path.join(FILES_DIR, `${fileId}.pdf`);
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}

function deletePdf(fileId) {
  if (!/^[a-f0-9]{16}$/.test(fileId)) return;
  const p = path.join(FILES_DIR, `${fileId}.pdf`);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

/* ---------- Submissions ---------- */

function addSubmission(meta, pdfBase64) {
  const rec = { ...meta, fileId: id(), receivedAt: new Date().toISOString() };
  savePdf(rec.fileId, pdfBase64);
  db.submissions.unshift(rec);
  persist();
  return rec;
}

function updateSubmission(subId, patch) {
  const rec = db.submissions.find((s) => s.id === subId);
  if (rec) {
    Object.assign(rec, patch);
    persist();
  }
  return rec;
}

function findSubmission(subId) {
  return db.submissions.find((s) => s.id === subId) || null;
}

function listSubmissions() {
  return db.submissions;
}

function deleteSubmission(subId) {
  const rec = findSubmission(subId);
  if (!rec) return false;
  deletePdf(rec.fileId);
  db.submissions = db.submissions.filter((s) => s.id !== subId);
  persist();
  return true;
}

/* ---------- Assignment PIN codes ---------- */

const PIN_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L

function generatePinCode() {
  let code;
  do {
    code = Array.from(crypto.randomBytes(6))
      .map((b) => PIN_ALPHABET[b % PIN_ALPHABET.length])
      .join('');
  } while (db.pins.some((p) => p.code === code));
  return code;
}

function createPin({ projectName, projectLocation, clientName, notes, clientFormId, expiresAt }) {
  const pin = {
    id: id(),
    code: generatePinCode(),
    projectName,
    projectLocation: projectLocation || '',
    clientName: clientName || '',
    notes: notes || '',
    clientFormId: clientFormId || null,
    expiresAt: expiresAt || null,
    active: true,
    createdAt: new Date().toISOString(),
    uses: 0,
  };
  db.pins.unshift(pin);
  persist();
  return pin;
}

function listPins() {
  return db.pins;
}

function setPinActive(pinId, active) {
  const pin = db.pins.find((p) => p.id === pinId);
  if (pin) {
    pin.active = !!active;
    persist();
  }
  return pin;
}

function deletePin(pinId) {
  db.pins = db.pins.filter((p) => p.id !== pinId);
  persist();
}

function resolvePin(code) {
  const pin = db.pins.find((p) => p.code === String(code).toUpperCase().trim());
  if (!pin || !pin.active) return null;
  if (pin.expiresAt && new Date(pin.expiresAt) < new Date()) return null;
  pin.uses += 1;
  persist();
  return pin;
}

/* ---------- Client consent forms (uploaded PDFs) ---------- */

function addClientForm({ name, clientName, notes }, pdfBase64) {
  const rec = {
    id: id(),
    fileId: id(),
    name,
    clientName: clientName || '',
    notes: notes || '',
    uploadedAt: new Date().toISOString(),
  };
  savePdf(rec.fileId, pdfBase64);
  db.clientForms.unshift(rec);
  persist();
  return rec;
}

function listClientForms() {
  return db.clientForms;
}

function findClientForm(formId) {
  return db.clientForms.find((f) => f.id === formId) || null;
}

function deleteClientForm(formId) {
  const rec = findClientForm(formId);
  if (!rec) return false;
  deletePdf(rec.fileId);
  db.clientForms = db.clientForms.filter((f) => f.id !== formId);
  // Detach from any PINs that referenced it
  for (const pin of db.pins) {
    if (pin.clientFormId === formId) pin.clientFormId = null;
  }
  persist();
  return true;
}

module.exports = {
  init,
  addSubmission,
  updateSubmission,
  findSubmission,
  listSubmissions,
  deleteSubmission,
  createPin,
  listPins,
  setPinActive,
  deletePin,
  resolvePin,
  addClientForm,
  listClientForms,
  findClientForm,
  deleteClientForm,
  readPdf,
};
