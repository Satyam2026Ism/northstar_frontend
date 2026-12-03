import {
  createSmtpTransporter,
  escapeHtml,
  getSmtpConfig,
  isValidEmail,
  jsonResponse,
  stripHeaderNewlines,
} from '../lib/mailer.js';

const VENDOR_TYPE_RECIPIENTS = {
  Vendor: 'Procure@northstar.in',
  Contractor: 'Qs@northstar.in',
};

const ROUTE_CONFIGS = {
  general: {
    label: 'General Enquiry',
    to: 'Admin@northstar.in',
    cc: 'marketing@northstar.in',
    fields: [
      ['name', 'Name'],
      ['mobile', 'Mobile'],
      ['email', 'Email'],
      ['remarks', 'Remarks'],
    ],
  },
  'channel-partner': {
    label: 'Channel Partner Registration',
    to: 'CBO@northstar.in',
    cc: 'marketing@northstar.in',
    fields: [
      ['name', 'Name'],
      ['mobile', 'Mobile'],
      ['email', 'Email'],
      ['rera', 'RERA Reg No.'],
      ['remarks', 'Remark'],
    ],
  },
  'land-owner': {
    label: 'Land Owner / Joint Development',
    to: 'md@northstar.in',
    cc: 'cbo@northstar.in',
    fields: [
      ['name', 'Name'],
      ['mobile', 'Mobile'],
      ['email', 'Email'],
      ['location', 'Location'],
      ['remarks', 'Remark'],
    ],
  },
  vendor: {
    label: 'Vendor / Contractor Enquiry',
    fields: [
      ['enquiryType', 'Vendor / Contractor'],
      ['name', 'Name'],
      ['mobile', 'Mobile'],
      ['email', 'Email'],
      ['remarks', 'Remark'],
    ],
  },
};

function resolveRecipients(type, payload) {
  const cfg = ROUTE_CONFIGS[type];
  if (!cfg) return null;

  if (type === 'vendor') {
    const selectedType = String(payload.enquiryType ?? '').trim();
    const to = VENDOR_TYPE_RECIPIENTS[selectedType];
    if (!to) {
      return { error: 'Please select Vendor or Contractor.' };
    }
    return { label: `${selectedType} Enquiry`, to, cc: undefined };
  }

  return { label: cfg.label, to: cfg.to, cc: cfg.cc };
}

function buildContactEmailContent(label, fields, payload) {
  const textLines = [`${label} — Northstar Homes`, ''];
  const htmlRows = [];

  for (const [key, fieldLabel] of fields) {
    if (key === 'remarks') continue;
    const val = String(payload[key] ?? '').trim() || '—';
    textLines.push(`${fieldLabel}: ${val}`);
    htmlRows.push(
      `<tr>` +
        `<td style="padding:10px 14px;border-bottom:1px solid #D8E6F2;font-weight:600;color:#07294A;width:200px;vertical-align:top;">${escapeHtml(fieldLabel)}</td>` +
        `<td style="padding:10px 14px;border-bottom:1px solid #D8E6F2;color:#334155;">${escapeHtml(val)}</td>` +
      `</tr>`
    );
  }

  const remarks = String(payload.remarks ?? '').trim() || '—';
  const remarksLabel = fields.find(([k]) => k === 'remarks')?.[1] || 'Remarks';
  textLines.push(`${remarksLabel}: ${remarks}`);

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#F8F6F2;padding:24px;color:#07294A;">
      <div style="max-width:680px;margin:0 auto;background:#FFFFFF;border:1px solid #D8E6F2;border-radius:10px;overflow:hidden;">
        <div style="background:#07294A;color:#FFFFFF;padding:20px 24px;">
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#4FA3E3;">Northstar Homes · Contact Us</p>
          <h2 style="margin:6px 0 0;font-size:20px;font-weight:600;">${escapeHtml(label)}</h2>
        </div>
        <div style="padding:20px 24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            ${htmlRows.join('')}
          </table>
          <div style="margin-top:20px;padding:14px;background:#EEF5FB;border-radius:8px;border:1px solid #D8E6F2;">
            <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#0B6FB5;">${escapeHtml(remarksLabel)}</p>
            <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;white-space:pre-wrap;">${escapeHtml(remarks)}</p>
          </div>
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

  let payload;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' });
  }

  const type = String(payload?.type ?? '').trim();
  const cfg = ROUTE_CONFIGS[type];
  if (!cfg) {
    return jsonResponse(400, { error: 'Unsupported enquiry type.' });
  }

  for (const [key, fieldLabel] of cfg.fields) {
    if (!String(payload[key] ?? '').trim()) {
      return jsonResponse(400, { error: `${fieldLabel} is required.` });
    }
  }

  if (!isValidEmail(payload.email)) {
    return jsonResponse(400, { error: 'Please provide a valid email address.' });
  }

  const routing = resolveRecipients(type, payload);
  if (!routing || routing.error) {
    return jsonResponse(400, { error: routing?.error || 'Invalid enquiry routing.' });
  }

  const smtpConfig = getSmtpConfig();
  if (!smtpConfig) {
    return jsonResponse(500, {
      error: 'Email delivery is not configured yet. Please set SMTP_USER and SMTP_PASS in Netlify environment variables.',
    });
  }

  const transporter = createSmtpTransporter(smtpConfig);
  const safeName = stripHeaderNewlines(payload.name);
  const safeEmail = stripHeaderNewlines(payload.email);
  const { text, html } = buildContactEmailContent(routing.label, cfg.fields, payload);

  const mailOptions = {
    from: `"Northstar Homes Enquiries" <${smtpConfig.user}>`,
    to: routing.to,
    replyTo: `${safeName} <${safeEmail}>`,
    subject: `${routing.label}: ${safeName}`,
    text,
    html,
  };
  if (routing.cc) {
    mailOptions.cc = routing.cc;
  }

  try {
    await transporter.sendMail(mailOptions);
    return jsonResponse(200, {
      success: true,
      message: 'Enquiry sent successfully.',
    });
  } catch (err) {
    console.error('Contact enquiry email send failed:', err?.message || err);
    return jsonResponse(502, {
      error: 'Failed to send enquiry email. Please verify SMTP settings or try again shortly.',
    });
  }
};
