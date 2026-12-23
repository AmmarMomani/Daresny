const nodemailer = require('nodemailer');

let transporter;
const isConfigured = () => Boolean(process.env.EMAIL_FROM && process.env.EMAIL_PASS);

const getTransporter = () => {
  transporter ??= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_FROM, pass: process.env.EMAIL_PASS },
  });
  return transporter;
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** One shared layout for every email: a heading, a paragraph and a table of details. */
const renderHtml = ({ heading, intro, rows }) => `<!doctype html>
<html><body style="margin:0;padding:24px;background:#eef5fa;font-family:Arial,sans-serif;color:#12304f">
<table role="presentation" width="100%" style="max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:32px">
<tr><td>
  <p style="margin:0 0 24px;font-weight:bold;color:#1271b5">Daresny</p>
  <h1 style="margin:0 0 12px;font-size:22px">${escapeHtml(heading)}</h1>
  <p style="margin:0 0 24px;line-height:1.5">${escapeHtml(intro)}</p>
  <table role="presentation" width="100%" style="border-collapse:collapse">
    ${rows.map(([label, value]) => `<tr>
      <td style="padding:10px 0;border-top:1px solid #d6e4ee;color:#4d6780">${escapeHtml(label)}</td>
      <td style="padding:10px 0;border-top:1px solid #d6e4ee;text-align:right">${escapeHtml(value)}</td>
    </tr>`).join('')}
  </table>
  ${process.env.SUPPORT_EMAIL ? `<p style="margin:24px 0 0;font-size:13px;color:#4d6780">Questions? Write to ${escapeHtml(process.env.SUPPORT_EMAIL)}</p>` : ''}
</td></tr></table></body></html>`;

/** Sends an email, or skips it when no email account is configured. */
async function sendEmail({ to, subject, heading, intro, rows, attachments }) {
  if (!isConfigured()) return false;
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text: [heading, '', intro, '', ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n'),
    html: renderHtml({ heading, intro, rows }),
    attachments,
  });
  return true;
}

module.exports = { sendEmail, renderHtml };
