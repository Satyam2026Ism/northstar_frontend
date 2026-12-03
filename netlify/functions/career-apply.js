import Busboy from 'busboy';
import {
  createSmtpTransporter,
  escapeHtml,
  getSmtpConfig,
  isValidEmail,
  jsonResponse,
  stripHeaderNewlines,
} from '../lib/mailer.js';

const MAX_RESUME_BYTES = 4 * 1024 * 1024; // 4 MB keeps multipart payload safely under Netlify's 6 MB limit
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const DEFAULT_RECIPIENT = 'career@northstar.in';
const DEFAULT_CC = 'hr@northstar.in';

const FIELD_ROWS = [
  ['fullName', 'Full Name'],
  ['mobileNumber', 'Mobile Number'],
  ['emailAddress', 'Email Address'],
  ['currentLocation', 'Current Location'],
  ['positionAppliedFor', 'Position Applied For'],
  ['department', 'Department'],
  ['totalExperience', 'Total Experience'],
  ['currentCompany', 'Current / Previous Company'],
  ['currentCtc', 'Current CTC (LPA)'],
  ['expectedCtc', 'Expected CTC (LPA)'],
  ['noticePeriod', 'Notice Period'],
];

function getFileExtension(filename) {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

/**
 * Parses a multipart/form-data Request body using Busboy with strict file size limits.
 */
function parseMultipartForm(buffer, contentType) {
  return new Promise((resolve, reject) => {
    const fields = {};
    let resume = null;
    let fileTooLarge = false;

    const busboy = Busboy({
      headers: { 'content-type': contentType },
      limits: { fileSize: MAX_RESUME_BYTES, files: 1, fields: 30 },
    });

    busboy.on('field', (name, value) => {
      fields[name] = typeof value === 'string' ? value.trim() : '';
    });

    busboy.on('file', (fieldName, stream, info) => {
      if (fieldName !== 'resume') {
        stream.resume();
        return;
      }

      const chunks = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('limit', () => {
        fileTooLarge = true;
      });
      stream.on('end', () => {
        if (!fileTooLarge && info.filename) {
          resume = {
            filename: info.filename,
            mimeType: info.mimeType || 'application/octet-stream',
            buffer: Buffer.concat(chunks),
          };
        }
      });
    });

    busboy.on('error', reject);
    busboy.on('finish', () => {
      if (fileTooLarge) {
        const err = new Error('Resume file size must be 4 MB or less.');
        err.statusCode = 413;
        reject(err);
        return;
      }
      resolve({ fields, resume });
    });

    busboy.end(buffer);
  });
}

/**
 * Builds plain-text and HTML email bodies from validated application fields.
 */
function buildEmailContent(fields, resumeFilename) {
  const textLines = ['New Career Application — Northstar Homes', ''];
  const htmlRows = [];

  for (const [key, label] of FIELD_ROWS) {
    const val = fields[key] || '—';
    textLines.push(`${label}: ${val}`);
    htmlRows.push(
      `<tr>` +
        `<td style="padding:10px 14px;border-bottom:1px solid #D8E6F2;font-weight:600;color:#07294A;width:220px;vertical-align:top;">${escapeHtml(label)}</td>` +
        `<td style="padding:10px 14px;border-bottom:1px solid #D8E6F2;color:#334155;">${escapeHtml(val)}</td>` +
      `</tr>`
    );
  }

  const message = fields.message || '—';
  textLines.push(`Why Northstar / Message: ${message}`);
  textLines.push(`Resume Attached: ${resumeFilename}`);

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#F8F6F2;padding:24px;color:#07294A;">
      <div style="max-width:680px;margin:0 auto;background:#FFFFFF;border:1px solid #D8E6F2;border-radius:10px;overflow:hidden;">
        <div style="background:#07294A;color:#FFFFFF;padding:20px 24px;">
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#4FA3E3;">Northstar Homes · Careers</p>
          <h2 style="margin:6px 0 0;font-size:20px;font-weight:600;">New Job Application: ${escapeHtml(fields.positionAppliedFor)}</h2>
        </div>
        <div style="padding:20px 24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            ${htmlRows.join('')}
          </table>
          <div style="margin-top:20px;padding:14px;background:#EEF5FB;border-radius:8px;border:1px solid #D8E6F2;">
            <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#0B6FB5;">Why Northstar / Candidate Note</p>
            <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;white-space:pre-wrap;">${escapeHtml(message)}</p>
          </div>
          <p style="margin:18px 0 0;font-size:12px;color:#4F6378;">
            Attached Resume: <strong>${escapeHtml(resumeFilename)}</strong>
          </p>
        </div>
      </div>
    </div>
  `;

  return { text: textLines.join('\n'), html };
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method Not Allowed' });
  }

  const contentType = req.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return jsonResponse(400, { error: 'Expected multipart/form-data submission.' });
  }

  let parsed;
  try {
    const rawBuffer = Buffer.from(await req.arrayBuffer());
    parsed = await parseMultipartForm(rawBuffer, contentType);
  } catch (err) {
    return jsonResponse(err.statusCode || 400, {
      error: err.message || 'Unable to read form submission.',
    });
  }

  const { fields, resume } = parsed;
  const requiredFields = [
    ['fullName', 'Full Name'],
    ['mobileNumber', 'Mobile Number'],
    ['emailAddress', 'Email Address'],
    ['currentLocation', 'Current Location'],
    ['positionAppliedFor', 'Position Applied For'],
    ['department', 'Department'],
    ['totalExperience', 'Total Experience'],
  ];

  for (const [key, label] of requiredFields) {
    if (!fields[key]) {
      return jsonResponse(400, { error: `${label} is required.` });
    }
  }

  if (!isValidEmail(fields.emailAddress)) {
    return jsonResponse(400, { error: 'Please provide a valid email address.' });
  }

  if (fields.consent !== 'true' && fields.consent !== 'on') {
    return jsonResponse(400, { error: 'Recruitment consent is required.' });
  }

  if (!resume || !resume.buffer?.length) {
    return jsonResponse(400, { error: 'Please attach your Resume / CV (PDF, DOC, or DOCX).' });
  }

  const ext = getFileExtension(resume.filename);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return jsonResponse(400, { error: 'Only PDF, DOC, or DOCX resume files are accepted.' });
  }

  const smtpConfig = getSmtpConfig();
  if (!smtpConfig) {
    return jsonResponse(500, {
      error: 'Email delivery is not configured yet. Please set SMTP_USER and SMTP_PASS in Netlify environment variables.',
    });
  }

  const recipient = process.env.CAREER_RECIPIENT_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const ccRecipient = process.env.CAREER_CC_EMAIL !== undefined
    ? process.env.CAREER_CC_EMAIL.trim()
    : DEFAULT_CC;
  const transporter = createSmtpTransporter(smtpConfig);

  const safeName = stripHeaderNewlines(fields.fullName);
  const safePosition = stripHeaderNewlines(fields.positionAppliedFor);
  const safeEmail = stripHeaderNewlines(fields.emailAddress);
  const { text, html } = buildEmailContent(fields, resume.filename);

  try {
    await transporter.sendMail({
      from: `"Northstar Homes Careers" <${smtpConfig.user}>`,
      to: recipient,
      ...(ccRecipient ? { cc: ccRecipient } : {}),
      replyTo: `${safeName} <${safeEmail}>`,
      subject: `Career Application: ${safePosition} — ${safeName}`,
      text,
      html,
      attachments: [
        {
          filename: resume.filename,
          content: resume.buffer,
          contentType: resume.mimeType,
        },
      ],
    });

    return jsonResponse(200, {
      success: true,
      message: 'Application sent successfully.',
    });
  } catch (err) {
    console.error('Career application email send failed:', err?.message || err);
    return jsonResponse(502, {
      error: 'Failed to send application email. Please verify SMTP settings or try again shortly.',
    });
  }
};
