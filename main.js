(function () {
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Language ------------------------------------------------------------
  var uz = window.I18N_UZ || {};
  var ru = { "meta.title": document.title, "name": "Мирориф Ходиев" };
  var nodes = document.querySelectorAll('[data-i18n]');
  var alts = document.querySelectorAll('[data-i18n-alt]');
  var arias = document.querySelectorAll('[data-i18n-aria]');
  nodes.forEach(function (n) { ru[n.dataset.i18n] = n.innerHTML; });
  alts.forEach(function (n) { ru['alt:' + n.dataset.i18nAlt] = n.alt; });
  arias.forEach(function (n) { ru['aria:' + n.dataset.i18nAria] = n.getAttribute('aria-label'); });
  var names = document.querySelectorAll('.top__name, .foot p');
  var footRu = names[1] ? names[1].textContent : '';

  function setLang(lang) {
    var isUz = lang === 'uz';
    nodes.forEach(function (n) {
      var k = n.dataset.i18n;
      n.innerHTML = isUz && uz[k] ? uz[k] : ru[k];
    });
    alts.forEach(function (n) {
      var k = n.dataset.i18nAlt;
      n.alt = isUz && uz[k] ? uz[k] : ru['alt:' + k];
    });
    arias.forEach(function (n) {
      var k = n.dataset.i18nAria;
      n.setAttribute('aria-label', isUz && uz[k] ? uz[k] : ru['aria:' + k]);
    });
    var name = isUz ? uz.name : ru.name;
    if (names[0]) names[0].textContent = name;
    if (names[1]) names[1].textContent = isUz ? '© 2026 ' + uz.name : footRu;
    document.title = isUz ? uz['meta.title'] : ru['meta.title'];
    root.lang = isUz ? 'uz' : 'ru';
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });
    store.set('lang', lang);
  }

  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang); });
  });
  var saved = store.get('lang');
  var urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang === 'uz' || urlLang === 'ru') saved = urlLang;
  if (saved === 'uz') setLang('uz');

  // Theme ---------------------------------------------------------------
  var btn = document.getElementById('themeBtn');
  btn.addEventListener('click', function () {
    var current = root.dataset.theme ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = current === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('theme', next);
  });
})();
