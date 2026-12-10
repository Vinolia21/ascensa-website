/* ===== Netlify function: automatic reply to the client =====
   main.js calls this after the contact form is sent. It emails the client a
   confirmation (with their details and your logo) through Brevo.
   Your secrets live in Netlify's settings, never in this file. */

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oneLine = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const multiLine = (s, max) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

function buildEmail(p, siteUrl) {
  const first = esc(p.name.split(' ')[0]);
  const logo = siteUrl ? `${siteUrl}/images/ascensa-wordmark.jpg` : '';
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const row = (label, value) =>
    `<tr><td style="${font}padding:10px 0;border-bottom:1px solid #E3E5E1;color:#555A5F;font-size:14px;width:110px;vertical-align:top;">${label}</td>` +
    `<td style="${font}padding:10px 0;border-bottom:1px solid #E3E5E1;color:#2E3236;font-size:16px;line-height:1.5;">${value}</td></tr>`;
  const message = p.message ? esc(p.message).replace(/\n/g, '<br>') : 'None added';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>We have received your request</title></head>
<body style="margin:0;padding:0;background:#ECEDEA;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ECEDEA;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:16px;">
  <tr><td style="background:#DDE9F3;padding:30px 32px;border-radius:16px 16px 0 0;${font}">
    <p style="margin:0;font-size:28px;line-height:1.2;color:#2E3236;">Thank you, ${first}.</p>
  </td></tr>
  <tr><td style="padding:28px 32px 8px;${font}color:#2E3236;font-size:16px;line-height:1.6;">
    <p style="margin:0 0 16px;">We have received your message and we will get back to you soon.</p>
    <p style="margin:0;color:#555A5F;">Here is what you sent us:</p>
  </td></tr>
  <tr><td style="padding:0 32px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row('Name', esc(p.name))}
      ${row('Email', esc(p.email))}
      ${row('Phone', esc(p.phone))}
      ${row('Service', esc(p.service))}
      ${row('Message', message)}
    </table>
  </td></tr>
  <tr><td style="padding:20px 32px 8px;${font}color:#2E3236;font-size:16px;line-height:1.6;">
    <p style="margin:0 0 16px;">Need us sooner? Call or message us on WhatsApp.</p>
    <a href="https://wa.me/27660841117" style="display:inline-block;background:#4C5157;color:#FFFFFF;text-decoration:none;${font}font-size:16px;padding:13px 24px;border-radius:999px;">Message us on WhatsApp</a>
  </td></tr>
  <tr><td style="padding:28px 32px 32px;${font}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #E3E5E1;"><tr><td style="padding-top:24px;">
      ${logo ? `<img src="${esc(logo)}" alt="Ascensa" width="170" style="display:block;border:0;width:170px;height:auto;border-radius:10px;">` : '<p style="margin:0;font-size:20px;letter-spacing:3px;color:#2E3236;">ASCENSA</p>'}
      <p style="margin:14px 0 0;color:#555A5F;font-size:14px;line-height:1.7;">Ascensa Pty Ltd<br>+27 66 084 1117<br>info@ascensa.co.za<br>www.ascensa.co.za</p>
    </td></tr></table>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

exports.handler = async (event) => {
  const reply = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });

  // Settings (set in Netlify: Site configuration > Environment variables)
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.SENDER_EMAIL || 'info@ascensa.co.za';
  const senderName = process.env.SENDER_NAME || 'Ascensa';
  const siteUrl = (process.env.SITE_URL || process.env.URL || '').replace(/\/+$/, '');
  if (!apiKey) return reply(500, { error: 'Email is not set up yet' });

  // Only accept requests that come from your own website
  const headers = event.headers || {};
  const fromHost = hostOf(headers.origin || headers.referer || '');
  const allowedHosts = [process.env.SITE_URL, process.env.URL].map(hostOf).filter(Boolean).concat('localhost');
  if (!fromHost || !allowedHosts.includes(fromHost)) return reply(403, { error: 'Not allowed' });

  let data;
  try { data = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }

  // Spam trap: bots fill in the hidden field. Pretend it worked, send nothing.
  if (data.website) return reply(200, { ok: true });

  const person = {
    name: oneLine(data.name, 100),
    email: oneLine(data.email, 254),
    phone: oneLine(data.phone, 40),
    service: oneLine(data.service, 80),
    message: multiLine(data.message, 2000)
  };
  if (!person.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email)) return reply(400, { error: 'Missing name or valid email' });

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'accept': 'application/json', 'content-type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: person.email, name: person.name }],
        replyTo: { email: senderEmail, name: senderName },
        subject: `We have received your request, ${person.name.split(' ')[0]}`,
        htmlContent: buildEmail(person, siteUrl)
      })
    });
    if (!res.ok) {
      console.error('Brevo error', res.status, await res.text());
      return reply(502, { error: 'Could not send the email' });
    }
    return reply(200, { ok: true });
  } catch (err) {
    console.error('Autoreply failed', err.message);
    return reply(502, { error: 'Could not send the email' });
  }
};