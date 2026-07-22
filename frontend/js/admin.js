/* Narretrieve Consent — admin dashboard.
 * Online-only staff area: submissions archive, assignment PIN generation,
 * and client consent form uploads. Auth = Bearer token from /api/admin/login,
 * held in sessionStorage (cleared when the tab closes).
 */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const TOKEN_KEY = 'nrt-admin-token';

  function token() {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token()}`,
        ...(options.headers || {}),
      },
    });
    if (res.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin();
      throw new Error('Session expired — log in again.');
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `HTTP ${res.status}`);
    }
    return res;
  }

  let toastTimer = null;
  function toast(msg, ms = 3000) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), ms);
  }

  function fmt(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    } catch {
      return iso;
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ---------------- views ---------------- */

  function showLogin() {
    $('#loginView').hidden = false;
    $('#dashView').hidden = true;
    $('#logoutBtn').hidden = true;
  }

  function showDash() {
    $('#loginView').hidden = true;
    $('#dashView').hidden = false;
    $('#logoutBtn').hidden = false;
    loadSubmissions();
    loadPins();
    loadClientForms();
  }

  /* ---------------- login ---------------- */

  async function login() {
    const errEl = $('#loginError');
    errEl.hidden = true;
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('#adminPassword').value }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Login failed');
      sessionStorage.setItem(TOKEN_KEY, body.token);
      $('#adminPassword').value = '';
      showDash();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  }

  /* ---------------- submissions ---------------- */

  async function loadSubmissions() {
    const wrap = $('#submissionsList');
    wrap.innerHTML = '';
    try {
      const { submissions } = await (await api('/api/admin/submissions')).json();
      if (submissions.length === 0) {
        wrap.appendChild(el('p', 'admin-note', 'No submissions yet.'));
        return;
      }
      for (const s of submissions) {
        const card = el('div', 'card');
        const head = el('div');
        head.appendChild(el('strong', null, s.participantName));
        const badge = el(
          'span',
          `badge ${s.emailStatus === 'sent' ? 'on' : s.emailStatus === 'failed' ? 'off' : 'warn'}`,
          s.emailStatus === 'sent' ? `emailed (${s.emailProvider || ''})` : `email ${s.emailStatus || 'pending'}`
        );
        badge.style.marginLeft = '10px';
        head.appendChild(badge);
        card.appendChild(head);
        card.appendChild(
          el('div', 'meta-line', `${s.projectName} · ${s.projectLocation || '—'} · signed ${fmt(s.signedAt)} · received ${fmt(s.receivedAt)}`)
        );
        card.appendChild(
          el('div', 'meta-line', `Staff: ${s.staffName || '—'} · Code: ${s.assignmentCode || '—'} · ${s.formType === 'client' ? 'Client form + signature page' : 'Standard form'} · Lang: ${s.language}`)
        );
        if (s.emailError) card.appendChild(el('div', 'field-error', `Email error: ${s.emailError}`));

        const actions = el('div', 'list-actions');
        const dl = el('button', 'btn btn-secondary btn-sm', 'Download PDF');
        dl.onclick = () => downloadFile(`/api/admin/submissions/${s.id}/pdf`);
        actions.appendChild(dl);

        if (s.emailStatus !== 'sent') {
          const rs = el('button', 'btn btn-secondary btn-sm', 'Resend email');
          rs.onclick = async () => {
            rs.disabled = true;
            try {
              await api(`/api/admin/submissions/${s.id}/resend`, { method: 'POST' });
              toast('Email sent.');
              loadSubmissions();
            } catch (err) {
              toast(err.message, 5000);
              rs.disabled = false;
            }
          };
          actions.appendChild(rs);
        }

        const del = el('button', 'btn btn-ghost btn-sm danger', 'Delete');
        del.onclick = async () => {
          if (!window.confirm(`Delete the stored submission for ${s.participantName}? The emailed copy is not affected.`)) return;
          await api(`/api/admin/submissions/${s.id}`, { method: 'DELETE' });
          loadSubmissions();
        };
        actions.appendChild(del);

        card.appendChild(actions);
        wrap.appendChild(card);
      }
    } catch (err) {
      wrap.appendChild(el('p', 'field-error', err.message));
    }
  }

  async function downloadFile(url) {
    try {
      const res = await api(url);
      const blob = await res.blob();
      const dispo = res.headers.get('Content-Disposition') || '';
      const match = dispo.match(/filename="([^"]+)"/);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = match ? match[1] : 'narretrieve-consent.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      toast(err.message, 5000);
    }
  }

  /* ---------------- assignment PINs ---------------- */

  async function loadPins() {
    const wrap = $('#pinsList');
    wrap.innerHTML = '';
    try {
      const { pins } = await (await api('/api/admin/pins')).json();
      if (pins.length === 0) {
        wrap.appendChild(el('p', 'admin-note', 'No PIN codes yet.'));
        return;
      }
      for (const p of pins) {
        const expired = p.expiresAt && new Date(p.expiresAt) < new Date();
        const card = el('div', 'card');
        const head = el('div');
        head.appendChild(el('span', 'pin-code', p.code));
        const badge = el('span', `badge ${p.active && !expired ? 'on' : 'off'}`, expired ? 'expired' : p.active ? 'active' : 'inactive');
        badge.style.marginLeft = '12px';
        head.appendChild(badge);
        card.appendChild(head);
        card.appendChild(el('div', 'meta-line', `${p.projectName} · ${p.projectLocation || '—'}${p.clientName ? ' · ' + p.clientName : ''}`));
        card.appendChild(
          el('div', 'meta-line', `Created ${fmt(p.createdAt)} · Used ${p.uses}× · ${p.expiresAt ? 'Expires ' + fmt(p.expiresAt) : 'No expiry'}${p.clientFormId ? ' · Client form attached' : ''}`)
        );
        if (p.notes) card.appendChild(el('div', 'meta-line', `Notes: ${p.notes}`));

        const actions = el('div', 'list-actions');
        const copy = el('button', 'btn btn-secondary btn-sm', 'Copy code');
        copy.onclick = async () => {
          await navigator.clipboard.writeText(p.code).catch(() => {});
          toast(`Copied ${p.code}`);
        };
        actions.appendChild(copy);

        const tgl = el('button', 'btn btn-secondary btn-sm', p.active ? 'Deactivate' : 'Activate');
        tgl.onclick = async () => {
          await api(`/api/admin/pins/${p.id}`, { method: 'PATCH', body: JSON.stringify({ active: !p.active }) });
          loadPins();
        };
        actions.appendChild(tgl);

        const del = el('button', 'btn btn-ghost btn-sm danger', 'Delete');
        del.onclick = async () => {
          if (!window.confirm(`Delete PIN ${p.code}? Field devices that cached it can keep working offline.`)) return;
          await api(`/api/admin/pins/${p.id}`, { method: 'DELETE' });
          loadPins();
        };
        actions.appendChild(del);

        card.appendChild(actions);
        wrap.appendChild(card);
      }
    } catch (err) {
      wrap.appendChild(el('p', 'field-error', err.message));
    }
  }

  async function createPin() {
    const errEl = $('#pinCreateError');
    errEl.hidden = true;
    try {
      const body = {
        projectName: $('#pinProject').value.trim(),
        projectLocation: $('#pinLocation').value.trim(),
        clientName: $('#pinClient').value.trim(),
        notes: $('#pinNotes').value.trim(),
        clientFormId: $('#pinClientForm').value || null,
        expiresAt: $('#pinExpiry').value ? `${$('#pinExpiry').value}T23:59:59Z` : null,
      };
      if (!body.projectName) throw new Error('Project name is required.');
      const { pin } = await (await api('/api/admin/pins', { method: 'POST', body: JSON.stringify(body) })).json();
      toast(`PIN generated: ${pin.code}`, 5000);
      $('#pinProject').value = $('#pinLocation').value = $('#pinClient').value = $('#pinNotes').value = $('#pinExpiry').value = '';
      $('#pinClientForm').value = '';
      loadPins();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  }

  /* ---------------- client forms ---------------- */

  async function loadClientForms() {
    const wrap = $('#clientFormsList');
    const select = $('#pinClientForm');
    wrap.innerHTML = '';
    select.innerHTML = '<option value="">— Narretrieve standard form —</option>';
    try {
      const { clientForms } = await (await api('/api/admin/client-forms')).json();
      for (const f of clientForms) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = `${f.name}${f.clientName ? ' (' + f.clientName + ')' : ''}`;
        select.appendChild(opt);
      }
      if (clientForms.length === 0) {
        wrap.appendChild(el('p', 'admin-note', 'No client forms uploaded yet.'));
        return;
      }
      for (const f of clientForms) {
        const card = el('div', 'card');
        card.appendChild(el('strong', null, f.name));
        card.appendChild(el('div', 'meta-line', `${f.clientName || '—'} · uploaded ${fmt(f.uploadedAt)}`));
        if (f.notes) card.appendChild(el('div', 'meta-line', `Notes: ${f.notes}`));
        const actions = el('div', 'list-actions');
        const dl = el('button', 'btn btn-secondary btn-sm', 'Download');
        dl.onclick = () => downloadFile(`/api/admin/client-forms/${f.id}/pdf`);
        actions.appendChild(dl);
        const del = el('button', 'btn btn-ghost btn-sm danger', 'Delete');
        del.onclick = async () => {
          if (!window.confirm(`Delete "${f.name}"? PINs that used it will fall back to the standard form.`)) return;
          await api(`/api/admin/client-forms/${f.id}`, { method: 'DELETE' });
          loadClientForms();
        };
        actions.appendChild(del);
        card.appendChild(actions);
        wrap.appendChild(card);
      }
    } catch (err) {
      wrap.appendChild(el('p', 'field-error', err.message));
    }
  }

  async function uploadClientForm() {
    const errEl = $('#cfError');
    errEl.hidden = true;
    try {
      const name = $('#cfName').value.trim();
      const file = $('#cfFile').files[0];
      if (!name) throw new Error('Form name is required.');
      if (!file) throw new Error('Choose a PDF file.');
      if (file.size > 15 * 1024 * 1024) throw new Error('PDF is too large (max 15 MB).');
      const pdfBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      await api('/api/admin/client-forms', {
        method: 'POST',
        body: JSON.stringify({
          name,
          clientName: $('#cfClient').value.trim(),
          notes: $('#cfNotes').value.trim(),
          pdfBase64,
        }),
      });
      toast('Client form uploaded.');
      $('#cfName').value = $('#cfClient').value = $('#cfNotes').value = '';
      $('#cfFile').value = '';
      loadClientForms();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  }

  /* ---------------- boot ---------------- */

  document.addEventListener('DOMContentLoaded', () => {
    $('#loginBtn').addEventListener('click', login);
    $('#adminPassword').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') login();
    });
    $('#logoutBtn').addEventListener('click', () => {
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin();
    });
    $('#createPinBtn').addEventListener('click', createPin);
    $('#uploadCfBtn').addEventListener('click', uploadClientForm);
    document.querySelectorAll('.admin-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.admin-tabs button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ['submissions', 'pins', 'clientForms'].forEach((tab) => {
          $(`#tab-${tab}`).hidden = tab !== btn.dataset.tab;
        });
      });
    });

    if (token()) showDash();
    else showLogin();
  });
})();
