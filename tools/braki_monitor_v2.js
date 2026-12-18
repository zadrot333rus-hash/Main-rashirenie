/* =====================================================================
 * AT-MON v2 — БЫСТРЫЙ МОНИТОРИНГ БРАКОВ (прямой API-пинг, без выгрузки)
 * Для портала ksupt.sldv.mosgortrans.com — вставить в DevTools-консоль
 * на ОТКРЫТОЙ странице портала (app.html), поверх модуля «Браки».
 * =====================================================================
 * КАК РАБОТАЕТ: повторяет ТОТ ЖЕ запрос, которым портал сам наполняет
 * список браков (POST /rest/jofl.getRows.aws, модуль oud.oud_rep_04),
 * каждые 60 с: один вызов ≈ 0.3–0.7 с. Никаких кликов, фильтров,
 * построения отчётов и Excel. Появился новый брак (новый incident_id)
 * → двойной звонок + строка в консоли + счётчик в HUD.
 *
 * КАК ПОЛЬЗОВАТЬСЯ:
 *   1. Открыть страницу портала (любую, главное — ту же, где «Браки»).
 *   2. F12 → Console → вставить ВЕСЬ этот файл → Enter.
 *      Монитор стартует сразу: окно «вчера 00:00 → сегодня 23:59»,
 *      проверка раз в 60 с. Первая проверка — базовая линия (без звука).
 *   3. Команды (можно прямо в консоли):
 *        __atMon.config({intervalSec:30})   — проверять раз в 30 с
 *        __atMon.config({daysBack:0})       — только сегодня
 *        __atMon.config({routes:['251']})   — следить только за 251-м
 *        __atMon.now()                      — проверить прямо сейчас
 *        __atMon.pause() / .resume()       — пауза / продолжить
 *        __atMon.save()                    — скачать отчёт (чистый)
 *        __atMon.stop()                    — выключить и убрать HUD
 *   4. Звук: браузер включает звук после первого клика на странице
 *      (политика автоплея). До клика — только строки в консоли и HUD.
 *   5. Если сессия портала истекла — HUD покажет «⚠ 401…», монитор
 *      продолжит попытки; перезайдите на портал и звук вернётся.
 *
 * ПРИВАТНОСТЬ ОТЧЁТА (важно!):
 *   Файл __atMon.save() содержит ТОЛЬКО операционные поля: дату
 *   наряда, маршрут, выход, смену, группу/вид брака, счётчики и
 *   тайминги проверок. В файл НЕ попадают: ФИО и табельные номера
 *   водителей, номера ТС, содержимое localStorage/cookies, заголовки
 *   запросов, userAgent, ответы сервера целиком. Авторизация и так
 *   едет в httpOnly-куках — их JavaScript не видит и в отчёт не несёт.
 *   Полные строки браков (с водителями) видны ТОЛЬКО в консоли на
 *   вашем экране и в отчёт не пишутся.
 * ===================================================================== */
(() => {
  'use strict';
  if (window.__atMon) {
    console.warn('%cAT-MON v2: уже запущен%c — сначала __atMon.stop() или обновите страницу',
      'color:#d90;font-weight:bold', 'color:inherit');
    return;
  }

  /* ---------- конфиг ---------- */
  const CFG = {
    intervalSec: 60,     // период проверки
    daysBack: 1,         // окно: с (сегодня-daysBack) 00:00 по сегодня 23:59
    routes: [],          // [] = все маршруты; ['251'] = только 251-й (по номеру)
    keepDays: 14,        // сколько дней помнить старые incident_id
    maxChecksInReport: 500
  };

  /* ---------- состояние ---------- */
  const T0 = new Date();
  const CHECKS = [];     // история проверок (для отчёта)
  const NEWITEMS = [];  // новые браки с момента старта (для отчёта)
  const SEEN = { ids: {} };  // incident_id → firstSeenTs (переживает перезапуск)
  let timer = null, busy = false, paused = false, stopped = false;
  let lastCount = null, lastErr = '', warm = false;
  let hud, hudTimer;

  const LS_SEEN = 'at_mon_seen_v2';
  const LS_ROUTES = 'at_mon_routes_v2';
  const API = '/rest/jofl.getRows.aws';

  /* ---------- утилиты ---------- */
  const hhmmss = () => new Date().toTimeString().slice(0, 8);
  const clip = (s, n) => (s == null) ? '' : String(s).slice(0, n);
  const dateStr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  function log(style, msg) {
    console.log('%c[' + hhmmss() + ']%c ' + msg, 'color:#888', style);
  }
  const ST_OK = 'color:#3a3';
  const ST_NEW = 'background:#d33;color:#fff;font-weight:bold;padding:1px 5px';
  const ST_WARN = 'color:#d90;font-weight:bold';
  const ST_INFO = 'color:#56b6f0';

  const plural = (n) => { const a = Math.abs(n) % 100, b = a % 10;
    return n + ' ' + (a >= 11 && a <= 14 ? 'браков' : b === 1 ? 'брак' : b >= 2 && b <= 4 ? 'брака' : 'браков'); };

  /* ---------- httpOnly-куки недоступны JS — гоняем fetch с credentials ---------- */
  function post(url, params) {
    const body = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&');
    return fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body
    }).then(r => r.text().then(t => ({ status: r.status, ok: r.ok, txt: t })));
  }

  /* ---------- окно дат ---------- */
  function windowAttr(routeIds) {
    const today = new Date();
    const from = new Date(today); from.setDate(from.getDate() - Math.max(0, CFG.daysBack));
    const attr = {
      BEGIN_DT: dateStr(from) + ' 00:00:00.0',
      END_DT: dateStr(today) + ' 23:59:59.9',
      f_list_tr_type_id: '$array[]',
      f_list_depo_id: '$array[]',
      f_arr_route_id: '$array[' + (routeIds || []).join(',') + ']',
      f_tt_out_num_NUMBER: '',
      f_dr_shift_num_NUMBER: '',
      f_list_tr_garage_num: '$array[]',
      f_weekday_INPLACE_K: 'EVERYDAY',
      f_arr_reason_item_id: '$array[]',
      f_list_driver_id: '$array[]',
      f_weekday_INPLACE_V: 'Все'
    };
    return attr;
  }

  /* ---------- маршрут: номер → route_id (по справочнику, кэш на день) ---------- */
  function resolveRoutes(nums) {
    const key = LS_ROUTES + '_' + dateStr(new Date());
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) { }
    const need = nums.filter(n => !cache || !(n in cache));
    if (!cache || need.length) {
      // справочник маршрутов тот же API: m=rts.f_routes_number
      return post(API, { m: 'rts.f_routes_number', attr: JSON.stringify(windowAttr([])) })
        .then(r => {
          let list = [];
          try { list = JSON.parse(r.txt); } catch (_) { }
          if (!Array.isArray(list) || !r.ok) throw new Error('справочник маршрутов: HTTP ' + r.status);
          const map = {};
          for (const row of list) if (row && row.route_num != null) map[String(row.route_num)] = row.route_id;
          try { localStorage.setItem(key, JSON.stringify(map)); } catch (_) { }
          cache = map;
          return nums.map(n => cache[String(n)]);
        });
    }
    return Promise.resolve(nums.map(n => cache[String(n)]));
  }

  /* ---------- память о виденных браках ---------- */
  function loadSeen() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_SEEN) || 'null');
      if (raw && raw.ids) SEEN.ids = raw.ids;
    } catch (_) { }
  }
  function pruneSeen() {
    const cutoff = Date.now() - CFG.keepDays * 86400000;
    let n = 0;
    for (const k in SEEN.ids) if (SEEN.ids[k] < cutoff) { delete SEEN.ids[k]; n++; }
    if (n) log('color:#666', '🧹 память: забыто ' + n + ' старых браков (>' + CFG.keepDays + ' дн.)');
  }
  function saveSeen() {
    try { localStorage.setItem(LS_SEEN, JSON.stringify(SEEN)); } catch (_) { }
  }

  /* ---------- звук ---------- */
  function beep(times) {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < times; i++) setTimeout(() => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ac.destination); o.start();
        g.gain.setValueAtTime(0.15, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
        o.stop(ac.currentTime + 0.2);
      }, i * 240);
      if (ac.state === 'suspended') ac.resume();
    } catch (_) { }
  }
  // прогреть звук первым кликом (политика автоплея)
  const warmFn = () => {
    warm = true;
    try { const ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (_) { }
    document.removeEventListener('click', warmFn, true);
  };
  document.addEventListener('click', warmFn, true);

  /* ---------- строка брака для консоли (полная — только вам на экран) ---------- */
  function rowLine(r) {
    const t = clip(r.dt_b_lose_rnd_oper || r.dt_b_lose_rnd || '', 16).slice(11, 16);
    return (r.route_num || '?') + ' вых.' + (r.tt_out_num || '?') + ' см.' + (r.shift_num || '?') +
      ' · ' + clip(r.order_date || '', 10).slice(0, 10) + ' ' + t +
      ' · ' + clip(r.inc_group_name || '', 30) + ' → ' + clip(r.inc_name || '', 40) +
      ' · ' + clip(r.driver_name || '', 40) + ' · ТС ' + (r.garage_num || '?') +
      ' · ' + Math.round((r.inc_duration || 0) / 60) + ' мин';
  }
  /* ---------- строка для ОТЧЁТА (без личных данных) ---------- */
  function rowPublic(r, ts) {
    return {
      incident_id: r.incident_id != null ? r.incident_id : null,
      order_date: clip(r.order_date, 10),
      route: r.route_num != null ? String(r.route_num) : null,
      out: r.tt_out_num != null ? Number(r.tt_out_num) : null,
      shift: r.shift_num != null ? Number(r.shift_num) : null,
      inc_group: clip(r.inc_group_name, 40),
      inc_name: clip(r.inc_name, 60),
      firstSeen: new Date(ts).toISOString()
    };
  }

  /* ---------- HUD ---------- */
  function hudLine(s) {
    if (hud) hud.querySelector('#atmon-hud-line').innerHTML = s;
  }
  function hudUpdate() {
    if (!hud) return;
    const next = timer && !paused && !busy ?
      ' · след. через ' + Math.max(0, Math.round((nextAt - Date.now()) / 1000)) + ' с' : '';
    const status = paused ? '⏸ пауза' : (stopped ? '⏹ стоп' : (lastErr ? '⚠ ' + lastErr : '🟢 ОК'));
    hudLine('<b>' + status + '</b> | браков в окне: ' + (lastCount == null ? '—' : lastCount) +
      ' | новых с запуска: ' + NEWITEMS.length + next);
  }
  try {
    hud = document.createElement('div');
    hud.id = 'atmon-hud';
    hud.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#12121a;color:#ddd;' +
      "font:12px/1.5 Consolas,monospace;border:1px solid #e6b450;border-radius:8px;padding:8px 10px;opacity:.95;user-select:none;max-width:420px";
    hud.innerHTML = '<div id="atmon-hud-line">🟢 AT-MON v2 — старт…</div>' +
      '<div style="margin-top:6px"><button id="atmon-b-p" style="margin-right:6px">⏸ Пауза</button>' +
      '<button id="atmon-b-s" style="margin-right:6px">💾 Отчёт</button>' +
      '<button id="atmon-b-n" style="margin-right:6px">⚡ Сейчас</button> <button id="atmon-b-x">ⓧ</button></div>';
    hud.querySelector('#atmon-b-p').onclick = () => window.__atMon[paused ? 'resume' : 'pause']();
    hud.querySelector('#atmon-b-s').onclick = () => window.__atMon.save();
    hud.querySelector('#atmon-b-n').onclick = () => window.__atMon.now();
    hud.querySelector('#atmon-b-x').onclick = () => window.__atMon.stop();
    (document.body || document.documentElement).appendChild(hud);
    hudTimer = setInterval(hudUpdate, 1000);
  } catch (_) { /* без DOM — только консоль */ }

  /* ---------- главная проверка ---------- */
  let nextAt = 0;
  function check(manual) {
    if (busy || stopped) return;
    busy = true;
    const t0 = Date.now();
    const routeNums = (CFG.routes || []).map(String);
    const go = (ids) => {
      const attr = windowAttr(ids || []);
      return post(API, { m: 'oud.oud_rep_04', attr: JSON.stringify(attr) })
        .then(r => {
          const ms = Date.now() - t0;
          if (!r.ok) throw new Error('HTTP ' + r.status);
          let rows = null;
          try { rows = JSON.parse(r.txt); } catch (_) { }
          if (!Array.isArray(rows)) throw new Error('ответ не похож на список браков');
          const rec = { ts: new Date().toISOString(), status: r.status, ms, rows: rows.length, new: 0 };
          lastCount = rows.length; lastErr = '';
          // базовая линия при первом знакомстве
          const known = Object.keys(SEEN.ids).length;
          if (!known) {
            for (const r2 of rows) if (r2.incident_id != null) SEEN.ids[r2.incident_id] = Date.now();
            saveSeen();
            log(ST_OK, 'базовая линия: ' + plural(rows.length) + ' в окне ' +
              attr.BEGIN_DT.slice(0, 10) + '…' + attr.END_DT.slice(0, 10) +
              ' (звука не будет — это старт). Слежу каждые ' + CFG.intervalSec + ' с.');
            if (rows.length) console.table(rows.map(r => ({
              'маршрут': r.route_num, 'выход': r.tt_out_num, 'смена': r.shift_num,
              'дата': clip(r.order_date, 10), 'брак': clip(r.inc_name, 38),
              'водитель': clip(r.driver_name, 26), 'ТС': r.garage_num
            })));
          } else {
            const fresh = rows.filter(r2 => r2.incident_id != null && !(r2.incident_id in SEEN.ids));
            const gone = Object.keys(SEEN.ids).filter(id => !rows.some(r2 => String(r2.incident_id) === String(id))).length;
            for (const r2 of fresh) {
              SEEN.ids[r2.incident_id] = Date.now();
              NEWITEMS.push(rowPublic(r2, Date.now()));
              log(ST_NEW, '🔔 НОВЫЙ БРАК: ' + rowLine(r2));
              console.log('%c     (полная строка — только у вас на экране, в отчёт она не попадает)',
                'color:#666');
              console.dir(r2);
            }
            if (fresh.length) { rec.new = fresh.length; saveSeen(); beep(2); }
            else log(ST_OK, 'без изменений (' + plural(rows.length) + ', ' + ms + ' мс' +
              (gone ? ', ушло/закрыто: ' + gone : '') + ')');
          }
          CHECKS.push(rec);
          if (CHECKS.length > CFG.maxChecksInReport) CHECKS.shift();
        });
    };
    let chain;
    if (routeNums.length) {
      chain = resolveRoutes(routeNums).then(ids => {
        if (ids.some(x => x == null)) {
          log(ST_WARN, '⚠ не нашёл route_id для: ' + routeNums.filter((n, i) => ids[i] == null).join(', ') +
            ' — показываю ВСЕ маршруты');
          return go([]);
        }
        return go(ids);
      });
    } else chain = go([]);
    chain.catch(err => {
      const msg = String(err && err.message || err);
      lastErr = clip(msg, 26);
      CHECKS.push({ ts: new Date().toISOString(), error: clip(msg, 120) });
      log(ST_WARN, '⚠ проверка не удалась: ' + msg + ' — продолжаю попытки. ' +
        'Если это 401/403 — перезайдите на портал, монитор подхватит сессию сам.');
    });
    chain.then(() => { busy = false; nextAt = Date.now() + CFG.intervalSec * 1000; if (manual) hudUpdate(); });
  }

  /* ---------- планировщик ---------- */
  function schedule() {
    clearInterval(timer);
    timer = setInterval(() => { if (!paused) { check(); } }, CFG.intervalSec * 1000);
    nextAt = Date.now() + CFG.intervalSec * 1000;
  }

  /* ---------- API монитора ---------- */
  window.__atMon = {
    config(opts) {
      if (opts && opts.intervalSec != null) CFG.intervalSec = Math.max(10, Number(opts.intervalSec) || 60);
      if (opts && opts.daysBack != null) CFG.daysBack = Math.max(0, Number(opts.daysBack) || 0);
      if (opts && opts.routes != null) CFG.routes = (Array.isArray(opts.routes) ? opts.routes : [opts.routes]).map(String);
      if (opts && opts.keepDays != null) CFG.keepDays = Math.max(1, Number(opts.keepDays) || 14);
      log(ST_INFO, 'настройки: интервал ' + CFG.intervalSec + ' с · окно ' + CFG.daysBack +
        '+1 дн. · маршруты: ' + (CFG.routes.length ? CFG.routes.join(', ') : 'все'));
      if (opts && (opts.intervalSec != null)) schedule();
      // смена окна/маршрутов — разово подчищать «новые» не нужно, id и так в памяти
      return Object.assign({}, CFG);
    },
    now() { check(true); return 'проверяю…'; },
    pause() { paused = true; log(ST_INFO, '⏸ пауза (таймер жив, проверки остановлены)'); hudUpdate(); },
    resume() { paused = false; log(ST_INFO, '▶ продолжаю'); hudUpdate(); },
    save() {
      const payload = {
        meta: {
          tool: 'AT-MON v2', started: T0.toISOString(), saved: new Date().toISOString(),
          host: location.host, // только хост, без полного URL
          window: CFG.daysBack + 1 + ' дн.', intervalSec: CFG.intervalSec,
          routes: CFG.routes, checks: CHECKS.length
        },
        checks: CHECKS,
        newItems: NEWITEMS,
        privacy: 'В отчёте только операционные поля (дата/маршрут/выход/смена/группа брака). ' +
          'Без ФИО и табельных номеров водителей, номеров ТС, куков, хранилищ, заголовков, ' +
          'userAgent и тел ответов. Авторизация — httpOnly-куки, недоступные JS.'
      };
      const json = JSON.stringify(payload, null, 1);
      window.__atMonJSON = json;
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        a.download = 'at_mon_' + dateStr(new Date()) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        console.log('%cAT-MON v2: отчёт скачан%c (' + json.length + ' байт). Конфиденциальных данных в нём нет — ' +
          'можно присылать как есть.', 'color:#61c24d;font-weight:bold', 'color:inherit');
      } catch (err) {
        console.warn('AT-MON v2: скачать не вышло (' + String(err) + ') — copy(__atMonJSON)');
      }
    },
    stop() {
      stopped = true;
      clearInterval(timer); clearInterval(hudTimer);
      saveSeen();
      if (hud && hud.remove) hud.remove();
      delete window.__atMon; delete window.__atMonJSON;
      console.log('%cAT-MON v2: остановлен.%c Память о браках сохранена — при повторном запуске ' +
        'лишнего звука не будет.', 'color:#e6b450;font-weight:bold', 'color:#888');
    }
  };

  /* ---------- старт ---------- */
  loadSeen();
  pruneSeen();
  console.log('%c════════════════════════════════════════════', 'color:#e6b450;font-weight:bold;font-size:13px');
  console.log('%cAT-MON v2 — быстрый монитор браков (прямой API-пинг)', 'color:#e6b450;font-weight:bold;font-size:13px');
  console.log('Портал: ' + location.host + ' · API: POST /rest/jofl.getRows.aws (oud.oud_rep_04)');
  console.log('Окно: ' + CFG.daysBack + '+1 день · интервал: ' + CFG.intervalSec + ' с · маршруты: ' +
    (CFG.routes.length ? CFG.routes.join(', ') : 'все'));
  console.log('Первая проверка — базовая линия (без звука). Дальше:');
  console.log('  __atMon.config({intervalSec:30, routes:["251"]})  — подстроить');
  console.log('  __atMon.now() · .pause() · .resume() · .save() · .stop()');
  console.log('Отчёт save() — без конфиденциальных данных (см. шапку файла).');
  if (!warm) console.log('%cЗвук включится после первого клика на странице (политика браузера).', 'color:#d90');
  console.log('%c════════════════════════════════════════════', 'color:#e6b450;font-weight:bold');
  check();
  schedule();
})();
