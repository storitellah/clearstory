/* Narretrieve Consent — main app controller. */
(function () {
  'use strict';

  const I18N = window.NRT_I18N;
  const DB = window.NRT_DB;
  const t = I18N.t;

  const $ = (sel) => document.querySelector(sel);

  /* ---------------- form state ---------------- */

  function newForm() {
    return {
      id: `nrt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      status: 'draft', // draft → ready → syncing → synced | failed
      lang: I18N.getLang(),
      data: { date: new Date().toISOString().slice(0, 10) },
      consents: {},
      photo: null,
      signature: null,
      staffSignature: null,
      signedAt: null,
      pdfBase64: null,
      formType: 'standard',
      assignment: null, // {code, projectName, clientForm:{id,name}}
    };
  }

  let form = newForm();
  let sigPad, staffSigPad;
  let saveTimer = null;
  let dirty = false;

  function scheduleSave() {
    dirty = true;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 700);
  }

  async function persist() {
    if (!dirty) return;
    dirty = false;
    form.lang = I18N.getLang();
    await DB.saveForm(form);
    if (form.status === 'draft') setStatusChip('draft');
    toast(t('autoSaved'), 1200);
  }

  /* ---------------- field binding ---------------- */

  function bindFields() {
    document.querySelectorAll('[data-field]').forEach((el) => {
      el.addEventListener('input', () => {
        form.data[el.getAttribute('data-field')] = el.value;
        if (el.id === 'age') updateGuardianVisibility();
        scheduleSave();
      });
    });
  }

  function fillFields() {
    document.querySelectorAll('[data-field]').forEach((el) => {
      el.value = form.data[el.getAttribute('data-field')] || '';
    });
    updateGuardianVisibility();
    renderConsents();
    renderPhoto();
    renderAssignmentBanner();
  }

  function updateGuardianVisibility() {
    const age = parseInt(form.data.age, 10);
    const isMinor = !Number.isNaN(age) && age < 18;
    const section = $('#guardianSection');
    section.hidden = !isMinor;
    if (isMinor) section.open = true;
    $('#guardianSignsHint').hidden = !isMinor;
  }

  /* ---------------- consent checkboxes ---------------- */

  function renderConsents() {
    const list = $('#consentList');
    list.innerHTML = '';
    for (const key of I18N.CONSENT_KEYS) {
      const label = document.createElement('label');
      label.className = 'consent-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!form.consents[key];
      cb.setAttribute('data-consent', key);
      cb.addEventListener('change', () => {
        form.consents[key] = cb.checked;
        scheduleSave();
      });
      const span = document.createElement('span');
      span.textContent = t(key);
      if (I18N.REQUIRED_CONSENT_KEYS.includes(key)) {
        const req = document.createElement('em');
        req.className = 'req';
        req.textContent = t('required');
        span.appendChild(document.createTextNode(' '));
        span.appendChild(req);
      }
      label.appendChild(cb);
      label.appendChild(span);
      list.appendChild(label);
    }
  }

  /* ---------------- bio photo ---------------- */

  function renderPhoto() {
    const has = !!form.photo;
    $('#photoPreviewWrap').hidden = !has;
    $('#removePhotoBtn').hidden = !has;
    if (has) $('#photoPreview').src = form.photo;
    $('#takePhotoBtn').textContent = has ? t('retakePhoto') : t('takePhoto');
  }

  function setupPhoto() {
    $('#takePhotoBtn').addEventListener('click', async () => {
      $('#cameraError').hidden = true;
      try {
        const dataUrl = await window.NRT_Camera.openCamera($('#cameraModal'));
        if (dataUrl) {
          form.photo = dataUrl;
          renderPhoto();
          scheduleSave();
        }
      } catch (err) {
        const msg = err && err.code === 'denied' ? t('cameraDenied') : t('cameraUnavailable');
        const el = $('#cameraError');
        el.textContent = msg;
        el.hidden = false;
      }
    });
    $('#uploadPhotoBtn').addEventListener('click', () => $('#photoFileInput').click());
    $('#photoFileInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        form.photo = await window.NRT_Camera.compressImage(file);
        renderPhoto();
        scheduleSave();
      } catch {
        toast(t('cameraUnavailable'));
      }
      e.target.value = '';
    });
    $('#removePhotoBtn').addEventListener('click', () => {
      form.photo = null;
      renderPhoto();
      scheduleSave();
    });
  }

  /* ---------------- signatures ---------------- */

  function setupSignatures() {
    sigPad = new window.NRT_SignaturePad($('#sigParticipant'), () => {
      form.signature = sigPad.isEmpty() ? form.signature : sigPad.toDataURL();
      scheduleSave();
    });
    staffSigPad = new window.NRT_SignaturePad($('#sigStaff'), () => {
      form.staffSignature = staffSigPad.isEmpty() ? form.staffSignature : staffSigPad.toDataURL();
      scheduleSave();
    });
    $('#sigClear').addEventListener('click', () => {
      sigPad.clear();
      form.signature = null;
      scheduleSave();
    });
    $('#sigUndo').addEventListener('click', () => {
      sigPad.undo();
      form.signature = sigPad.isEmpty() ? null : sigPad.toDataURL();
      scheduleSave();
    });
    $('#sigStaffClear').addEventListener('click', () => {
      staffSigPad.clear();
      form.staffSignature = null;
      scheduleSave();
    });
    $('#sigStaffUndo').addEventListener('click', () => {
      staffSigPad.undo();
      form.staffSignature = staffSigPad.isEmpty() ? null : staffSigPad.toDataURL();
      scheduleSave();
    });
  }

  function restoreSignatures() {
    sigPad.clear();
    staffSigPad.clear();
    if (form.signature) sigPad.loadDataURL(form.signature);
    if (form.staffSignature) staffSigPad.loadDataURL(form.staffSignature);
  }

  /* ---------------- assignment codes ---------------- */

  async function applyAssignmentCode() {
    const code = ($('#assignmentCode').value || '').toUpperCase().trim();
    const statusEl = $('#assignmentStatus');
    statusEl.hidden = false;
    if (!code) return;

    let assignment = null;
    let fromCache = false;
    try {
      const res = await fetch(`/api/assignment/${encodeURIComponent(code)}`);
      if (res.ok) {
        assignment = await res.json();
        await DB.cacheAssignment(assignment);
        // Pre-fetch and cache the client form PDF for offline use
        if (assignment.clientForm) {
          try {
            const fres = await fetch(`/api/assignment/${encodeURIComponent(code)}/form`);
            if (fres.ok) {
              const buf = new Uint8Array(await fres.arrayBuffer());
              await DB.cacheClientForm({
                id: assignment.clientForm.id,
                name: assignment.clientForm.name,
                pdfBase64: window.NRT_PDF.bytesToBase64(buf),
              });
            }
          } catch { /* offline later will fall back to cache */ }
        }
      }
    } catch { /* offline — try cache below */ }

    if (!assignment) {
      assignment = await DB.getAssignment(code);
      fromCache = !!assignment;
    }

    if (!assignment) {
      statusEl.textContent = t('codeError');
      statusEl.className = 'field-error';
      return;
    }

    form.assignment = assignment;
    form.data.assignmentCode = assignment.code;
    if (assignment.projectName) form.data.projectName = assignment.projectName;
    if (assignment.projectLocation) form.data.projectLocation = assignment.projectLocation;
    form.formType = assignment.clientForm ? 'client' : 'standard';
    fillFields();
    statusEl.textContent = `${t(fromCache ? 'codeOfflineCached' : 'codeApplied')} — ${assignment.projectName}${assignment.clientName ? ' · ' + assignment.clientName : ''}`;
    statusEl.className = 'hint ok';
    statusEl.hidden = false;
    scheduleSave();
  }

  function renderAssignmentBanner() {
    const banner = $('#clientFormBanner');
    banner.hidden = !(form.assignment && form.assignment.clientForm);
  }

  async function viewClientForm() {
    if (!form.assignment || !form.assignment.clientForm) return;
    const rec = await DB.getClientForm(form.assignment.clientForm.id);
    if (!rec) {
      toast(t('codeError'));
      return;
    }
    const bytes = Uint8Array.from(atob(rec.pdfBase64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'application/pdf' });
    window.open(URL.createObjectURL(blob), '_blank');
  }

  /* ---------------- validation + submit ---------------- */

  function validate() {
    const problems = [];
    const requiredFields = [
      ['projectName', 'projectName'],
      ['date', 'date'],
      ['fullName', 'fullName'],
      ['age', 'age'],
      ['staffName', 'staffName'],
    ];
    const missing = requiredFields
      .filter(([field]) => !String(form.data[field] || '').trim())
      .map(([, key]) => t(key));
    if (missing.length) problems.push(`${t('fillRequired')} ${missing.join(', ')}`);

    const age = parseInt(form.data.age, 10);
    if (!Number.isNaN(age) && age < 18 && !String(form.data.guardianName || '').trim()) {
      problems.push(t('guardianRequired'));
    }

    const missingConsents = I18N.REQUIRED_CONSENT_KEYS.filter((k) => !form.consents[k]);
    if (missingConsents.length) {
      problems.push(`${t('requiredConsents')} ${missingConsents.map((k) => `“${t(k)}”`).join(', ')}`);
    }

    if (!form.signature && sigPad.isEmpty()) {
      problems.push(t('signatureRequired'));
    }
    return problems;
  }

  async function submitForm(e) {
    e.preventDefault();
    const errBox = $('#formErrors');
    const problems = validate();
    if (problems.length) {
      errBox.innerHTML = '';
      for (const p of problems) {
        const div = document.createElement('div');
        div.textContent = p;
        errBox.appendChild(div);
      }
      errBox.hidden = false;
      errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    errBox.hidden = true;

    const submitBtn = $('#submitBtn');
    submitBtn.disabled = true;
    try {
      if (!form.signature) form.signature = sigPad.toDataURL();
      if (!form.staffSignature && !staffSigPad.isEmpty()) form.staffSignature = staffSigPad.toDataURL();
      form.signedAt = new Date().toISOString();
      form.lang = I18N.getLang();
      form.langName = I18N.languages.find((l) => l.code === form.lang)?.name;

      // Build the PDF (client-form addendum when the assignment carries one)
      let pdfBytes;
      if (form.formType === 'client' && form.assignment && form.assignment.clientForm) {
        const cached = await DB.getClientForm(form.assignment.clientForm.id);
        if (cached) {
          pdfBytes = await window.NRT_PDF.generateWithClientForm(form, cached.pdfBase64);
        } else {
          pdfBytes = await window.NRT_PDF.generate(form); // fallback: standard form
          form.formType = 'standard';
        }
      } else {
        pdfBytes = await window.NRT_PDF.generate(form);
      }
      form.pdfBase64 = window.NRT_PDF.bytesToBase64(pdfBytes);
      form.status = 'ready';
      dirty = true;
      await persist();

      setStatusChip('ready');
      if (navigator.onLine) {
        toast(t('statusSyncing'));
        await window.NRT_Sync.syncQueue();
        const updated = await DB.getForm(form.id);
        if (updated && updated.status === 'synced') {
          form = updated;
          setStatusChip('synced');
          toast(t('submittedOnline'), 4000);
        } else {
          toast(t('submittedOffline'), 6000);
        }
      } else {
        toast(t('submittedOffline'), 6000);
      }
      openSavedModal();
      startNewForm(false);
    } finally {
      submitBtn.disabled = false;
    }
  }

  function startNewForm(confirmFirst) {
    if (confirmFirst && form.status === 'draft' && Object.keys(form.data).length > 1) {
      // current draft stays in saved forms; no data is lost
    }
    form = newForm();
    fillFields();
    restoreSignatures();
    $('#assignmentStatus').hidden = true;
    $('#formErrors').hidden = true;
    setStatusChip('draft');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- saved forms drawer ---------------- */

  const STATUS_KEYS = {
    draft: 'statusDraft',
    ready: 'statusReady',
    syncing: 'statusSyncing',
    synced: 'statusSynced',
    failed: 'statusFailed',
  };

  function setStatusChip(status) {
    const chip = $('#formStatusChip');
    chip.className = `status-chip ${status}`;
    chip.textContent = t(STATUS_KEYS[status] || 'statusDraft');
  }

  async function openSavedModal() {
    const list = $('#savedList');
    list.innerHTML = '';
    const forms = await DB.listForms();
    for (const f of forms) {
      const li = document.createElement('li');
      li.className = 'saved-item';

      const info = document.createElement('div');
      info.className = 'saved-info';
      const name = document.createElement('strong');
      name.textContent = f.data.fullName || '(no name)';
      const meta = document.createElement('span');
      meta.textContent = `${f.data.projectName || '—'} · ${f.data.date || ''}`;
      const chip = document.createElement('span');
      chip.className = `status-chip ${f.status}`;
      chip.textContent = t(STATUS_KEYS[f.status] || 'statusDraft');
      info.append(name, meta, chip);
      li.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'saved-actions';

      if (f.status === 'draft') {
        const openBtn = document.createElement('button');
        openBtn.className = 'btn btn-secondary btn-sm';
        openBtn.textContent = 'Open';
        openBtn.addEventListener('click', async () => {
          form = f;
          fillFields();
          restoreSignatures();
          setStatusChip(f.status);
          closeModal('#savedModal');
        });
        actions.appendChild(openBtn);
      }

      if (f.pdfBase64) {
        const dl = document.createElement('button');
        dl.className = 'btn btn-secondary btn-sm';
        dl.textContent = t('download');
        dl.addEventListener('click', () => downloadPdf(f));
        actions.appendChild(dl);

        const sh = document.createElement('button');
        sh.className = 'btn btn-secondary btn-sm';
        sh.textContent = t('share');
        sh.addEventListener('click', () => sharePdf(f));
        actions.appendChild(sh);
      }

      const del = document.createElement('button');
      del.className = 'btn btn-ghost btn-sm danger';
      del.textContent = t('delete');
      del.addEventListener('click', async () => {
        if (!window.confirm(t('deleteConfirm'))) return;
        await DB.deleteForm(f.id);
        if (form.id === f.id) startNewForm(false);
        openSavedModal();
      });
      actions.appendChild(del);

      li.appendChild(actions);
      list.appendChild(li);
    }
    $('#savedModal').hidden = false;
  }

  function pdfBlob(f) {
    const bytes = Uint8Array.from(atob(f.pdfBase64), (c) => c.charCodeAt(0));
    return new Blob([bytes], { type: 'application/pdf' });
  }

  function downloadPdf(f) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(pdfBlob(f));
    a.download = window.NRT_PDF.filename(f);
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function sharePdf(f) {
    const file = new File([pdfBlob(f)], window.NRT_PDF.filename(f), { type: 'application/pdf' });
    // Web Share API level 2 → native share sheet (AirDrop on Apple devices,
    // Nearby/Quick Share + Bluetooth targets on Android, where supported).
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'Narretrieve Consent Form',
          text: `Consent form — ${f.data.fullName || ''}`,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return; // user cancelled
      }
    }
    downloadPdf(f);
    toast(t('shareUnsupported'), 6000);
  }

  /* ---------------- PIN lock ---------------- */

  const Pin = window.NRT_PinLock;

  function showLock() {
    if (!Pin.isSet()) return;
    $('#lockScreen').hidden = false;
    $('#lockInput').value = '';
    setTimeout(() => $('#lockInput').focus(), 50);
  }

  function setupLock() {
    const tryUnlock = async () => {
      const val = $('#lockInput').value;
      if (await Pin.verify(val)) {
        $('#lockScreen').hidden = true;
        $('#lockError').hidden = true;
      } else {
        $('#lockError').hidden = false;
        $('#lockInput').value = '';
      }
    };
    $('#lockSubmit').addEventListener('click', tryUnlock);
    $('#lockInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') tryUnlock();
    });
    $('#lockInput').addEventListener('input', () => {
      if ($('#lockInput').value.length === 4) tryUnlock();
    });
    Pin.watchIdle(showLock);
    showLock();
  }

  function setupPinModal() {
    const openPinModal = () => {
      const isSet = Pin.isSet();
      $('#pinCurrentWrap').hidden = !isSet;
      $('#pinRemove').hidden = !isSet;
      $('#pinSave').textContent = t(isSet ? 'lockChange' : 'lockEnable');
      $('#pinError').hidden = true;
      $('#pinCurrent').value = $('#pinNew').value = $('#pinConfirm').value = '';
      $('#pinModal').hidden = false;
      closeMenu();
    };
    $('#menuPin').addEventListener('click', openPinModal);
    $('#pinClose').addEventListener('click', () => closeModal('#pinModal'));

    const fail = (msg) => {
      const el = $('#pinError');
      el.textContent = msg;
      el.hidden = false;
    };

    $('#pinSave').addEventListener('click', async () => {
      if (Pin.isSet() && !(await Pin.verify($('#pinCurrent').value))) return fail(t('lockWrong'));
      const a = $('#pinNew').value;
      const b = $('#pinConfirm').value;
      if (!/^\d{4}$/.test(a)) return fail(t('lockSet'));
      if (a !== b) return fail(t('lockMismatch'));
      await Pin.setPin(a);
      closeModal('#pinModal');
      toast(t('lockTitle') + ' ✓');
    });

    $('#pinRemove').addEventListener('click', async () => {
      if (!(await Pin.verify($('#pinCurrent').value))) return fail(t('lockWrong'));
      Pin.removePin();
      closeModal('#pinModal');
    });
  }

  /* ---------------- chrome (menu, net status, toast) ---------------- */

  function closeModal(sel) {
    $(sel).hidden = true;
  }

  function closeMenu() {
    $('#menu').hidden = true;
  }

  function setupChrome() {
    $('#menuBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      $('#menu').hidden = !$('#menu').hidden;
    });
    document.addEventListener('click', (e) => {
      if (!$('#menu').contains(e.target) && e.target !== $('#menuBtn')) closeMenu();
    });
    $('#menuNewForm').addEventListener('click', () => {
      startNewForm(true);
      closeMenu();
    });
    $('#menuSaved').addEventListener('click', () => {
      openSavedModal();
      closeMenu();
    });
    $('#savedClose').addEventListener('click', () => closeModal('#savedModal'));

    const langSelect = $('#langSelect');
    for (const { code, name } of I18N.languages) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = name;
      langSelect.appendChild(opt);
    }
    langSelect.value = I18N.getLang();
    langSelect.addEventListener('change', () => {
      I18N.setLang(langSelect.value);
      form.lang = langSelect.value;
      renderConsents();
      renderPhoto();
      setStatusChip(form.status);
      scheduleSave();
    });

    const updateNet = () => {
      const online = navigator.onLine;
      const pill = $('#netStatus');
      pill.textContent = online ? t('online') : t('offline').split('—')[0].trim();
      pill.className = `net-pill ${online ? 'online' : 'offline'}`;
      $('#offlineBanner').hidden = online;
    };
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    document.addEventListener('nrt:langchange', updateNet);
    updateNet();

    document.addEventListener('nrt:formstatus', (e) => {
      if (e.detail.id === form.id) setStatusChip(e.detail.status);
    });

    // Warn-free persistence on tab close: flush pending autosave synchronously-ish
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') persist();
    });
  }

  let toastTimer = null;
  function toast(msg, ms = 2500) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, ms);
  }

  /* ---------------- boot ---------------- */

  async function boot() {
    document.documentElement.lang = I18N.getLang();
    I18N.applyTranslations();
    bindFields();
    setupPhoto();
    setupSignatures();
    setupChrome();
    setupLock();
    setupPinModal();
    renderConsents();

    $('#applyCodeBtn').addEventListener('click', applyAssignmentCode);
    $('#viewClientFormBtn').addEventListener('click', viewClientForm);
    $('#consentForm').addEventListener('submit', submitForm);
    $('#saveDraftBtn').addEventListener('click', () => {
      dirty = true;
      persist();
    });

    fillFields();
    setStatusChip('draft');
    window.NRT_Sync.start();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
