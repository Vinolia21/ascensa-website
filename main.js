/* ===== Ascensa website scripts =====
   Edit CONFIG below to change contact details. Works on every page. */
const CONFIG = {
  whatsapp: '27660841117',
  email: 'info@ascensa.co.za',

  // Direct Ascensa Facebook business page
  facebook: 'https://www.facebook.com/profile.php?id=61596421171965',

  // Ascensa TikTok page
  tiktok: 'https://www.tiktok.com/@ascensa.pty.ltd'
};

const $ = id => document.getElementById(id);

// Mobile menu: it opens with CSS only. This just closes it after a link is tapped.
const nav = $('site-nav');
const check = $('nav-check');
if (check && nav) {
  nav.addEventListener('click', e => { if (e.target.closest('a')) check.checked = false; });
}

// Links from config + footer year (only if those elements exist on the page)
if ($('fb-link')) $('fb-link').href = CONFIG.facebook;
if ($('tt-link')) $('tt-link').href = CONFIG.tiktok;
if ($('wa-link')) $('wa-link').href = 'https://wa.me/' + CONFIG.whatsapp;
if ($('year')) $('year').textContent = new Date().getFullYear();

// Quote form (index.html and contact.html)
const form = $('quote-form');
if (form) {
  const select = $('service');
  const errorBox = $('form-error');
  const emailBtn = $('email-btn');

  // The contact page form has a Web3Forms key field, the home page form does not
  const statusBox = $('form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const useWeb3 = !!form.elements.access_key;

  // Same-page "Ask about this" links preselect the service
  document.querySelectorAll('[data-service]').forEach(a => {
    a.addEventListener('click', () => { select.value = a.dataset.service; });
  });
  // Links from other pages: contact.html?service=Brand%20and%20design
  const wanted = new URLSearchParams(location.search).get('service');
  if (wanted) {
    const match = [...select.options].find(o => o.value === wanted);
    if (match) select.value = match.value;
  }

  const buildMessage = () => {
    const d = new FormData(form);
    const emailLine = d.get('email') ? `\nEmail: ${d.get('email')}` : '';
    return `Hi Ascensa, I'd like a free quote.\n\nName: ${d.get('name')}\nPhone: ${d.get('phone')}${emailLine}\nService: ${d.get('service')}\nDetails: ${d.get('message') || '-'}`;
  };
  const isValid = () => {
    const name = form.elements.name, phone = form.elements.phone;
    let ok = name.value.trim() && phone.value.trim();
    name.parentElement.classList.toggle('invalid', !name.value.trim());
    phone.parentElement.classList.toggle('invalid', !phone.value.trim());
    // Check the email address (only on the form that has an email field)
    const email = form.elements.email;
    if (email) {
      const goodEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      email.parentElement.classList.toggle('invalid', !goodEmail);
      ok = ok && goodEmail;
    }
    errorBox.hidden = !!ok;
    return !!ok;
  };

  // Show a message under the form
  const showStatus = (type, text) => {
    if (!statusBox) return;
    statusBox.className = 'form-status ' + type;
    statusBox.textContent = text;
    statusBox.hidden = false;
  };

  // Send the message to Ascensa with Web3Forms, then the automatic reply to the client
  const sendWithWeb3 = async () => {
    if (form.elements.access_key.value.startsWith('PASTE')) {
      showStatus('err', 'The form is not switched on yet. Please message us on WhatsApp or call us for now.');
      return;
    }
    const person = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      service: form.elements.service.value,
      message: form.elements.message.value.trim(),
      website: form.elements.botcheck && form.elements.botcheck.checked ? 'x' : ''
    };
    const label = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    if (statusBox) statusBox.hidden = true;
    try {
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: new FormData(form) });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Send failed');

      // Automatic confirmation email to the client (works once the site is on Netlify)
      const confirmed = await fetch('/.netlify/functions/autoreply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(person)
      }).then(r => r.ok).catch(() => false);

      showStatus('ok', confirmed
        ? `Thank you, ${person.name}! Your message has been sent. We have emailed a confirmation to ${person.email} and will get back to you soon.`
        : `Thank you, ${person.name}! Your message has been sent and we will get back to you soon.`);
      form.reset();
    } catch (err) {
      showStatus('err', 'Sorry, your message did not send. Please try again, or message us on WhatsApp.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!isValid()) return;
    if (useWeb3) { sendWithWeb3(); return; }     // contact page sends with Web3Forms
    window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(buildMessage()), '_blank', 'noopener');
  });
  emailBtn.addEventListener('click', e => {
    if (!isValid()) { e.preventDefault(); return; }
    emailBtn.href = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent('Quote request') + '&body=' + encodeURIComponent(buildMessage());
  });
}