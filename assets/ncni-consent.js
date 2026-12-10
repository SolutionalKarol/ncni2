'use strict';
// NCNI: własny baner zgody (zamiast ConsentManager). Basic consent mode: no Google script is requested before statistics consent.
(() => {
 const GA_ID = 'G-56VR40VHHV';
 const KEY = 'ncni-consent';
 const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
 const read = () => {
  try {
   const value = JSON.parse(localStorage.getItem(KEY));
   return value && ['granted', 'denied'].includes(value.choice) &&
    Date.now() >= value.at && Date.now() - value.at < MAX_AGE ? value.choice : null;
  } catch (e) { return null; }
 };
 let choice = read();
 let loaded = false;
 window['ga-disable-' + GA_ID] = choice !== 'granted';
 window.dataLayer = window.dataLayer || [];
 window.gtag = function(){ window.dataLayer.push(arguments); };
 const consent = value => ({analytics_storage:value, ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
 window.gtag('consent', 'default', consent('denied'));
 const loadAnalytics = () => {
  if (!['ncni.pl', 'www.ncni.pl'].includes(location.hostname)) return;
  window['ga-disable-' + GA_ID] = false;
  window.gtag('consent', 'update', consent('granted'));
  if (loaded) return;
  loaded = true;
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, {
   allow_google_signals: false,
   allow_ad_personalization_signals: false,
   page_location: location.origin + location.pathname,
   page_referrer: document.referrer.split(/[?#]/)[0]
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(script);
 };
 const clearAnalyticsCookies = () => {
  document.cookie.split(';').forEach(item => {
   const name = item.split('=')[0].trim();
   if (!/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(name)) return;
   const domains = ['', location.hostname, '.' + location.hostname, '.ncni.pl'];
   const parts = location.pathname.split('/');
   const paths = new Set(['/']);
   while (parts.length > 1) { parts.pop(); paths.add(parts.join('/') || '/'); }
   domains.forEach(domain => paths.forEach(path => {
    document.cookie = name + '=; Max-Age=0; path=' + path + (domain ? '; domain=' + domain : '') + '; SameSite=Lax';
   }));
  });
 };
 const apply = value => {
  choice = value;
  if (value === 'granted') loadAnalytics();
  else {
   window['ga-disable-' + GA_ID] = true;
   window.gtag('consent', 'update', consent('denied'));
   clearAnalyticsCookies();
   // Remove the already-running library and its automatic measurement listeners.
   if (loaded) location.reload();
  }
 };
 const showBanner = () => {
  if (document.querySelector('.consent')) return;
  const box = document.createElement('div');
  box.className = 'consent ncni-consent';
  box.setAttribute('role', 'dialog');
  const lang = document.documentElement.lang;
  const texts = {
   en: ['Cookie settings', 'With your consent, we will use Google Analytics to count visits. You can decline or change your choice later in the cookie settings in the footer.', 'Terms and privacy (PL)', 'Accept statistics', 'Decline statistics'],
   fr: ['Paramètres des cookies', 'Avec votre accord, nous utiliserons Google Analytics pour mesurer les visites. Vous pouvez refuser ou modifier votre choix plus tard dans les paramètres des cookies, en bas de page.', 'Conditions et confidentialité (PL)', 'J’accepte les statistiques', 'Je refuse les statistiques'],
   pl: ['Ustawienia plików cookies', 'Za Twoją zgodą użyjemy Google Analytics do statystyk odwiedzin. Możesz odmówić lub później zmienić wybór w ustawieniach cookies w stopce.', 'Regulamin i prywatność', 'Akceptuję statystyki', 'Odrzucam statystyki']
  };
  const t = texts[lang] || texts.pl;
  box.setAttribute('aria-label', t[0]);
  box.innerHTML = '<p>' + t[1] + ' <a href="regulamin.html">' + t[2] + '</a></p><div><button type="button" class="ncni-consent-btn" data-choice="granted">' + t[3] + '</button><button type="button" class="ncni-consent-btn alt" data-choice="denied">' + t[4] + '</button></div>';
  box.addEventListener('click', event => {
   const value = event.target.dataset && event.target.dataset.choice;
   if (!['granted', 'denied'].includes(value)) return;
   try { localStorage.setItem(KEY, JSON.stringify({choice:value, at:Date.now()})); } catch (e) { /* Applies to this page only. */ }
   box.remove();
   apply(value);
   const settings = document.querySelector('[data-consent-settings]');
   if (settings) settings.focus({preventScroll:true});
  });
  if (!document.getElementById('ncni-consent-style')) { const st = document.createElement('style'); st.id = 'ncni-consent-style'; st.textContent = '.ncni-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:10000;max-width:560px;margin-inline:auto;background:#fff;border:1px solid #dce7e5;border-radius:14px;box-shadow:0 12px 30px rgba(15,118,110,.15);padding:18px 20px;font:13px/1.55 Inter,system-ui,sans-serif;color:#334155}.ncni-consent p{margin:0 0 12px}.ncni-consent a{color:#0F766E}.ncni-consent div{display:flex;gap:10px;flex-wrap:wrap}.ncni-consent-btn{border:0;border-radius:999px;padding:9px 16px;font:600 13px Inter,system-ui,sans-serif;background:#0F766E;color:#fff;cursor:pointer}.ncni-consent-btn.alt{background:#fff;color:#0F766E;border:1px solid #0F766E}@media(max-width:900px){.ncni-consent{bottom:calc(80px + env(safe-area-inset-bottom,0px))}}'; document.head.appendChild(st); }
  document.body.appendChild(box);
  box.querySelector('button').focus({preventScroll:true});
 };
 const start = () => {
  if (choice === 'granted') loadAnalytics();
  else { clearAnalyticsCookies(); if (choice !== 'denied') showBanner(); }
  if (!document.querySelector('[data-consent-settings]')) { const f = document.querySelector('footer'); if (f) { const a = document.createElement('a'); a.href = '#'; a.setAttribute('data-consent-settings', ''); a.textContent = 'Ustawienia cookies'; a.style.cssText = 'display:block;text-align:center;margin:12px auto;font-size:13px;color:inherit;opacity:.8'; f.appendChild(a); } }
  document.querySelectorAll('[data-consent-settings]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); showBanner(); }));
  // Count contact intent only, never a completed appointment or sent message.
  document.addEventListener('click', event => {
   const link = event.target.closest && event.target.closest('a[href]');
   if (!link || choice !== 'granted' || window['ga-disable-' + GA_ID]) return;
   const href = link.getAttribute('href');
   const name = /^tel:/i.test(href) ? 'contact_phone_click' : /^mailto:/i.test(href) ? 'contact_email_click' : null;
   if (name) window.gtag('event', name, {send_to:GA_ID});
  });
 };
 window.addEventListener('storage', event => {
  if (event.key === KEY || event.key === null) apply(read() || 'denied');
 });
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
