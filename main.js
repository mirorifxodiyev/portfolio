(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var lang = 'ru';

  /* Strings used by the demo (not tied to one element) */
  var L = {
    ru: {
      raw: 'сырые данные', found: 'найдено проблем: 6', clean: 'чистые данные',
      btnClean: 'Очистить данные', btnReset: 'Показать исходные', working: 'Чищу…',
      s1: 'Бренды: убраны пробелы, единый регистр (4 ячейки)',
      s2: 'Пропуск цены заполнен медианой бренда: 890',
      s3: 'Дубликат строки удалён',
      s4: 'Выброс 99 999 вне границ IQR, исключён',
      s5: 'Готово: 6 строк, 3 бренда'
    },
    uz: {
      raw: 'xom ma’lumot', found: 'topilgan muammolar: 6', clean: 'toza ma’lumot',
      btnClean: 'Ma’lumotni tozalash', btnReset: 'Asl holini ko‘rsatish', working: 'Tozalanmoqda…',
      s1: 'Brendlar: bo‘sh joylar olib tashlandi, yagona registr (4 katak)',
      s2: 'Narx bo‘shlig‘i brend medianasi bilan to‘ldirildi: 890',
      s3: 'Takror qator o‘chirildi',
      s4: '99 999 IQR chegarasidan tashqarida, chiqarib tashlandi',
      s5: 'Tayyor: 6 qator, 3 brend'
    }
  };
  function t(k) { return L[lang][k]; }

  /* Language --------------------------------------------------------- */
  var uz = window.I18N_UZ || {};
  var ru = { "meta.title": document.title };
  var nodes = document.querySelectorAll('[data-i18n]');
  var alts = document.querySelectorAll('[data-i18n-alt]');
  var arias = document.querySelectorAll('[data-i18n-aria]');
  nodes.forEach(function (n) { if (!(n.dataset.i18n in ru)) ru[n.dataset.i18n] = n.innerHTML; });
  alts.forEach(function (n) { ru['alt:' + n.dataset.i18nAlt] = n.alt; });
  arias.forEach(function (n) { ru['aria:' + n.dataset.i18nAria] = n.getAttribute('aria-label'); });

  function setLang(l) {
    lang = l === 'uz' ? 'uz' : 'ru';
    var isUz = lang === 'uz';
    nodes.forEach(function (n) { var k = n.dataset.i18n; n.innerHTML = isUz && uz[k] ? uz[k] : ru[k]; });
    alts.forEach(function (n) { var k = n.dataset.i18nAlt; n.alt = isUz && uz[k] ? uz[k] : ru['alt:' + k]; });
    arias.forEach(function (n) { var k = n.dataset.i18nAria; n.setAttribute('aria-label', isUz && uz[k] ? uz[k] : ru['aria:' + k]); });
    document.title = isUz ? uz['meta.title'] : ru['meta.title'];
    root.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    store.set('lang', lang);
    resetLab();
  }

  /* Theme ------------------------------------------------------------- */
  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('theme', next);
  });

  /* Cleaning demo ----------------------------------------------------- */
  var lab = document.querySelector('.lab');
  var tbody = document.querySelector('#labTable tbody');
  var log = document.getElementById('labLog');
  var chart = document.getElementById('labChart');
  var btn = document.getElementById('labBtn');
  var state = document.getElementById('labState');
  var RAW = [
    { b: ' samsung ', p: 320, badB: 1 },
    { b: 'Samsung', p: 340 },
    { b: 'APPLE', p: 910, badB: 1 },
    { b: 'Apple ', p: null, badB: 1 },
    { b: 'Xiaomi', p: 210 },
    { b: 'xiaomi', p: 99999, badB: 1, out: 1 },
    { b: 'Samsung', p: 340, dup: 1 },
    { b: 'Apple', p: 870 }
  ];
  var timers = [], busy = false, done = false;

  function fmt(n) { return n === null ? 'NaN' : n.toLocaleString('ru-RU'); }
  function title(s) { s = s.trim().toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }

  function render() {
    tbody.innerHTML = RAW.map(function (r, i) {
      return '<tr data-i="' + i + '"><td>' + (i + 1) + '</td><td class="b">"' + r.b + '"</td><td class="p">' + fmt(r.p) + '</td></tr>';
    }).join('');
  }
  function row(i) { return tbody.querySelector('tr[data-i="' + i + '"]'); }
  function addLog(k) { var li = document.createElement('li'); li.textContent = t(k); log.appendChild(li); }

  function resetLab() {
    timers.forEach(clearTimeout); timers = []; busy = false; done = false;
    render(); log.innerHTML = ''; chart.hidden = true;
    lab.classList.remove('is-clean');
    state.textContent = t('raw'); btn.textContent = t('btnClean'); btn.disabled = false;
  }

  function at(ms, fn) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }

  function clean() {
    if (busy) return;
    if (done) { resetLab(); return; }
    busy = true; btn.disabled = true; btn.textContent = t('working');
    // 1. mark problems
    at(0, function () {
      RAW.forEach(function (r, i) {
        var tr = row(i);
        if (r.badB) tr.querySelector('.b').classList.add('bad');
        if (r.p === null || r.out) tr.querySelector('.p').classList.add('bad');
        if (r.dup) { tr.querySelector('.b').classList.add('bad'); tr.querySelector('.p').classList.add('bad'); }
      });
      state.textContent = t('found');
    });
    // 2. brands
    at(900, function () {
      RAW.forEach(function (r, i) {
        var c = row(i).querySelector('.b');
        c.textContent = title(r.b);
        if (r.badB) { c.classList.remove('bad'); c.classList.add('fixed'); }
        else if (!r.dup) c.classList.remove('bad');
      });
      addLog('s1');
    });
    // 3. missing price -> brand median
    at(1800, function () {
      var c = row(3).querySelector('.p');
      c.textContent = '890'; c.classList.remove('bad'); c.classList.add('fixed');
      addLog('s2');
    });
    // 4. duplicate
    at(2600, function () { row(6).classList.add('gone'); addLog('s3'); });
    at(3200, function () { row(6).classList.add('hide'); });
    // 5. outlier
    at(3600, function () { row(5).classList.add('gone'); addLog('s4'); });
    at(4200, function () { row(5).classList.add('hide'); });
    // 6. result
    at(4600, function () {
      var data = [['Apple', 890], ['Samsung', 330], ['Xiaomi', 210]];
      chart.querySelector('.lab__bars').innerHTML = data.map(function (d) {
        return '<div><span>' + d[0] + '</span><i style="width:' + (d[1] / 890 * 100) + '%"></i><span>' + d[1] + '</span></div>';
      }).join('');
      chart.hidden = false;
      addLog('s5');
      lab.classList.add('is-clean');
      state.textContent = t('clean');
      btn.textContent = t('btnReset'); btn.disabled = false;
      busy = false; done = true;
    });
  }
  btn.addEventListener('click', clean);

  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang); });
  });
  var saved = store.get('lang');
  var q = new URLSearchParams(location.search).get('lang');
  if (q === 'uz' || q === 'ru') saved = q;
  setLang(saved);
  if (new URLSearchParams(location.search).has('demo')) clean();
})();
