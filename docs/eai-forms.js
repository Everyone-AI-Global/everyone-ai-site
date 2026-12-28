// Deploy-time overlay, published as docs/eai-forms.js by build.py (config: site-config.json).
// Design ships forms with an empty endpoint: they showed "Thank you" and dropped the message.
//  - every form posts to HubSpot when site-config.json "hubspot.forms" has an ID for it (see
//    hubspot-setup.md): straight from the visitor's browser, so HubSpot's spam filters see the
//    real visitor. The form is chosen from the first segment of the page's canonical path
//    through formTabs; one-field email forms are the newsletter ("Newsletter").
//  - newsletter forms post to MailerLite until the HubSpot Newsletter form has an ID.
//  - other forms also post to formEndpoint when one is set (a Google Apps Script web app,
//    source in forms-apps-script.gs, writing to the "Website" Google Sheet), with _form naming
//    the sheet tab. With neither HubSpot nor formEndpoint they open the visitor's email app
//    with the message filled in, and no false success is shown.
//  - a checked "newsletter" or "consent" box subscribes the email to the newsletter.
//  - bot check before any post: a hidden field people never see (bots fill it), and a form
//    sent less than 3 seconds after the page opened. A caught bot gets the normal thank-you
//    and nothing is sent.
//  - loads the HubSpot tracking code (it brings HubSpot's cookie banner) on the hosts in
//    hubspot.trackingHosts, never in the headless Chrome of the build and the audit.
//  - loads Google Tag Manager (googleTagManager) on the same hosts, only once the visitor
//    accepts analytics cookies in that banner (now or later through "Cookie Settings").
(function () {
  var C = window.EAI_FORMS || {};
  var H = C.hubspot || {};
  var HP = 'eai_hp_field';
  var MIN_MS = 3000;
  var opened = Date.now();
  // Site field name -> HubSpot contact property. Fields not listed (consent, newsletter...)
  // are not sent to HubSpot.
  var PROPS = {
    firstName: 'firstname', lastName: 'lastname', email: 'email', linkedin: 'hs_linkedin_url',
    profile: 'profile_type', message: 'message', website: 'website', company: 'company',
    title: 'jobtitle', city: 'city', state: 'state', country: 'country'
  };
  // Page languages HubSpot's "Preferred language" (hs_language) accepts as they are.
  var LANGS = ['en', 'fr', 'es', 'de', 'nl', 'it', 'pt', 'zh'];
  var headless = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent);

  function lang() { return (document.documentElement.lang || 'en').toLowerCase().split('-')[0]; }
  function tabFor() {
    var c = document.querySelector('link[rel=canonical]');
    var path = c ? new URL(c.href).pathname : location.pathname;
    var seg = path.split('/').filter(Boolean)[0] || '';
    var tabs = C.formTabs || {};
    return Object.prototype.hasOwnProperty.call(tabs, seg) ? tabs[seg] : 'Other';
  }
  function hubForm(name) { return (H.forms || {})[name] || ''; }

  // ---- HubSpot tracking code
  function loadTracking() {
    if (!H.trackingScript || headless || document.getElementById('hs-script-loader')) return;
    if ((H.trackingHosts || []).indexOf(location.hostname) < 0) return;
    var s = document.createElement('script');
    s.id = 'hs-script-loader';
    s.async = true;
    s.defer = true;
    s.src = H.trackingScript;
    document.head.appendChild(s);
    loadTagManagerOnConsent();
  }

  // ---- Google Tag Manager, after cookie consent only. HubSpot calls the listener with the
  // visitor's current choice once its banner script is ready, and again when it changes.
  // Every choice is also pushed to the dataLayer as "eai_consent", so tags in Tag Manager can
  // be limited to visitors who accepted their category (advertisement, functionality).
  var gtmLoaded = false;
  function loadTagManager() {
    if (gtmLoaded || !/^GTM-[A-Z0-9]+$/.test(C.googleTagManager || '')) return;
    gtmLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + C.googleTagManager;
    document.head.appendChild(s);
  }
  function loadTagManagerOnConsent() {
    if (!C.googleTagManager) return;
    (window._hsp = window._hsp || []).push(['addPrivacyConsentListener', function (consent) {
      var cat = (consent && consent.categories) || {};
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'eai_consent', analytics: !!cat.analytics,
        advertisement: !!cat.advertisement, functionality: !!cat.functionality });
      if (cat.analytics || (consent && consent.allowed && !consent.categories)) loadTagManager();
    }]);
  }

  // ---- bot trap: a text field off screen, out of the tab order and hidden from screen readers
  function prep(f) {
    if (f.querySelector('[data-eai-hp]')) return;
    // The tracking code would otherwise also "collect" these forms: one submission, two records.
    f.setAttribute('data-hs-do-not-collect', 'true');
    var w = document.createElement('div');
    w.setAttribute('data-eai-hp', '');
    w.setAttribute('aria-hidden', 'true');
    w.style.cssText = 'position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden';
    var i = document.createElement('input');
    i.type = 'text';
    i.name = HP;
    i.tabIndex = -1;
    i.autocomplete = 'off';
    i.setAttribute('data-eai-hp', '');
    w.appendChild(i);
    f.appendChild(w);
  }
  function prepAll() { Array.prototype.forEach.call(document.forms, prep); }
  function isBot(f) {
    var hp = f.querySelector('input[name=' + HP + ']');
    return (hp && hp.value) || Date.now() - opened < MIN_MS;
  }

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function text(el) { return (el && el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function boxText(box) {
    var l = box.closest('label');
    return text(l) || box.name;
  }
  // What the visitor saw next to a newsletter form (the heading and line beside it, not the
  // form's own button), as the consent text.
  function newsletterText(f) {
    var parts = [];
    Array.prototype.forEach.call(f.parentElement ? f.parentElement.children : [], function (el) {
      if (el === f || el.contains(f)) return;
      var t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t) parts.push(t);
    });
    var t = parts.join(' ').slice(0, 400);
    return t || 'Newsletter signup on ' + location.href;
  }

  function postHubSpot(formId, fields, consentText) {
    var data = {
      submittedAt: Date.now(),
      fields: fields,
      context: { pageUri: location.href, pageName: document.title }
    };
    var hutk = cookie('hubspotutk');
    if (hutk) data.context.hutk = hutk;
    if (consentText && H.subscriptionTypeId) {
      data.legalConsentOptions = { consent: {
        consentToProcess: true,
        text: consentText,
        communications: [{ value: true, subscriptionTypeId: Number(H.subscriptionTypeId), text: consentText }]
      } };
    }
    var url = 'https://api.hsforms.com/submissions/v3/integration/submit/' + H.portalId + '/' + formId;
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { console.warn('HubSpot form', r.status, t); });
      })
      .catch(function () {});
  }
  function field(name, value) { return { objectTypeId: '0-1', name: name, value: String(value).slice(0, 5000) }; }
  function langField() { return LANGS.indexOf(lang()) >= 0 ? [field('hs_language', lang())] : []; }

  function subscribe(f, email, consentText) {
    var id = hubForm('Newsletter');
    if (id && H.portalId) {
      postHubSpot(id, [field('email', email)].concat(langField()), consentText || newsletterText(f));
      return;
    }
    if (!C.newsletter) return;
    var b = new URLSearchParams();
    b.append('fields[email]', email);
    b.append('ml-submit', '1');
    b.append('anticsrf', 'true');
    fetch(C.newsletter, { method: 'POST', mode: 'no-cors', body: b }).catch(function () {});
  }
  function sendHubSpot(f, formId) {
    var fields = [];
    Array.prototype.forEach.call(f.elements, function (el) {
      var prop = PROPS[el.name];
      if (!prop || !el.value || el.type === 'submit') return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      fields.push(field(prop, el.value.trim()));
    });
    var box = f.querySelector('input[name=consent]:checked, input[name=newsletter]:checked');
    postHubSpot(formId, fields.concat(langField()), box ? boxText(box) : '');
  }

  var NOTE = {
    en: 'Your email app has opened with your message. Please press Send there to finish.',
    fr: 'Votre messagerie s’est ouverte avec votre message. Cliquez sur Envoyer pour terminer.',
    es: 'Tu aplicación de correo se ha abierto con tu mensaje. Pulsa Enviar para terminar.',
    de: 'Ihr E-Mail-Programm wurde mit Ihrer Nachricht geöffnet. Klicken Sie dort auf Senden.',
    nl: 'Uw e-mailprogramma is geopend met uw bericht. Klik daar op Verzenden om af te ronden.',
    it: 'La sua app di posta si è aperta con il messaggio. Prema Invia per completare.',
    pt: 'A sua aplicação de e-mail abriu com a mensagem. Clique em Enviar para concluir.',
    zh: '您的邮件应用已打开并填好了内容，请在其中点击发送。'
  };
  var THANKS = {
    en: 'Thank you! Your message has been sent.',
    fr: 'Merci ! Votre message a bien été envoyé.',
    es: '¡Gracias! Su mensaje ha sido enviado.',
    de: 'Vielen Dank! Ihre Nachricht wurde gesendet.',
    nl: 'Dank u! Uw bericht is verzonden.',
    it: 'Grazie! Il suo messaggio è stato inviato.',
    pt: 'Obrigado! A sua mensagem foi enviada.',
    zh: '谢谢！您的信息已发送。'
  };
  function note(f, msg) {
    var n = f.querySelector('[data-eai-form-note]');
    if (!n) {
      n = document.createElement('p');
      n.setAttribute('data-eai-form-note', '');
      n.setAttribute('role', 'status');
      n.style.cssText = "margin:16px 0 0;font:600 15px/1.5 'Open Sans',sans-serif;color:#2f855a";
      f.appendChild(n);
    }
    n.textContent = msg;
  }
  // A page with its own submit handler resets the form and shows its own thanks. A form with
  // no handler (Contact) would otherwise give no feedback: if the visitor's text is still in
  // the fields shortly after the post, reset the form and show the thanks here.
  function thankIfUnhandled(f) {
    var typed = Array.prototype.filter.call(f.elements, function (el) {
      return el.value && el.name !== HP && (el.tagName === 'TEXTAREA' || /^(text|email|url|tel)$/.test(el.type));
    }).map(function (el) { return [el, el.value]; });
    setTimeout(function () {
      if (!f.isConnected || !typed.some(function (p) { return p[0].value === p[1]; })) return;
      f.reset();
      note(f, THANKS[lang()] || THANKS.en);
    }, 400);
  }
  function isNewsletter(f) {
    return f.querySelector('input[type=email]') && !f.querySelector('textarea') &&
      f.querySelectorAll('input:not([type=hidden]):not([data-eai-hp]),select').length === 1;
  }
  function label(el) {
    var l = el.closest('label');
    var s = l && l.querySelector('span');
    return (s ? s.textContent : el.name).replace(/\s*\*\s*$/, '');
  }
  function lines(f) {
    var out = [];
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || !el.value || el.type === 'submit' || el.name === HP) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      out.push(label(el) + ': ' + el.value);
    });
    return out.join('\n');
  }
  function postSheet(f) {
    var body = new URLSearchParams(new FormData(f));
    body.delete(HP);
    body.append('_form', tabFor());
    body.append('_page', location.href);
    body.append('_lang', document.documentElement.lang || '');
    // Apps Script does not keep the order of posted fields: send it, so sheet columns follow the form.
    body.append('_fields', Array.prototype.map.call(f.elements, function (el) { return el.name; })
      .filter(function (n, i, a) { return n && n !== HP && a.indexOf(n) === i; }).join(','));
    fetch(C.formEndpoint, { method: 'POST', mode: 'no-cors', body: body }).catch(function () {});
  }

  document.addEventListener('submit', function (e) {
    var f = e.target;
    var news = isNewsletter(f);
    var hub = H.portalId ? hubForm(news ? 'Newsletter' : tabFor()) : '';
    // Never let the browser submit natively: these forms have no action, so a native submit
    // reloads the page with every field in the address bar (name, email, message).
    if (hub || C.formEndpoint || news) e.preventDefault();
    if ((hub || C.formEndpoint || news) && isBot(f)) {
      if (!news) thankIfUnhandled(f);
      return;
    }
    if (news) {
      subscribe(f, f.querySelector('input[type=email]').value.trim());
      return;
    }
    if (hub || C.formEndpoint) {
      if (hub) sendHubSpot(f, hub);
      if (C.formEndpoint) postSheet(f);
      var email = f.querySelector('input[name=email]');
      var box = f.querySelector('input[name=newsletter]:checked, input[name=consent]:checked');
      // HubSpot's form submission already carries the subscription (sendHubSpot).
      if (box && email && email.value && !hub) subscribe(f, email.value.trim(), boxText(box));
      thankIfUnhandled(f);
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    var page = document.title.split('|')[0].trim();
    location.href = 'mailto:' + C.contactEmail + '?subject=' + encodeURIComponent('Website message: ' + page) +
      '&body=' + encodeURIComponent(lines(f));
    note(f, NOTE[lang()] || NOTE.en);
  }, true);

  // "Cookie Settings" in the footer: reopen HubSpot's cookie banner so visitors can change
  // their choice (the Privacy Policy promises it). HubSpot reads the _hsp queue once loaded.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-eai-cookie-settings]');
    if (!b) return;
    e.preventDefault();
    (window._hsp = window._hsp || []).push(['showBanner']);
  });

  // ---- HubSpot cookie banner in the language the visitor reads the site in. HubSpot picks a
  // banner by country only (there is no language rule, and the site has one path for every
  // language), so a visitor in France reading the site in English got the French banner.
  // banner.js hands all the banners to the _hsp queue (setBannerSettings) before its code runs
  // and copies them: on the way, each banner gets the texts of the banner written in the page's
  // language. The country still picks the banner and so its consent rules; the texts stay in
  // HubSpot (hubspot-setup.md). A banner is found by the end of its label, "... - French";
  // English, and a language without a banner of its own, take the default banner (the one for
  // all URLs and locations). A language switched while the banner is open is updated in place.
  var BANNER_NAMES = { fr: 'French', es: 'Spanish', de: 'German', nl: 'Dutch', it: 'Italian', pt: 'Portuguese' };
  var bannerTexts = null;
  // The language the page shows, found the way i18n-site.js finds it: this may run before the
  // page has set <html lang>.
  function siteLang() {
    var ok = function (l) { return l === 'en' || Object.prototype.hasOwnProperty.call(BANNER_NAMES, l); };
    var l = null;
    try { l = (new URLSearchParams(location.search).get('lang') || '').toLowerCase().slice(0, 2); } catch (e) {}
    if (!ok(l)) { try { l = localStorage.getItem('eai_lang'); } catch (e) {} }
    if (!ok(l)) {
      try {
        l = (navigator.languages || [navigator.language]).map(function (x) {
          return (x || '').slice(0, 2).toLowerCase();
        }).filter(ok)[0];
      } catch (e) {}
    }
    return ok(l) ? l : 'en';
  }
  function textsFor(l) {
    if (!bannerTexts) return null;
    var name = BANNER_NAMES[l];
    return (name && bannerTexts[name]) || bannerTexts[''] || null;
  }
  function localizeBannerSettings(settings) {
    var all = [];
    Object.keys(settings).forEach(function (d) { all = all.concat(settings[d] || []); });
    bannerTexts = {};
    all.forEach(function (b) {
      if (!b || !b.policy || !b.policy.text) return;
      var m = / - ([A-Za-z]+)$/.exec(b.label || '');
      var key = m ? m[1] : (b.configuration && b.configuration.allUrlsAndLocations ? '' : null);
      if (key !== null && !bannerTexts[key]) bannerTexts[key] = JSON.parse(JSON.stringify(b.policy.text));
    });
    var t = textsFor(siteLang());
    if (!t) return;
    all.forEach(function (b) {
      if (b && b.policy && b.policy.text) b.policy.text = JSON.parse(JSON.stringify(t));
    });
  }
  function watchBannerSettings() {
    var q = window._hsp = window._hsp || [];
    var push = q.push;
    q.push = function () {
      for (var i = 0; i < arguments.length; i++) {
        var a = arguments[i];
        if (a && a[0] === 'setBannerSettings' && a[1]) {
          try { localizeBannerSettings(a[1]); } catch (e) {}
        }
      }
      return push.apply(q, arguments);
    };
  }
  // After a switch in the language menu: the banner on screen, if any, takes the new texts.
  // HubSpot keeps its own copy of the settings, so only what is on screen can change; the next
  // page opens it in the new language.
  function relabelOpenBanner() {
    var box = document.getElementById('hs-eu-cookie-confirmation');
    var t = textsFor((document.documentElement.lang || 'en').toLowerCase().slice(0, 2));
    if (!box || !t) return;
    var set = function (id, value, html) {
      var el = document.getElementById(id);
      if (!el || typeof value !== 'string' || !value) return;
      if (html) el.innerHTML = value; else el.textContent = value;
    };
    set('hs-eu-policy-wording', t.notification, true);
    set('hs-eu-confirmation-button', t.acceptLabel);
    set('hs-eu-decline-button', t.declineLabel);
    set('hs-eu-cookie-disclaimer', t.disclaimer);
    set('hs-eu-cookie-settings-button', t.modalText && t.modalText.cookieSettingsLabel);
  }

  function start() {
    // The build saves what headless Chrome renders as each page's static copy: keep the trap
    // field and the HubSpot marker out of it.
    if (headless) return;
    watchBannerSettings();
    new MutationObserver(relabelOpenBanner)
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    loadTracking();
    prepAll();
    // Pages render their forms after load: add the trap to forms as they appear.
    new MutationObserver(prepAll).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
