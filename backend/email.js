/**
 * Email delivery for consent form submissions.
 *
 * Primary provider: Resend  (RESEND_API_KEY)
 * Fallback provider: SendGrid (SENDGRID_API_KEY)
 *
 * Keys live only in backend/.env — they are never shipped to the frontend.
 */

const SUBMISSION_EMAIL = process.env.SUBMISSION_EMAIL || 'hello@narretrieve.com';
const SENDER_EMAIL = process.env.SENDER_EMAIL || 'onboarding@resend.dev';
const SENDER_NAME = process.env.SENDER_NAME || 'Narretrieve Consent';

function buildSubject(meta) {
  return `Narretrieve Consent Form - ${meta.participantName} - ${meta.projectName} - ${meta.date}`;
}

function buildBody(meta) {
  const lines = [
    'A consent form has been submitted via the Narretrieve Consent app.',
    '',
    `Participant:      ${meta.participantName}`,
    `Project:          ${meta.projectName}`,
    `Location:         ${meta.projectLocation || '-'}`,
    `Date:             ${meta.date}`,
    `Signed at:        ${meta.signedAt}`,
    `Language:         ${meta.language || 'en'}`,
    `Collected by:     ${meta.staffName || '-'}`,
    `Assignment code:  ${meta.assignmentCode || '-'}`,
    `Form type:        ${meta.formType === 'client' ? 'Client-supplied form + signature page' : 'Narretrieve standard consent form'}`,
    `Submission ID:    ${meta.id}`,
    '',
    'The signed PDF is attached.',
    '',
    '— Narretrieve Consent app',
    'STORIES FOR A BETTER WORLD',
  ];
  return lines.join('\n');
}

async function sendViaResend(meta, pdfBase64, filename) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${SENDER_NAME} <${SENDER_EMAIL}>`,
      to: [SUBMISSION_EMAIL],
      subject: buildSubject(meta),
      text: buildBody(meta),
      attachments: [{ filename, content: pdfBase64 }],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Resend ${res.status}: ${detail.slice(0, 300)}`);
  }
  return 'resend';
}

async function sendViaSendGrid(meta, pdfBase64, filename) {
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: SUBMISSION_EMAIL }] }],
      from: { email: SENDER_EMAIL, name: SENDER_NAME },
      subject: buildSubject(meta),
      content: [{ type: 'text/plain', value: buildBody(meta) }],
      attachments: [
        {
          content: pdfBase64,
          filename,
          type: 'application/pdf',
          disposition: 'attachment',
        },
      ],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`SendGrid ${res.status}: ${detail.slice(0, 300)}`);
  }
  return 'sendgrid';
}

/**
 * Send a submission email with the consent PDF attached.
 * Tries Resend first, then SendGrid. Throws if no provider is configured
 * or all configured providers fail.
 */
async function sendSubmissionEmail(meta, pdfBase64, filename) {
  const errors = [];
  if (process.env.RESEND_API_KEY) {
    try {
      return await sendViaResend(meta, pdfBase64, filename);
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (process.env.SENDGRID_API_KEY) {
    try {
      return await sendViaSendGrid(meta, pdfBase64, filename);
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (errors.length === 0) {
    throw new Error('No email provider configured. Set RESEND_API_KEY or SENDGRID_API_KEY in backend/.env');
  }
  throw new Error(errors.join(' | '));
}

module.exports = { sendSubmissionEmail, SUBMISSION_EMAIL };
