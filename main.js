'use strict';

// ── i18n ───────────────────────────────────────────────────────────────────
const lookup = (key) => key.split('.').reduce((obj, part) => obj?.[part], I18N)?.[document.documentElement.lang];

function translate(el) {
  const val = lookup(el.dataset.i18n);
  if (!val) return;
  if (/<[a-z][\s\S]*>/i.test(val)) {
    el.innerHTML = val;
  } else {
    el.textContent = val;
  }
}

function applyLanguage(lang) {
  document.documentElement.lang = lang;
  localStorage.setItem('pleasance-lang', lang);

  // Translate all [data-i18n] elements
  document.querySelectorAll('[data-i18n]').forEach(translate);
  document.querySelectorAll('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', lookup(el.dataset.i18nLabel)));

  // App screenshots with an English version
  document.querySelectorAll('img[data-en-src]').forEach(img => {
    img.dataset.deSrc ??= img.getAttribute('src');
    const src = lang === 'en' ? img.dataset.enSrc : img.dataset.deSrc;
    img.setAttribute('src', src);
    img.parentElement.setAttribute('href', src);
  });

  // Update page title + meta description
  const meta = I18N_META[document.body.dataset.page];
  if (meta) {
    document.title = meta.title[lang];
    document.querySelector('meta[name="description"]').setAttribute('content', meta.desc[lang]);
  }

  // Update lang toggle
  const langBtn = document.getElementById('langToggle');
  langBtn.textContent = lang === 'de' ? 'EN' : 'DE';
  langBtn.setAttribute('aria-label', lang === 'de' ? 'Switch to English' : 'Auf Deutsch umschalten');
}

// ── Dark Mode ──────────────────────────────────────────────────────────────
function initTheme() {
  const btn  = document.getElementById('themeToggle');
  const root = document.documentElement;

  btn.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  btn.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('pleasance-theme', root.dataset.theme);
    btn.setAttribute('aria-pressed', dark);
  });
}

function initHome() {
  const time = document.querySelector('figcaption time');
  const clock = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
  const tick = () => { time.textContent = clock.format(new Date()); };
  tick();
  setInterval(tick, 15000);

  function showApp() {
    document.querySelector('.app[open]:not(:target)')?.close();
    document.querySelector('.app:target')?.showModal();
  }
  document.querySelectorAll('.app').forEach(app => {
    app.addEventListener('close', () => {
      if (app.matches(':target')) history.replaceState(null, '', location.pathname + location.search);
    });
  });
  window.addEventListener('hashchange', showApp);
  showApp();

  const link = document.querySelector('.terminal');
  const terminal = document.getElementById('terminal');
  link.addEventListener('click', async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const response = await fetch(link.href).catch(() => null);
    if (!response?.ok) return location.assign(link.href);
    const text = await response.text();
    const split = text.indexOf('\n\n') + 1;
    const art = document.createElement('span');
    art.setAttribute('aria-hidden', 'true');
    art.textContent = text.slice(0, split);
    terminal.querySelector('pre').replaceChildren(art, text.slice(split));
    terminal.showModal();
  });
}

// ── Init ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('pleasance-lang') === 'en') applyLanguage('en');
  document.getElementById('langToggle').addEventListener('click', () => {
    applyLanguage(document.documentElement.lang === 'de' ? 'en' : 'de');
  });
  initTheme();
  if (document.body.dataset.page === 'home') initHome();
});
