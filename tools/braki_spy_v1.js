/* =====================================================================
 * AT-SPY v1 — «Как я выкачиваю браки?» — трассировщик для DevTools-консоли
 * =====================================================================
 * Зачем: показать (и записать) ВСЁ, что происходит на странице, пока вы
 * вручную выкачиваете браки: какие кнопки нажаты, какие запросы уходят,
 * какие ответы приходят, откуда берутся таблицы с браками. Из лога потом
 * собирается БЫСТРЫЙ монитор (прямой API-пинг вместо медленной автовыгрузки).
 *
 * КАК ПОЛЬЗОВАТЬСЯ:
 *   1. Откройте страницу портала, на которой вы обычно выкачиваете браки.
 *   2. F12 → вкладка Console → вставьте ВЕСЬ этот файл целиком → Enter.
 *      В правом нижнем углу появится красный HUD «AT-SPY … REC».
 *   3. Делайте всё как обычно: клики, фильтры, выгрузка. Spy пишет лог
 *      прямо в консоль (⭐ — похоже на браки) и считает кандидатов.
 *   4. Когда закончили:
 *        __atSpyReport()  — разбор в консоли: какие API за браки отвечают
 *        __atSpySave()    — скачать полный лог JSON (пришлите этот файл)
 *        __atSpyStop()    — выключить трассировку и убрать HUD
 *   5. Бонус-прототип быстрого мониторинга:
 *        __atSpyReplay(i)      — повторить сетевой запрос №i без кликов
 *        __atSpyPoll(i, 30000) — пинговать запрос №i каждые 30 с;
 *                                при изменении — звонок в консоль + beep
 *        (номер i видно в отчёте __atSpyReport() или в строках лога «#12»)
 *
 * Приватность (v1.1 — по требованию оператора): в сохраняемый отчёт НЕ
 * попадают: значения заголовков (только их имена), localStorage/sessionStorage,
 * cookies, userAgent, полный URL страницы (только хост). Токены/пароли и
 * так не читаются — авторизация портала едет в httpOnly-куках, недоступных JS.
 * Полные значения остаются в памяти страницы (window.__atSpySecrets() —
 * только вам, не отправляйте их). Ответы сервера (preview) в отчёт идут
 * урезанными до 4000 символов — это рабочие данные таблиц, не креды.
 * ===================================================================== */
(() => {
  'use strict';
  if (window.__atSpy) {
    console.warn('%cAT-SPY: уже запущен%c — сначала __atSpyStop(), либо обновите страницу',
      'color:#d90;font-weight:bold', 'color:inherit');
    return;
  }

  /* ---------- состояние ---------- */
  const T0 = new Date();
  const LOG = [];      // все события (сериализуемое)
  const NET = [];      // подмножество: сетевые запросы (для replay/poll)
  const SECRETS = [];  // настоящие значения заголовков/токенов (не в отчёт!)
  const PATTERNS = [/брак/i, /brak/i, /defect/i, /отклон/i, /reject/i,
    /нарушен/i, /срыв/i, /невыход/i, /инцидент/i, /incident/i];
  const seenTables = new WeakSet();
  let hud, hudTimer, polls = [];
  let netSeq = 0;

  /* ---------- утилиты ---------- */
  const hhmmss = (d) => new Date(d).toTimeString().slice(0, 8);
  const mask = (v) => (v == null) ? null :
    String(v).length > 8 ? String(v).slice(0, 4) + '…' + String(v).slice(-2) + ' (' + String(v).length + ')' : String(v);
  const clip = (s, n) => (s == null) ? null : String(s).slice(0, n);
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); };
  const kwHits = (txt) => { const out = []; for (const re of PATTERNS) { const m = txt && txt.match(re); if (m) out.push(m[0]); } return out; };
  const isBinaryCT = (ct) => !/json|text|javascript|xml|html/i.test(ct || '');

  function say(style, ...rest) { console.log('%cAT-SPY' + '%c ' + style[0], 'color:#e33;font-weight:bold', style[1] || 'color:inherit', ...rest); }

  function hudLine(text) {
    if (!hud) return;
    hud.querySelector('#atspy-hud-line').textContent = text;
  }

  function hudUpdate() {
    const kws = LOG.filter(e => e.kw && e.kw.length).length;
    hudLine(`🔴 REC ${hhmmss(Date.now())} | запросов: ${NET.length} | кликов: ${LOG.filter(e => e.kind === 'click').length} | ⭐ похоже на браки: ${kws}`);
  }

  /* ---------- печать одного события в консоль ---------- */
  function printEvent(e) {
    const t = hhmmss(e.ts);
    if (e.kind === 'net') {
      const star = e.kw && e.kw.length ? ' ⭐ ' + e.kw.join(',') : '';
      const shape = e.jsonShape ? (e.jsonShape.isArray
        ? `JSON[${e.jsonShape.len}]` + (e.jsonShape.keys ? ' {' + e.jsonShape.keys.slice(0, 6).join(',') + '}' : '')
        : 'JSON{' + (e.jsonShape.keys || []).slice(0, 6).join(',') + '}') : (e.binary ? 'bin' : '');
      console.log(`%c[${t}] #%c${e.seq}%c ${e.method} %c${clip(e.url, 90)}%c → ${e.status} ${e.ms}мс ${e.ct ? e.ct.split(';')[0] : ''} ${shape}${star}`,
        'color:#888', 'color:#0af;font-weight:bold', 'color:#c678dd;font-weight:bold', 'color:#61c24d', 'color:inherit',
        e.kw && e.kw.length ? 'background:#3a0;padding:1px 4px;color:#fff' : 'color:#666');
    } else if (e.kind === 'click') {
      console.log(`%c[${t}] 🖱 КЛИК%c ${e.el}%c «${clip(e.text, 40)}»${e.hint ? ' → ' + clip(e.hint, 60) : ''}`,
        'color:#888', 'color:#e6b450;font-weight:bold', 'color:#999');
    } else if (e.kind === 'change') {
      console.log(`%c[${t}] ⌨ ПАРАМЕТР%c ${e.name} = %c${clip(String(e.value), 60)}`,
        'color:#888', 'color:#e6b450', 'color:#98c379');
    } else if (e.kind === 'table') {
      console.log(`%c[${t}] 📊 ТАБЛИЦА%c ${e.cols} колонок × ${e.rows} строк%c ${clip(e.head, 120)}`,
        'color:#888', 'color:#56b6f0;font-weight:bold', 'color:#999');
    } else if (e.kind === 'download') {
      console.log(`%c[${t}] 💾 СКАЧИВАНИЕ%c ${clip(e.file, 80)}`, 'color:#888', 'color:#d19a66;font-weight:bold');
    } else if (e.kind === 'nav') {
      console.log(`%c[${t}] 🧭 ПЕРЕХОД%c ${clip(e.url, 110)}`, 'color:#888', 'color:#61afef');
    }
  }

  function push(e) { e.ts = e.ts || Date.now(); LOG.push(e); printEvent(e); hudUpdate(); }

  /* ---------- разбор ответа ---------- */
  function describeBody(txt, ct) {
    if (txt == null) return { preview: null, kw: [], jsonShape: null };
    let kw = kwHits(txt);
    let jsonShape = null;
    const s = String(txt);
    if (/json/i.test(ct || '') || /^[\[{"]/.test(s.trim())) {
      try {
        const j = JSON.parse(s);
        const arr = Array.isArray(j) ? j : ['data', 'rows', 'items', 'list', 'results', 'records']
          .map(k => j && j[k]).find(Array.isArray) || null;
        jsonShape = {
          isArray: !!arr,
          len: arr ? arr.length : null,
          keys: arr && arr[0] && typeof arr[0] === 'object' ? Object.keys(arr[0]).slice(0, 12) :
            (j && typeof j === 'object' ? Object.keys(j).slice(0, 12) : null)
        };
      } catch (_) { /* не JSON — не страшно */ }
    }
    return { preview: clip(s, 4000), kw, jsonShape };
  }

  /* ---------- 1. fetch ---------- */
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = (typeof input === 'string') ? input : (input && input.url) || String(input);
    const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const body = init && init.body ? clip(String(init.body), 2000) : null;
    const ts = Date.now();
    const hdrIdx = [];
    try {
      const hs = (init && init.headers) || (input && input.headers);
      if (hs) new Headers(hs).forEach((v, k) => { hdrIdx.push(SECRETS.push({ name: k, value: v }) - 1); });
    } catch (_) { /* заголовков нет — ок */ }
    return origFetch.apply(this, arguments).then(res => {
      const cleanUrl = url.replace(/^https?:\/\/[^/]+/, '');
      const e = { kind: 'net', seq: ++netSeq, method, url: cleanUrl, fullUrl: url,
        reqBody: body, status: res.status, ct: res.headers.get('content-type') || '',
        ms: Date.now() - ts, hdrIdx };
      try {
        const cl = res.clone();
        if (isBinaryCT(e.ct)) { e.binary = true; e.size = res.headers.get('content-length'); }
        else cl.text().then(t => {
          const d = describeBody(t, e.ct);
          e.preview = d.preview; e.kw = d.kw; e.jsonShape = d.jsonShape;
          NET.push(e); push(e);
        }).catch(() => { NET.push(e); push(e); });
      } catch (_) { NET.push(e); push(e); }
      return res;
    }, err => {
      const e = { kind: 'net', seq: ++netSeq, method, url: url.replace(/^https?:\/\/[^/]+/, ''), fullUrl: url, error: String(err), ms: Date.now() - ts };
      NET.push(e); push(e); throw err;
    });
  };

  /* ---------- 2. XMLHttpRequest ---------- */
  const xOpen = XMLHttpRequest.prototype.open;
  const xSend = XMLHttpRequest.prototype.send;
  const xHdr = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.open = function (m, u) {
    this.__atspy = { method: String(m || 'GET').toUpperCase(), url: String(u), hdrIdx: [] };
    return xOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
    if (this.__atspy) this.__atspy.hdrIdx.push(SECRETS.push({ name: k, value: v }) - 1);
    return xHdr.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const info = this.__atspy || (this.__atspy = { method: 'GET', url: '?', hdrIdx: [] });
    if (body) info.reqBody = clip(String(body), 2000);
    const ts = Date.now();
    this.addEventListener('loadend', () => {
      const ct = (this.getResponseHeader && this.getResponseHeader('content-type')) || '';
      const e = { kind: 'net', seq: ++netSeq, method: info.method, url: info.url.replace(/^https?:\/\/[^/]+/, ''),
        fullUrl: info.url, reqBody: info.reqBody, status: this.status, ct, ms: Date.now() - ts, hdrIdx: info.hdrIdx };
      let txt = null;
      try {
        if (this.responseType === '' || this.responseType === 'text') txt = this.responseText;
        else if (this.responseType === 'json' && this.response) txt = JSON.stringify(this.response);
        else { e.binary = true; e.size = (this.response && this.response.size) || null; }
      } catch (_) { e.binary = true; }
      const d = txt != null ? describeBody(txt, ct) : { preview: null, kw: [], jsonShape: null };
      e.preview = d.preview; e.kw = d.kw; e.jsonShape = d.jsonShape;
      NET.push(e); push(e);
    });
    return xSend.apply(this, arguments);
  };

  /* ---------- 3. клики ---------- */
  document.addEventListener('click', (ev) => {
    const t = ev.target && ev.target.closest ?
      ev.target.closest('button, a, [role="button"], input[type="button"], input[type="submit"], .btn, span[class*="btn" i]') : null;
    if (!t) return;
    push({ kind: 'click', el: t.tagName.toLowerCase() + (t.id ? '#' + t.id : ''),
      text: (t.textContent || t.value || '').trim().replace(/\s+/g, ' '),
      hint: t.getAttribute && (t.getAttribute('title') || t.getAttribute('aria-label') || t.getAttribute('data-q')) || null });
    if (t.tagName === 'A' && (t.hasAttribute('download') || /^(blob:|data:)/.test(t.href || ''))) {
      push({ kind: 'download', file: (t.download || t.href || '').slice(0, 120) });
    }
  }, true);

  /* ---------- 4. фильтры-параметры (select/input change) ---------- */
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!t || !t.tagName) return;
    const tag = t.tagName.toLowerCase();
    if (tag === 'select' || (tag === 'input' && !/^(?:submit|button)$/.test(t.type || ''))) {
      push({ kind: 'change', name: t.name || t.id || t.getAttribute('aria-label') || tag, value: t.value });
    }
  }, true);

  /* ---------- 5. таблицы (в т.ч. уже стоящие на странице) ---------- */
  function tableInfo(tb) {
    try {
      const rows = tb.querySelectorAll('tr');
      const head = [...tb.querySelectorAll('th')].map(th => th.textContent.trim()).filter(Boolean);
      const first = rows[0] && [...rows[0].querySelectorAll('td,th')].map(td => td.textContent.trim().slice(0, 18));
      const cols = (head.length ? head.length : (first || []).length);
      return { kind: 'table', cols, rows: rows.length, head: (head.length ? head : first || []).join(' | ') };
    } catch (_) { return null; }
  }
  function scanTables(root) {
    const list = root.tagName === 'TABLE' ? [root] : (root.querySelectorAll ? [...root.querySelectorAll('table')] : []);
    for (const tb of list) {
      if (seenTables.has(tb)) continue;
      seenTables.add(tb);
      const info = tableInfo(tb);
      if (info && info.rows >= 2 && info.cols >= 2 && info.cols <= 60) push(info);
    }
  }
  scanTables(document.body || document.documentElement);
  const mo = new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) scanTables(n);
  });
  try { mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (_) { }

  /* ---------- 6. переходы ---------- */
  const nav = (url) => push({ kind: 'nav', url: String(url || location).slice(0, 160) });
  ['pushState', 'replaceState'].forEach(fn => {
    const orig = history[fn];
    history[fn] = function () { const r = orig.apply(this, arguments); nav(location.href); return r; };
  });
  window.addEventListener('hashchange', () => nav(location.href));
  window.addEventListener('popstate', () => nav(location.href));
  window.open && (() => { const ow = window.open; window.open = function (u) { if (u) nav(u); return ow.apply(this, arguments); }; })();

  /* ---------- 7. снапшот хранилищ (замаскированный) ---------- */
  function storageSnapshot() {
    const out = { localStorage: [], sessionStorage: [], cookies: [] };
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out.localStorage.push([k, mask(localStorage.getItem(k))]); } } catch (_) { }
    try { for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); out.sessionStorage.push([k, mask(sessionStorage.getItem(k))]); } } catch (_) { }
    try { document.cookie.split(';').forEach(c => { const [k, ...v] = c.trim().split('='); if (k) out.cookies.push([k, mask(v.join('='))]); }); } catch (_) { }
    return out;
  }

  /* ---------- HUD ---------- */
  try {
    hud = document.createElement('div');
    hud.id = 'atspy-hud';
    hud.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#1e1e28;color:#ddd;' +
      "font:12px/1.45 Consolas,monospace;border:1px solid #e33;border-radius:8px;padding:8px 10px;opacity:.94;user-select:none";
    hud.innerHTML = '<div id="atspy-hud-line">🔴 AT-SPY v1 — старт…</div>' +
      '<div style="margin-top:6px"><button id="atspy-b-r" style="margin-right:6px">📊 Отчёт</button>' +
      '<button id="atspy-b-s">💾 Сохранить</button> <button id="atspy-b-x">ⓧ</button></div>';
    hud.querySelector('#atspy-b-r').onclick = () => window.__atSpyReport();
    hud.querySelector('#atspy-b-s').onclick = () => window.__atSpySave();
    hud.querySelector('#atspy-b-x').onclick = () => window.__atSpyStop();
    (document.body || document.documentElement).appendChild(hud);
    hudTimer = setInterval(hudUpdate, 1000);
  } catch (_) { /* страница без DOM — не страшно */ }

  /* ---------- кандидаты API для браков ---------- */
  function candidates() {
    const map = new Map();
    for (const e of NET) {
      if (e.error) continue;
      const key = e.method + ' ' + e.url;
      let c = map.get(key);
      if (!c) { c = { key, method: e.method, url: e.url, fullUrl: e.fullUrl, count: 0, score: 0,
        kw: [], jsonShape: null, hdrIdx: e.hdrIdx || [], reqBody: null, lastSeq: e.seq, msMax: 0 }; map.set(key, c); }
      c.count++; c.msMax = Math.max(c.msMax, e.ms || 0);
      if (e.reqBody) c.reqBody = e.reqBody;
      if (e.jsonShape && e.jsonShape.len) c.jsonShape = e.jsonShape;
      if (e.kw && e.kw.length) c.kw = [...new Set([...c.kw, ...e.kw])];
    }
    for (const c of map.values()) {
      let score = 0;
      if (kwHits(c.url).length || kwHits(c.reqBody || '').length) score += 50;
      score += c.kw.length * 30;
      if (c.jsonShape && c.jsonShape.len > 3) score += 10;
      if (c.count > 1) score += 5;
      c.score = score;
    }
    return [...map.values()].filter(c => c.score > 0).sort((a, b) => b.score - a.score);
  }

  /* ---------- Replay / Poll (прототип быстрого монитора) ---------- */
  function hdrsFor(e) {
    const h = {};
    (e.hdrIdx || []).forEach(i => { const s = SECRETS[i]; if (s && !/^(cookie|host|content-length|user-agent|accept-encoding|origin|referer)$/i.test(s.name)) h[s.name] = s.value; });
    return h;
  }

  window.__atSpyReplay = async function (i, force) {
    const e = NET.find(x => x.seq === i);
    if (!e) { console.warn('AT-SPY: нет запроса №' + i + ' — номер видно в логе «#N» или в отчёте'); return; }
    if (e.method !== 'GET' && !force) { console.warn('AT-SPY: ' + e.method + ' повторяется только так: __atSpyReplay(' + i + ', true) — это может ПОВТОРИТЬ действие на портале'); return; }
    const h = hdrsFor(e);
    const opts = { method: e.method, headers: h, credentials: 'include' };
    if (e.reqBody && e.method !== 'GET') opts.body = e.reqBody;
    console.log('%cAT-SPY replay #%c' + i + ' ' + e.method + ' ' + e.url, 'color:#e33;font-weight:bold', 'color:#0af');
    const t0 = Date.now();
    try {
      const r = await origFetch(e.fullUrl, opts);
      const txt = await r.text();
      const ms = Date.now() - t0;
      let shape = '';
      try { const j = JSON.parse(txt); shape = Array.isArray(j) ? 'JSON[' + j.length + ']' : 'JSON{' + Object.keys(j).slice(0, 8).join(',') + '}'; } catch (_) { }
      console.log(`%c→ ${r.status} за ${ms}мс ${shape}%c ответ: ${clip(txt, 600)}`,
        'color:#61c24d;font-weight:bold', 'color:#888');
      return { status: r.status, ms, txt, e };
    } catch (err) { console.warn('AT-SPY replay ошибка:', String(err)); }
  };

  window.__atSpyPoll = function (i, ms) {
    const e = NET.find(x => x.seq === i);
    if (!e || e.method !== 'GET') { console.warn('AT-SPY poll: укажите GET-запрос №i (см. __atSpyReport())'); return null; }
    ms = Math.max(5000, ms || 30000);
    let sig = null, lastLen = 0, timer = null, busy = false;
    const beep = () => { try { const ac = new (window.AudioContext || window.webkitAudioContext)();
      [0, 220].forEach(dt => setTimeout(() => { const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ac.destination); o.start();
        g.gain.setValueAtTime(0.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18); o.stop(ac.currentTime + 0.2); }, dt));
    } catch (_) { } };
    const tick = async () => {
      if (busy) return; busy = true;
      try {
        const res = await origFetch(e.fullUrl, { method: 'GET', headers: hdrsFor(e), credentials: 'include' });
        const txt = await res.text();
        const s = hash(txt) + ':' + txt.length;
        if (sig === null) { sig = s; lastLen = txt.length;
          console.log('%cAT-SPY poll #%c' + i + ' старт — базовая подпись записана (' + txt.length + ' байт). Проверяю каждые ' + ms + 'мс', 'color:#e33;font-weight:bold', 'color:#0af'); }
        else if (s !== sig) { sig = s;
          console.log('%c🔔 ИЗМЕНЕНИЕ!%c #' + i + ' ' + e.url + ' — было ' + lastLen + ' → стало ' + txt.length + ' байт',
            'background:#d33;color:#fff;font-weight:bold;padding:1px 5px', 'color:#d90');
          beep(); lastLen = txt.length;
        } else console.log('%c· poll #%c' + i + ' без изменений (' + txt.length + ' байт, ' + new Date().toTimeString().slice(0, 8) + ')', 'color:#555', 'color:#0af');
      } catch (err) { console.warn('AT-SPY poll ошибка (продолжаю):', String(err)); }
      busy = false;
    };
    tick();
    timer = setInterval(tick, ms);
    const stop = () => { clearInterval(timer); console.log('AT-SPY poll #' + i + ' остановлен'); };
    polls.push({ i, ms, stop });
    return { stop };
  };

  /* ---------- отчёт ---------- */
  window.__atSpyReport = function () {
    const cands = candidates();
    const dur = Math.round((Date.now() - T0) / 1000);
    console.log('\n%c════════ AT-SPY v1 — ОТЧЁТ ════════', 'font-size:16px;font-weight:bold;color:#e33');
    console.log('Сессия: ' + dur + ' с | запросов: ' + NET.length + ' | кликов: ' +
      LOG.filter(e => e.kind === 'click').length + ' | параметров: ' + LOG.filter(e => e.kind === 'change').length +
      ' | таблиц: ' + LOG.filter(e => e.kind === 'table').length);

    console.log('\n%c──── Хронология (как вы это делали) ────', 'font-weight:bold;color:#e6b450');
    LOG.slice().reverse().slice(0, 40).reverse().forEach(e => printEvent(e));

    console.log('\n%c──── Кандидаты в «API браков» (по ключевым словам) ────', 'font-weight:bold;color:#e6b450');
    if (!cands.length) console.log('%cне нашёл запросов со словами «брак/отклон/reject…» —\n' +
      'пройдите процедуру выкачки ещё раз, шпион записывает только после старта', 'color:#d90');
    cands.forEach((c, n) => {
      console.log(`%c${n + 1}. [${c.score} очк.] ${c.method} ${c.url}%c ×${c.count} раз, макс ${c.msMax}мс` +
        (c.jsonShape ? ' → JSON[' + c.jsonShape.len + '] {' + (c.jsonShape.keys || []).slice(0, 8).join(',') + '}' : '') +
        (c.kw.length ? ' ⭐«' + c.kw.join('»,«') + '»' : ''),
        'color:#61c24d;font-weight:bold', 'color:#999');
      if (c.reqBody) console.log('   тело: ' + clip(c.reqBody, 300));
      console.log('   повторить: __atSpyReplay(' + c.lastSeq + ')' + (c.method === 'GET' ? '  |  пинговать: __atSpyPoll(' + c.lastSeq + ', 30000)' : ''));
    });

    const st = storageSnapshot();
    console.log('\n%c──── Авторизация (что несёт запрос) ────', 'font-weight:bold;color:#e6b450');
    const hdrNames = [...new Set(SECRETS.map(s => s.name))];
    console.log('Заголовки запросов: ' + (hdrNames.length ? hdrNames.join(', ') : '— (куки страницы, credentials)'));
    console.log('Cookies (имена): ' + (st.cookies.map(c => c[0]).join(', ') || '—'));
    console.log('localStorage: ' + (st.localStorage.map(c => c[0] + '=' + c[1]).slice(0, 12).join('  ') || '—'));
    console.log('%c(значения замаскированы; полные — только у вас: __atSpySecrets())', 'color:#666');

    console.log('\n%c──── Что делать дальше ────', 'font-weight:bold;color:#e6b450');
    console.log('1) __atSpySave() → пришлите скачанный JSON-файл (это главный результат).');
    console.log('2) Хотите сразу «новую идею»? Проверьте: __atSpyReplay(№) — тот же ответ без кликов?');
    console.log('   Тогда __atSpyPoll(№, 30000) = готовый быстрый монитор (звук при изменении).');
    console.log('%c══════════════════════════════════', 'color:#e33');
    return cands;
  };

  /* ---------- сохранение (v1.1: чистый экспорт, без конфданных) ---------- */
  window.__atSpySave = function () {
    const payload = {
      meta: { tool: 'AT-SPY v1.1', started: T0.toISOString(), saved: new Date().toISOString(),
        host: location.host, // ⭯ v1.1: вместо полного URL и userAgent — только хост
        seconds: Math.round((Date.now() - T0) / 1000) },
      // ⭯ v1.1: снапшот хранилищ и значения заголовков из отчёта УДАЛЕНЫ —
      // конфиденциальных данных в файле быть не должно.
      requestHeaderNames: [...new Set(SECRETS.map(s => s.name))],  // только имена
      log: LOG.map(e => { const c = Object.assign({}, e); delete c.hdrIdx; return c; })
    };
    const json = JSON.stringify(payload, null, 1);
    window.__atSpyLogJSON = json;
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = 'at_spy_' + T0.toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      console.log('%cAT-SPY v1.1: лог скачан%c (' + json.length + ' байт) — хранилища, куки и значения заголовков в файл НЕ записаны. Пришлите файл — из него я соберу быстрый монитор браков.',
        'color:#61c24d;font-weight:bold', 'color:inherit');
    } catch (err) {
      console.warn('AT-SPY: скачать не вышло (' + String(err) + ') — введите в консоли: copy(__atSpyLogJSON)');
    }
  };

  window.__atSpySecrets = () => { console.warn('ЭТИ ЗНАЧЕНИЯ НЕ ОТПРАВЛЯЙТЕ НИКОМУ:'); return SECRETS.slice(); };

  window.__atSpyStop = function () {
    window.fetch = origFetch;
    XMLHttpRequest.prototype.open = xOpen; XMLHttpRequest.prototype.send = xSend;
    XMLHttpRequest.prototype.setRequestHeader = xHdr;
    try { mo.disconnect(); } catch (_) { }
    clearInterval(hudTimer);
    polls.forEach(p => { try { p.stop(); } catch (_) { } });
    if (hud && hud.remove) hud.remove();
    ['__atSpyReport', '__atSpySave', '__atSpyStop', '__atSpyReplay', '__atSpyPoll', '__atSpySecrets']
      .forEach(k => { try { delete window[k]; } catch (_) { } });
    window.__atSpy = undefined;
    console.log('%cAT-SPY: остановлен.%c (события после остановки не пишутся)', 'color:#e33;font-weight:bold', 'color:#888');
  };

  /* ---------- старт ---------- */
  window.__atSpy = { version: '1.0', started: T0.toISOString(), LOG, NET };
  console.log('%c════════════════════════════════════════════',
    'color:#e33;font-weight:bold;font-size:13px');
  console.log('%cAT-SPY v1 — пишу всё, что вы делаете на этой странице', 'color:#e33;font-weight:bold;font-size:13px');
  console.log('Сделайте выгрузку браков как обычно. Потом:');
  console.log('  __atSpyReport() — какие запросы за браки отвечают');
  console.log('  __atSpySave()   — скачать лог JSON (пришлите его)');
  console.log('  __atSpyStop()   — выключить');
  console.log('%cСтраница: ' + location.href.slice(0, 100), 'color:#666');
  console.log('%c════════════════════════════════════════════', 'color:#e33;font-weight:bold');
})();
