/* Narretrieve Consent — PDF generation (pdf-lib, vendored for offline use).
 *
 * Two outputs:
 *   generate(form)          → branded one-page A4 consent form
 *   generateWithClientForm  → client-supplied PDF + appended signature page
 *
 * Brand: coral #CF7752, ink #231F20, navy #172A36, paper #F8F8F8.
 */
(function () {
  'use strict';

  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;

  const CORAL = rgb(207 / 255, 119 / 255, 82 / 255);
  const INK = rgb(35 / 255, 31 / 255, 32 / 255);
  const NAVY = rgb(23 / 255, 42 / 255, 54 / 255);
  const PAPER = rgb(248 / 255, 248 / 255, 248 / 255);
  const GREY = rgb(0.45, 0.44, 0.44);
  const LINE = rgb(0.82, 0.8, 0.79);

  const A4 = { w: 595.28, h: 841.89 };
  const M = 40; // page margin

  /* Standard fonts use WinAnsi encoding — swap or strip anything outside it. */
  function enc(text) {
    if (!text) return '';
    return String(text)
      .replace(/[‘’‚]/g, "'")
      .replace(/[“”„]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/…/g, '...')
      .replace(/[   ]/g, ' ')
      .replace(/[^\x20-\x7E¡-ÿ]/g, '?');
  }

  function wrap(font, text, size, maxWidth) {
    const words = enc(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const probe = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(probe, size) <= maxWidth) {
        line = probe;
      } else {
        if (line) lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fmtDateTime(iso, lang) {
    try {
      return new Date(iso).toLocaleString(
        lang === 'sw' ? 'sw-KE' : lang === 'fr' ? 'fr-FR' : 'en-GB',
        { dateStyle: 'medium', timeStyle: 'short' }
      );
    } catch {
      return iso;
    }
  }

  function dataUrlToBytes(dataUrl) {
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function embedImage(doc, dataUrl) {
    if (!dataUrl) return null;
    const bytes = dataUrlToBytes(dataUrl);
    if (dataUrl.startsWith('data:image/png')) return doc.embedPng(bytes);
    return doc.embedJpg(bytes);
  }

  /* ------------------------------------------------------------------ */

  function drawHeader(page, fonts, t) {
    const { bold, regular } = fonts;
    let y = A4.h - M;

    page.drawRectangle({ x: 0, y: 0, width: A4.w, height: A4.h, color: PAPER });

    // Wordmark lockup (text wordmark only, per brand direction)
    page.drawText('NARRETRIEVE', { x: M, y: y - 16, size: 21, font: bold, color: CORAL });
    page.drawText(enc(t('tagline')), {
      x: M,
      y: y - 27,
      size: 6.2,
      font: bold,
      color: NAVY,
      characterSpacing: 1.6,
    });

    // Title block, right-aligned
    const title = enc(t('pdfTitle'));
    const titleW = bold.widthOfTextAtSize(title, 11);
    page.drawText(title, { x: A4.w - M - titleW, y: y - 14, size: 11, font: bold, color: NAVY });
    const contact = 'narretrieve.com  ·  hello@narretrieve.com';
    const contactW = regular.widthOfTextAtSize(contact, 7);
    page.drawText(contact, { x: A4.w - M - contactW, y: y - 26, size: 7, font: regular, color: GREY });

    page.drawRectangle({ x: M, y: y - 38, width: A4.w - 2 * M, height: 1.6, color: CORAL });
    return y - 52;
  }

  function drawSectionLabel(page, fonts, text, y) {
    page.drawText(enc(text).toUpperCase(), {
      x: M,
      y,
      size: 7,
      font: fonts.bold,
      color: CORAL,
      characterSpacing: 1.1,
    });
    return y - 12;
  }

  function drawKV(page, fonts, label, value, x, y, labelW, maxW) {
    page.drawText(enc(label), { x, y, size: 7, font: fonts.regular, color: GREY });
    const lines = wrap(fonts.bold, value || '-', 8, maxW - labelW);
    let yy = y;
    for (const line of lines.slice(0, 2)) {
      page.drawText(line, { x: x + labelW, y: yy, size: 8, font: fonts.bold, color: INK });
      yy -= 10;
    }
    return Math.min(yy, y - 10);
  }

  /** Label above value (used for the three-across project row). Returns new y. */
  function drawStacked(page, fonts, label, value, x, y, maxW) {
    page.drawText(enc(label), { x, y, size: 6.5, font: fonts.regular, color: GREY });
    const lines = wrap(fonts.bold, value || '-', 8.5, maxW);
    let yy = y - 10;
    for (const line of lines.slice(0, 2)) {
      page.drawText(line, { x, y: yy, size: 8.5, font: fonts.bold, color: INK });
      yy -= 10;
    }
    return yy;
  }

  function drawFooter(page, fonts, t, pageNum, pageCount) {
    const { regular, bold } = fonts;
    page.drawRectangle({ x: M, y: 46, width: A4.w - 2 * M, height: 0.8, color: LINE });
    page.drawText('Narretrieve Productions Ltd  ·  Tree Lane, Langata District, Nairobi, Kenya  ·  P.O. Box 59127 - 00100', {
      x: M,
      y: 36,
      size: 6.2,
      font: regular,
      color: GREY,
    });
    page.drawText('hello@narretrieve.com  ·  narretrieve.com', {
      x: M,
      y: 27,
      size: 6.2,
      font: regular,
      color: GREY,
    });
    page.drawText(enc(t('tagline')), { x: M, y: 18, size: 6.2, font: bold, color: CORAL, characterSpacing: 1 });
    if (pageCount > 1) {
      const label = `${enc(t('pdfPage'))} ${pageNum}/${pageCount}`;
      const w = regular.widthOfTextAtSize(label, 6.5);
      page.drawText(label, { x: A4.w - M - w, y: 27, size: 6.5, font: regular, color: GREY });
    }
  }

  /** Draw participant details + photo. Returns new y. */
  async function drawParticipant(doc, page, fonts, t, form, y) {
    const d = form.data;
    const photoBoxW = 86;
    const photoBoxH = 104;
    const photoX = A4.w - M - photoBoxW;
    const photoY = y - photoBoxH + 8;

    // Photo box
    page.drawRectangle({
      x: photoX, y: photoY, width: photoBoxW, height: photoBoxH,
      borderColor: LINE, borderWidth: 1, color: rgb(1, 1, 1),
    });
    if (form.photo) {
      try {
        const img = await embedImage(doc, form.photo);
        const scale = Math.min((photoBoxW - 6) / img.width, (photoBoxH - 6) / img.height);
        const iw = img.width * scale;
        const ih = img.height * scale;
        page.drawImage(img, {
          x: photoX + (photoBoxW - iw) / 2,
          y: photoY + (photoBoxH - ih) / 2,
          width: iw,
          height: ih,
        });
      } catch { /* leave the empty box on a bad image */ }
    }

    const colW = (A4.w - 2 * M - photoBoxW - 16) / 2;
    const labelW = 62;
    const rows = [
      [t('fullName'), d.fullName, t('age'), d.age],
      [t('phone'), d.phone, t('email'), d.email],
      [t('idNumber').replace(/\s*\(.*\)/, ''), d.idNumber, t('organization').replace(/\s*\(.*\)/, ''), d.organization],
      [t('role'), d.role, t('language'), form.langName || form.lang],
    ];
    let yy = y;
    for (const [l1, v1, l2, v2] of rows) {
      const y1 = drawKV(page, fonts, l1, v1, M, yy, labelW, colW);
      const y2 = drawKV(page, fonts, l2, v2, M + colW + 8, yy, labelW, colW);
      yy = Math.min(y1, y2) - 3;
    }
    if (d.guardianName) {
      const y1 = drawKV(page, fonts, t('guardianName'), d.guardianName, M, yy, labelW, colW);
      const y2 = drawKV(page, fonts, t('guardianPhone'), d.guardianPhone, M + colW + 8, yy, labelW, colW);
      yy = Math.min(y1, y2) - 3;
      yy = drawKV(page, fonts, t('guardianRelation'), d.guardianRelation, M, yy, labelW, colW) - 3;
    }
    return Math.min(yy, photoY - 8);
  }

  function drawConsentGrid(page, fonts, t, consents, y) {
    const keys = window.NRT_I18N.CONSENT_KEYS;
    const colW = (A4.w - 2 * M - 12) / 2;
    const perCol = Math.ceil(keys.length / 2);
    let maxDrop = 0;
    keys.forEach((key, i) => {
      const col = i < perCol ? 0 : 1;
      const row = i % perCol;
      const x = M + col * (colW + 12);
      // rows are 16pt tall; wrapped labels use two 7pt lines inside that
      const yy = y - row * 16;
      const given = !!consents[key];
      // checkbox
      page.drawRectangle({
        x, y: yy - 2, width: 8, height: 8,
        borderColor: given ? CORAL : LINE, borderWidth: 1,
        color: given ? CORAL : rgb(1, 1, 1),
      });
      if (given) {
        page.drawText('X', { x: x + 1.8, y: yy - 0.5, size: 6.5, font: fonts.bold, color: PAPER });
      }
      const lines = wrap(fonts.regular, t(key), 7, colW - 14);
      page.drawText(lines[0] || '', { x: x + 12, y: yy + 1, size: 7, font: fonts.regular, color: INK });
      if (lines[1]) {
        page.drawText(lines.slice(1).join(' ').slice(0, 90), {
          x: x + 12, y: yy - 7, size: 7, font: fonts.regular, color: INK,
        });
      }
      maxDrop = Math.max(maxDrop, (row + 1) * 16);
    });
    return y - maxDrop - 6;
  }

  function drawLegal(page, fonts, t, y) {
    let yy = drawSectionLabel(page, fonts, t('legalTitle'), y);
    const lines = wrap(fonts.regular, t('legalText'), 6.4, A4.w - 2 * M);
    for (const line of lines) {
      page.drawText(line, { x: M, y: yy, size: 6.4, font: fonts.regular, color: GREY });
      yy -= 8;
    }
    return yy - 4;
  }

  async function drawSignatures(doc, page, fonts, t, form, y) {
    const colW = (A4.w - 2 * M - 20) / 2;
    const sigH = 44;
    const baseline = y - sigH;

    async function block(x, sigDataUrl, label, nameLine, extraLine) {
      if (sigDataUrl) {
        try {
          const img = await embedImage(doc, sigDataUrl);
          const scale = Math.min(colW / img.width, sigH / img.height, 1);
          page.drawImage(img, {
            x: x + 4,
            y: baseline + 4,
            width: img.width * scale,
            height: img.height * scale,
          });
        } catch { /* missing image leaves the line blank */ }
      }
      page.drawRectangle({ x, y: baseline, width: colW, height: 0.9, color: INK });
      page.drawText(enc(label).toUpperCase(), {
        x, y: baseline - 9, size: 6.3, font: fonts.bold, color: CORAL, characterSpacing: 0.8,
      });
      if (nameLine) {
        page.drawText(enc(nameLine), { x, y: baseline - 19, size: 7.5, font: fonts.bold, color: INK });
      }
      if (extraLine) {
        page.drawText(enc(extraLine), { x, y: baseline - 28, size: 6.5, font: fonts.regular, color: GREY });
      }
    }

    const signedLabel = `${t('pdfSignedAt')}: ${fmtDateTime(form.signedAt, form.lang)}`;
    const signerName = form.data.guardianName
      ? `${form.data.fullName}  ·  ${form.data.guardianName} (${form.data.guardianRelation || 'guardian'})`
      : form.data.fullName;
    await block(M, form.signature, t('participantSignature'), signerName, signedLabel);
    await block(
      M + colW + 20,
      form.staffSignature,
      t('staffName'),
      form.data.staffName || '-',
      form.data.assignmentCode ? `${t('assignmentCode')}: ${form.data.assignmentCode}` : ''
    );
    return baseline - 36;
  }

  /* ------------------------------------------------------------------ */

  /** Build the standard one-page Narretrieve consent PDF. */
  async function generate(form) {
    const t = (k) => window.NRT_I18N.t(k, form.lang);
    const doc = await PDFDocument.create();
    doc.setTitle(`Narretrieve Consent - ${form.data.fullName}`);
    doc.setAuthor('Narretrieve Productions Ltd');
    doc.setCreator('Narretrieve Consent app');

    const fonts = {
      regular: await doc.embedFont(StandardFonts.Helvetica),
      bold: await doc.embedFont(StandardFonts.HelveticaBold),
    };
    const page = doc.addPage([A4.w, A4.h]);

    let y = drawHeader(page, fonts, t);

    // Project row
    y = drawSectionLabel(page, fonts, t('secProject'), y);
    const thirds = (A4.w - 2 * M - 24) / 3;
    const y1 = drawStacked(page, fonts, t('projectName'), form.data.projectName, M, y, thirds);
    const y2 = drawStacked(page, fonts, t('projectLocation'), form.data.projectLocation, M + thirds + 12, y, thirds);
    const y3 = drawStacked(page, fonts, t('date'), form.data.date, M + 2 * (thirds + 12), y, thirds);
    y = Math.min(y1, y2, y3) - 8;

    y = drawSectionLabel(page, fonts, t('secParticipant'), y);
    y = await drawParticipant(doc, page, fonts, t, form, y);
    y -= 4;

    y = drawSectionLabel(page, fonts, t('pdfConsent'), y);
    y = drawConsentGrid(page, fonts, t, form.consents, y);

    y = drawLegal(page, fonts, t, y);

    if (form.data.notes) {
      y = drawSectionLabel(page, fonts, t('secNotes'), y);
      const noteLines = wrap(fonts.regular, form.data.notes, 6.8, A4.w - 2 * M).slice(0, 3);
      for (const line of noteLines) {
        page.drawText(line, { x: M, y, size: 6.8, font: fonts.regular, color: INK });
        y -= 8.5;
      }
      y -= 4;
    }

    await drawSignatures(doc, page, fonts, t, form, Math.max(y, 150));
    drawFooter(page, fonts, t, 1, 1);

    return doc.save();
  }

  /**
   * Load the client's own consent form PDF and append a Narretrieve
   * signature page carrying the participant details, consents, photo,
   * signature, and timestamp.
   */
  async function generateWithClientForm(form, clientPdfBase64) {
    const t = (k) => window.NRT_I18N.t(k, form.lang);
    const doc = await PDFDocument.load(dataUrlToBytes(`data:application/pdf;base64,${clientPdfBase64}`), {
      ignoreEncryption: true,
    });
    doc.setTitle(`Consent (client form) - ${form.data.fullName}`);

    const fonts = {
      regular: await doc.embedFont(StandardFonts.Helvetica),
      bold: await doc.embedFont(StandardFonts.HelveticaBold),
    };
    const page = doc.addPage([A4.w, A4.h]);

    let y = drawHeader(page, fonts, t);

    // Retitle the appended page
    page.drawRectangle({ x: M, y: y + 6, width: A4.w - 2 * M, height: 14, color: PAPER });
    page.drawText(enc(t('pdfAddendumTitle')), { x: M, y: y + 9, size: 9.5, font: fonts.bold, color: NAVY });
    y -= 8;

    const noteLines = wrap(fonts.regular, t('pdfAddendumNote'), 7, A4.w - 2 * M);
    for (const line of noteLines) {
      page.drawText(line, { x: M, y, size: 7, font: fonts.regular, color: GREY });
      y -= 9;
    }
    y -= 6;

    y = drawSectionLabel(page, fonts, t('secProject'), y);
    const thirds = (A4.w - 2 * M - 24) / 3;
    const ya = drawStacked(page, fonts, t('projectName'), form.data.projectName, M, y, thirds);
    const yb = drawStacked(page, fonts, t('projectLocation'), form.data.projectLocation, M + thirds + 12, y, thirds);
    const yc = drawStacked(page, fonts, t('date'), form.data.date, M + 2 * (thirds + 12), y, thirds);
    y = Math.min(ya, yb, yc) - 8;

    y = drawSectionLabel(page, fonts, t('secParticipant'), y);
    y = await drawParticipant(doc, page, fonts, t, form, y);
    y -= 4;

    y = drawSectionLabel(page, fonts, t('pdfConsent'), y);
    y = drawConsentGrid(page, fonts, t, form.consents, y);

    await drawSignatures(doc, page, fonts, t, form, Math.max(y - 8, 150));

    // Page numbers across the whole combined document
    const pages = doc.getPages();
    pages.forEach((p, i) => {
      if (p === page) {
        drawFooter(p, fonts, t, i + 1, pages.length);
      } else {
        const label = `${enc(t('pdfPage'))} ${i + 1}/${pages.length}`;
        const w = fonts.regular.widthOfTextAtSize(label, 6.5);
        p.drawText(label, {
          x: p.getWidth() - 36 - w, y: 18, size: 6.5, font: fonts.regular, color: GREY,
        });
      }
    });

    return doc.save();
  }

  function bytesToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function filename(form) {
    const safe = (s) => (s || '').replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '-') || 'form';
    return `Narretrieve-Consent-${safe(form.data.fullName)}-${safe(form.data.date)}.pdf`;
  }

  window.NRT_PDF = { generate, generateWithClientForm, bytesToBase64, filename };
})();
