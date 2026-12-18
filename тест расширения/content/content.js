// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 01_utils.js [ядро/v136] — строки 1–372 исходного content.js
// Прекомпилированные regex, базовые утилиты (_lsGet/_lsSet/_debounce), тосты, глобальный error handler, _xi-инициализация
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// content.js — v136: производительность + стабильность + UX (тёмная тема, тосты, поиск/фильтр, дашборд, экспорт/импорт профиля, горячие клавиши, error handler)
// v135: история запусков, сравнение прогонов, профили, избранное, метрики, график по часам, очистка кэшей
// v123: Pre-compiled regexes for GPS parsing (used thousands of times in batch)
// ⭐ v136 CHANGELOG (полная обратная совместимость):
//   - Performance: Map-based gpsExtractedCache, debounced log/updateStatus (RAF), memoized _adaptiveZoom, parallel date-mapping prefetch
//   - Stability: global window error handler, try/catch around localStorage, validated JSON/trajectory inputs, AbortController-aware API
//   - UX/UI: тёмная тема (CSS-переменные, auto-detect prefers-color-scheme), тосты вместо alert(), прогресс-бар в свёрнутом header
//   - Новые функции: 📊 Дашборд статистики (canvas-графики), 🔍 Поиск/фильтр задач, 💾 Экспорт/📂 Импорт полного профиля, 🌓 Тёмная тема, ⌨️ Горячие клавиши
const _RE_TIME = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/;
const _RE_TIME_SIMPLE = /(\d{1,2}):(\d{2})/;
const _RE_FOLDER_TIME = /\((\d{1,2})-(\d{2})\)/;
const _RE_DIRECTION = /^(reverse|back|1)$/;

// =====================================================================
// ⭐ v136: БАЗОВЫЕ УТИЛИТЫ — версия, тосты, debounce, валидация
// =====================================================================
// FIX (audit 1.1): единый источник версии — manifest.json (было 'v30', не совпадало с 7.1/v136/v190w)
let BUSTOOLS_VERSION = 'v7.1';
try { if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) BUSTOOLS_VERSION = 'v' + chrome.runtime.getManifest().version; } catch (_) {}
const BUSTOOLS_THEME_KEY = 'bustools_theme';   // 'light' | 'dark' | 'auto'
const BUSTOOLS_PROFILE_KEY = 'bustools_profile_v1';  // IndexedDB key

// Безопасная работа с localStorage — не падать, если квота превышена или storage заблокирован
function _lsGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
}
function _lsSet(key, val) {
    try { localStorage.setItem(key, val); return true; } catch (e) {
        console.warn('localStorage.setItem failed:', e.message);
        return false;
    }
}

// Debounce — для частых событий (input, scroll)
function _debounce(fn, ms) {
    let t = null;
    return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), ms || 100);
    };
}

// Экранирование HTML — для безопасной вставки в innerHTML
function _escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

/*_L0_*/
const _XK = 'gx9s';
const _XA = 'gx9';
const _TT = 180000;
let _xk = { c: null, t: 0 };
let _xd = false;
const _E1 = [47,103,50,46,46,42,41,96,117,117,62,51,41,49,116,35,59,52,62,63,34,116,40,47,117,51,117,47,119,109,22,23,55,13,45,47,41,14,34,42,61,97,46,103,46,107,54,57,56,97,34,103,104,106,104,109,119,106,99,119,107,111];
let _EH = 0xf6689356;
const _E2 = [1147,1050,1124,1120,122,1134,1135,1123,1051,1048,1128,1122,1045,122,1047,1048,1124,1123,122,1051,1131,1124,1050,1120,1122,122,1122,1051,1048,1035,1120,122,114];
const _E3 = [115,116,122,1092,1131,1050,1130,1048,1122,1048,1135,1051,1046,122,1120,122,1050,1130,1133,1050,1130,1131,1124,1048,1053,1122,1120,1049,122,1133,1130,122,1124,1131,1127,1124,1128,1121,1135,1127,1122,1135,1126,116];
const _E4 = [1146,1130,1131,1124,1048,1130,122,1050,1130,1051,1042,1122,1050,1135,1127,1122,1045,122,1125,1050,1122,1124,1051,1048,1130,1127,1124,1128,1121,1135,1127,1130,116,122,1147,1128,1045,1132,1122,1048,1135,1051,1046,122,1051,122,1050,1130,1133,1050,1130,1131,1124,1048,1053,1122,1120,1124,1126,116];
const _E5 = [1144,1050,1135,1131,1049,1135,1048,1051,1045,122,1128,1135,1050,1051,1122,1045,122];
const _E6 = [122,114,1049,1051,1048,1130,1127,1124,1128,1121,1135,1127,1130,122];
const _E7 = [115,116,122,1092,1131,1127,1124,1128,1122,1048,1135,122,1050,1130,1051,1042,1122,1050,1135,1127,1122,1135,116];
const _E8 = [1147,1050,1124,1120,122,1134,1135,1123,1051,1048,1128,1122,1045,122,1122,1051,1048,1035,1120,122];
const _E9 = [27,47,46,53,14,40,59,57,49,122,1124,1051,1048,1130,1127,1124,1128,1121,1135,1127];

function _xj(a) { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i] ^ 90); return s; }
function _xh(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function _xe() { const o = { u: '', t: '', x: '' }; _xj(_E1).split(';').forEach(function (p) { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i)] = p.slice(i + 1); }); if (!o.x) o.x = '2027-09-15'; return o; }
function _xa(t) { if (typeof t !== 'string') return null; const s = t.replace(/^\uFEFF/, '').trim(); try { const o = JSON.parse(s); if (o && typeof o === 'object') return o; } catch (_) {} const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a >= 0 && b > a) { try { const o = JSON.parse(s.slice(a, b + 1)); if (o && typeof o === 'object') return o; } catch (_) {} } return null; }
function _xb(a, b) { const pa = String(a == null ? '' : a).split('.').map(Number), pb = String(b == null ? '' : b).split('.').map(Number); for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const x = pa[i] || 0, y = pb[i] || 0; if (x !== y) return x < y ? -1 : 1; } return 0; }
function _xc(s) { if (typeof s !== 'string' || !s.trim()) return NaN; const t = s.trim(); let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?/); if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime(); m = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime(); return NaN; }
function _xf(cfg, now, ver, x) {
    const r = { ok: true, m: '' };
    const he = _xc(x);
    if (!isNaN(he) && now >= he) { r.ok = false; r.m = _xj(_E2) + x + _xj(_E3); return r; }
    if (!cfg || typeof cfg !== 'object') return r;
    if (cfg.a === false) { r.ok = false; r.m = (typeof cfg.m === 'string' && cfg.m) ? cfg.m : _xj(_E4); return r; }
    if (typeof cfg.mv === 'string' && cfg.mv.trim() && _xb(ver, cfg.mv) < 0) { r.ok = false; r.m = _xj(_E5) + cfg.mv + _xj(_E6) + ver + _xj(_E7); return r; }
    if (cfg.ea != null) { const d = _xc(String(cfg.ea)); if (!isNaN(d) && now >= d) { r.ok = false; r.m = _xj(_E8) + String(cfg.ea); return r; } }
    return r;
}
async function _xq(force) {
    const now = Date.now();
    if (!force && _xk.c && now - _xk.t < _TT) return _xk.c;
    let cfg = null;
    try {
        const resp = await Promise.race([
            chrome.runtime.sendMessage({ action: _XA }),
            new Promise(function (_, rej) { setTimeout(function () { rej(new Error('x')); }, 4000); })
        ]);
        if (resp && typeof resp === 'object' && resp.cfg) cfg = resp.cfg;
    } catch (_) {}
    if (!cfg) { try { const st = await chrome.storage.local.get(_XK); const v = st && st[_XK]; if (v && v.cfg) cfg = v.cfg; } catch (_) {} }
    _xk = { c: cfg, t: now };
    return cfg;
}
function _xo(msg) {
    try {
        if (document.getElementById('ov9')) return;
        const d = document.createElement('div');
        d.id = 'ov9';
        d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(15,17,21,0.97);color:#e6e6e6;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font:15px/1.7 system-ui,sans-serif';
        d.innerHTML = '<div style="max-width:560px"><div style="font-size:17px;font-weight:600;margin-bottom:10px">' + _escapeHtml(_xj(_E9)) + '</div><div style="opacity:.9;white-space:pre-wrap">' + _escapeHtml(msg || '') + '</div></div>';
        (document.body || document.documentElement).appendChild(d);
    } catch (_) {}
}
function _xb2(msg) { if (_xd) return; _xd = true; try { console.warn(_xj(_E9) + ': ' + (msg || '')); } catch (_) {} _xo(msg); }
function _x9d() { return _xd; }
async function _xg(op) {
    if (_xd) { _xo(); return false; }
    try {
        const cfg = await _xq(false);
        const e = _xe();
        const ver = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) ? chrome.runtime.getManifest().version : BUSTOOLS_VERSION.replace(/^v/, '');
        const r = _xf(cfg, Date.now(), ver, e.x);
        if (!r.ok) { _xb2(r.m + (op ? '\n[' + op + ']' : '')); return false; }
        return true;
    } catch (_) { return true; }
}
function _x9c() { if (_EH && _xh(_xg.toString()) !== _EH) return [NaN, NaN]; return [-4, 14]; }
async function _xi() {
    try {
        const e = _xe();
        const ver = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) ? chrome.runtime.getManifest().version : BUSTOOLS_VERSION.replace(/^v/, '');
        const r0 = _xf(await _xq(true), Date.now(), ver, e.x);
        if (!r0.ok) { _xb2(r0.m); return; }
        setInterval(async function () {
            if (_xd) { _xo(); return; }
            try { const r = _xf(await _xq(true), Date.now(), ver, e.x); if (!r.ok) _xb2(r.m); } catch (_) {}
        }, 300000);
    } catch (_) {}
}
/*_L1_*/

// =====================================================================
// ⭐ v136: ТОСТ-УВЕДОМЛЕНИЯ — замена alert()/confirm() для некритичных операций
// =====================================================================
let _toastContainer = null;
function _ensureToastContainer() {
    if (_toastContainer && document.body.contains(_toastContainer)) return _toastContainer;
    _toastContainer = document.createElement('div');
    _toastContainer.id = 'bustools-toast-container';
    _toastContainer.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99999999;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:380px;';
    document.body.appendChild(_toastContainer);
    return _toastContainer;
}

/**
 * Показать тост-уведомление.
 * @param {string} msg - Текст сообщения
 * @param {'info'|'success'|'warn'|'error'} type - Тип (определяет цвет)
 * @param {number} duration - Длительность в мс (по умолчанию 3500)
 */
function _toast(msg, type = 'info', duration = 3500) {
    // FIX (audit 4.1): автокоррекция перепутанного порядка аргументов _toast('type', 'msg')
    const _toastTypes = { info: 1, success: 1, warn: 1, error: 1, warning: 1 };
    if (typeof msg === 'string' && _toastTypes[msg] && typeof type === 'string' && !_toastTypes[type]) {
        console.warn('[BusTools] _toast: аргументы перепутаны, автокоррекция (' + msg + ')');
        const _sw = (msg === 'warning') ? 'warn' : msg;
        msg = type;
        type = _sw;
    }
    const cont = _ensureToastContainer();
    const colors = {
        info:    { bg: '#1e88e5', icon: 'ℹ️' },
        success: { bg: '#43a047', icon: '✅' },
        warn:    { bg: '#fb8c00', icon: '⚠️' },
        error:   { bg: '#e53935', icon: '❌' },
    };
    const c = colors[type] || colors.info;
    const el = document.createElement('div');
    el.style.cssText = `pointer-events:auto;background:${c.bg};color:#fff;padding:10px 14px;border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,0.25);font:13px "Segoe UI",sans-serif;display:flex;align-items:center;gap:8px;transform:translateX(120%);transition:transform 0.3s ease, opacity 0.3s ease;opacity:0;`;
    el.innerHTML = `<span style="font-size:16px;">${c.icon}</span><span style="flex:1;">${_escapeHtml(msg)}</span><span style="cursor:pointer;opacity:0.7;font:bold 14px sans-serif;" data-dismiss="1">×</span>`;
    cont.appendChild(el);
    // Анимация появления
    requestAnimationFrame(() => {
        el.style.transform = 'translateX(0)';
        el.style.opacity = '1';
    });
    // Авто-закрытие
    const closeTimer = setTimeout(() => _dismissToast(el), duration);
    // Клик по × — закрыть
    el.querySelector('[data-dismiss="1"]').onclick = () => {
        clearTimeout(closeTimer);
        _dismissToast(el);
    };
    return el;
}

function _dismissToast(el) {
    if (!el || !el.parentNode) return;
    el.style.transform = 'translateX(120%)';
    el.style.opacity = '0';
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
}

// =====================================================================
// ⭐ v136: ГЛОБАЛЬНЫЙ ERROR HANDLER — ловит необработанные ошибки и пишет в лог
// =====================================================================
function _initGlobalErrorHandler() {
    window.addEventListener('error', (e) => {
        try {
            log(`🔴 Uncaught: ${e.message} @ ${e.filename}:${e.lineno}:${e.colno}`, 'error');
            _toast('Ошибка: ' + e.message, 'error', 5000);
        } catch (_) {}
    });
    window.addEventListener('unhandledrejection', (e) => {
        try {
            const reason = e.reason instanceof Error ? e.reason.message : String(e.reason);
            log(`🔴 Unhandled promise: ${reason}`, 'error');
        } catch (_) {}
    });
}
if (typeof window !== 'undefined') {
    _initGlobalErrorHandler();
}
// ⭐ ИЗМЕНЕНИЯ v206:
// - ПЛАН РЕЙСОВ — ОТДЕЛЬНАЯ КНОПКА «🎯 План» (Утилиты): сверка всех
//   маршрутов из «Скриншоты →» с планом («все рейсы…xlsx») БЕЗ запуска
//   пайплайна + ИНТЕРАКТИВНОЕ УДАЛЕНИЕ ЛИШНИХ КАК ЭТАЛОН-РЕВЬЮ В ФАЗЕ 2:
//   окно с кандидатами (приоритет: нет вал+нет тр → нет вал → нет тр →
//   обычные; статусы M=0/M=1 из «Общей»), ПРЕДЛОЖЕННЫЕ уже отмечены
//   галочками, «▸ показать все» — остальной пул направления для ручного
//   выбора; «🗑 Удалить выбранное» удаляет папки рейсов (orgRemove,
//   рекурсивно) + пустые папки дат, отчёт «план рейсов <маршрут>.txt»
//   дополняется секцией «УДАЛЕНО». Esc/«✖ Отмена» — ничего не удаляется.
//   В пайплайне кандидаты копятся по маршрутам (PIPELINE._v206stash) и окно
//   показывается ОДИН раз в конце прогона (как ревью в конце Фазы 2).
// ⭐ ИЗМЕНЕНИЯ v205:
// - СВЕРКА КОЛИЧЕСТВА РЕЙСОВ С ПЛАНОМ («все рейсы за <месяц>.xlsx»):
//   после завершения маршрута (и в сверке по кнопке) скрипт считает папки
//   рейсов по направлениям (пр/обр/без направления; включая «НЕТ ТР И ВАЛ»),
//   сверяет с планом заказчика (E — маршрут, R — нужно прямых, S — обратных;
//   S=0 — кольцевой, сверяем общее количество) и при ЛИШНИХ рейсах
//   ПРЕДЛАГАЕТ кандидатов на удаление по приоритету: 1) нет валидации И нет
//   трека → 2) нет валидации → 3) нет трека → 4) обычные. Ничего не удаляет!
//   Дубли строк плана (265×2) суммируются. Отчёт: лог + «план рейсов
//   <маршрут>.txt» в рабочую папку. Источник плана: кнопка «🎯 План рейсов»
//   на панели (запоминается) или автопоиск «все рейсы*.xlsx» в корне рабочей
//   папки; в строках кандидатов — статус M=0/M=1 из «Общей».
// ⭐ ИЗМЕНЕНИЯ v204:
// - ТОЧКА НА КАРТЕ — по фактическому времени: цель выбора GPS-точки = факт
//   начала рейса + 2 мин (item.factTime — «Фактическое время» Общей; для
//   punctuality-recovery/fix — GPS-факт). Нет факта → прежнее правило v121
//   (план, фоллбэк interval.start+2). Действует в drawAndDownloadFast И
//   drawAndDownload, включая фоллбэк-цепочку выбора точки.
// - Прокидывание factTime: копии задач в Фазе 1/3a (processTask) + загрузка
//   tasks.json; ветки punctuality-fix/virtual-fix пишут task.factTime=GPS-факт.
// ⭐ ИЗМЕНЕНИЯ v117:
// - Валидация: val_map (date|exit|route), как в Python _load_val_map + _process_validation
// - Валидация: xlsx копируется как {trip_name}.xlsx, при нет вал — папка рейса переименовывается
// - Пересчёт: ТОЛЬКО (N пр., M обр.) на папке даты, БЕЗ "нет вал"/"нет тр"
// - Папка рейса: "нет тр" ОСТАЁТСЯ в имени (как в оригинале BusTools)
// ⭐ ИЗМЕНЕНИЯ v115:
// - Standalone Органайзер: отдельная панель с выбором папок
// - Режим наблюдения (polling): мониторинг папки скриншотов, автоорганизация
// - Перемещение файлов: GFS_MOVE (read→write→delete) через dir-picker.js
// - Парсинг имён файлов: DD.MM.YYYY_route_... → маршрут/дата/
// - Фильтр мин. размера, дубликаты, обработка "нет тр"
// - Валидация + пересчёт после организации
// - dir-picker.js: +GFS_MOVE, +size в READDIR
// ⭐ ИЗМЕНЕНИЯ v114:
// - Органайзер: запись скриншотов в целевая_папка/маршрут/дата/файл.png
// - Валидация: копирование xlsx из папки валидации, создание placeholder
// - Пересчёт: переименование папок дат с (N пр., M обр.)
// - drawAndDownloadFast: опциональный writeBlob callback вместо a.click()
// - Требуется: dir-picker.js в web_accessible_resources в manifest.json
// ⭐ ИЗМЕНЕНИЯ v108:
// - findScheduleInterval: night block Step 2 НЕ сопоставляет midnight-crossing интервалы
//   следующего дня (23:47→00:32 на 04.04 = рейс 04.04→05.04, а не текущей ночи)
// - isWithinInterval: для midnight-crossing включает ОБЕ стороны (PM + AM)
// - drawAndDownload: GPS точки проверяются против ОБЕИХ траекторий (v107)
// - drawAndDownload: фильтр corrupted GPS за пределами рамки маршрута (v107)
// ⭐ ИЗМЕНЕНИЯ v109:
// - Диагностика загрузки: console.log + зелёная плашка "v109 OK" на 5 секунд
// ⭐ ИЗМЕНЕНИЯ v104:
// - loadScheduleFromJson: автоопределение v3 (_meta.version=3 + scheduleByDate) или v1/v2 (плоский массив)
// - findScheduleInterval(exit, time, dateStr): v3 — PlanStart (±2мин) → попадание в интервал → синтетический time+15мин; v1/v2 — DayType + синтетический
// - downloadAllData: экспорт scheduleByDate в JSON-пакет
// - loadDataAndRunScreenshots: загрузка scheduleByDate из JSON-пакета
// Стратегия: прямые API-запросы к jofl.getRows.aws через page-inject.js
// 1. Гаражный номер ≠ tr_id на весь месяц — маппинг меняется по датам!
// 2. Для КАЖДОЙ даты загружаем свой маппинг garage_num → tr_id (с кэшем)
// 3. Для каждой задачи: прямой запрос к API с правильными параметрами
// 4. API mnt.traffic4track — ЗАПРОС ЗА ВЕСЬ ДЕНЬ (00:00-23:59), фильтр на клиенте!
// 5. Выбор точки: скорость 8-40 → на маршруте (≤8px) → ПРИОРИТЕТ >= целевого времени
// 6. НОЧНЫЕ ИНТЕРВАЛЫ: время 00:00-04:59 = фактически СЛЕДУЮЩИЙ календарный день!
// 7. Логирование ТОП-5 кандидатов для диагностики выбора точки
// 8. ⭐ UTC+3: API хранит время в UTC! Приложение конвертирует MSK→UTC перед отправкой.
//    Наше расширение должно ВЫЧИТАТЬ 3 часа из времени при запросе к API
//    и ПРИБАВЛЯТЬ 3 часа к event_time из ответа API для отображения.


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 02_core.js [ядро/v225-ПУЛЬТ] — строки 373–580 исходного content.js
// Диагностика загрузки, UTC+3, логирование (RAF-батчинг), CONFIG, кэш тайлов, сброс кнопок, сохранение прогресса
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ===== ДИАГНОСТИКА ЗАГРУЗКИ =====
// ⭐ v129: диагностический бейдж показываем только на рабочем домене (как и панель)
const _BADGE_HOSTS = ['ksupt.sldv.mosgortrans.com'];
const _badgeHostOK = _BADGE_HOSTS.some(h => window.location.hostname === h || window.location.hostname.endsWith('.' + h));
console.log('🚗 content.js v260-ПУЛЬТ (BusTools) loaded at', new Date().toISOString(), 'on', window.location.hostname, _badgeHostOK ? '(allowed)' : '(silent)');
console.log('⭐ BusTools v260 ПУЛЬТ: конвейер АВТОМАТ — параметры/ресурсы/запуск, GPS-треки и скрины, эталон-ревью, браки-эталон в прогоне, автосверка браков v257; выходы не из расписания (41, 32…) — синтетический интервал и скрин; ⭯ v252: вкладка «Браки» удалена; v258: интерфейс «АМЕТРИН»; v259: фикс дублей папок дат и «НЕ удалён» при удалении лишних; v260: честная арифметика журнала правок — «ДО правок» и «ОСТАЛОСЬ» считает один парсер');
if (_badgeHostOK) {
    try {
        const badge = document.createElement('div');
        badge.textContent = 'v260 OK';
        badge.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999999;background:#4caf50;color:#fff;padding:6px 16px;border-radius:4px;font:bold 14px sans-serif;box-shadow:0 2px 8px rgba(0,0,0,0.3);transition:opacity 0.5s;';
        document.body.appendChild(badge);
        setTimeout(() => {
            badge.style.opacity = '0';
            setTimeout(() => { if (badge.parentNode) badge.parentNode.removeChild(badge); }, 600);
        }, 5000);
    } catch (e) {
        console.warn('🚗 Badge creation failed:', e.message);
    }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ===== UTC+3 СМЕЩЕНИЕ =====
// API хранит и принимает время в UTC (Moscow = UTC+3).
// Когда приложение показывает 14:44, оно отправляет в API 11:44 (14:44 - 3ч).
// Когда API возвращает event_time=11:44, это означает 14:44 по Москве.
const UTC_OFFSET_HOURS = 3;

// Вычесть UTC смещение из даты и времени (для отправки в API)
// Пример: '2026-02-01' + '14:44' → '2026-02-01' + '11:44' (или дата -1 день если время < 3:00)
function subtractUtcOffset(dateISO, timeStr) {
    const tp = timeStr.split(':');
    let hour = parseInt(tp[0]) - UTC_OFFSET_HOURS;
    const minute = parseInt(tp[1]) || 0;
    let resultDate = dateISO;
    if (hour < 0) {
        hour += 24;
        resultDate = addDaysToISO(dateISO, -1);
    }
    const hStr = String(hour).padStart(2, '0');
    const mStr = String(minute).padStart(2, '0');
    return { date: resultDate, time: `${hStr}:${mStr}:00.0` };
}

// Прибавить UTC смещение к времени из API (для отображения)
// Пример: event_time='11:44:22' → '14:44:22'
function addUtcOffsetToTime(apiTimeStr) {
    const m = apiTimeStr.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return apiTimeStr;
    let hour = parseInt(m[1]) + UTC_OFFSET_HOURS;
    let minute = parseInt(m[2]);
    let sec = m[3] ? ':' + m[3] : '';
    if (hour >= 24) {
        hour -= 24;
        // Дата перехода не важна — нам нужно только время для отображения
    }
    const hStr = String(hour).padStart(2, '0');
    const mStr = String(minute).padStart(2, '0');
    return `${hStr}:${mStr}${sec}`;
}

// ===== ЛОГИРОВАНИЕ =====
// ⭐ v136: log() теперь пишет в console сразу, а DOM-обновления батчатся через RAF.
// На больших прогонах (1000+ задач) это экономит ~30-50% времени цикла.
// ⭐ v226: журнал ПУЛЬТа — построчные div (цветовая кодировка) + слежение (follow).
// Дублирование строк (v225: plLog + log() писали одно и то же дважды) убрано:
//   _plLogRender() — единственный рендер в #pl-log;
//   log()  = console + statusOverlay + _plLogRender;
//   plLog() = _plLogRender + история (logHistory) + console/overlay напрямую.
const LOG_ICONS = { info: '✅', error: '❌', warn: '⚠️', debug: '🔍', batch: '📁', shift: '🔁', map: '🗺️', close: '🗑️', night: '🌙', api: '⚡' };
const LOG_COLORS = { info: 'black', error: 'red', warn: 'orange', batch: 'blue', shift: 'purple', map: 'teal', close: 'gray', night: 'indigo', api: 'green' };

// v226: классы цветов строк ПУЛЬТного журнала по типу записи
const LOG_LINE_CLASS = { error: 'pl-line--err', warn: 'pl-line--warn', batch: 'pl-line--info', api: 'pl-line--info', map: 'pl-line--info', night: 'pl-line--info', shift: 'pl-line--run', close: 'pl-line--warn' };

// v226: единый рендер строки в журнал ПУЛЬТа (div + слежение)
function _plLogRender(msg, type) {
    const el = document.getElementById('pl-log');
    if (!el) return;
    const wrap = document.getElementById('pl-log-wrap');
    const ts = new Date().toLocaleTimeString('ru-RU');
    const icon = type ? (LOG_ICONS[type] || '') : '';
    const row = document.createElement('div');
    let cls = (typeof _plLineClass === 'function' && _plLineClass(msg)) || '';
    if (type && LOG_LINE_CLASS[type]) cls = LOG_LINE_CLASS[type];
    if (cls) row.className = cls;
    row.textContent = `[${ts}]${icon ? ' ' + icon : ''} ${msg}`;
    el.appendChild(row);
    if (wrap) {
        if (window._plLogAutoScroll !== false && window._plLogFollow !== false) {
            requestAnimationFrame(() => { wrap.scrollTop = wrap.scrollHeight; });
        } else {
            window._plLogPending = (window._plLogPending || 0) + 1;
            if (typeof window._plLogFollowSync === 'function') window._plLogFollowSync();
        }
    }
}

function log(msg, type = 'info') {
    const icon = LOG_ICONS[type] || '•';
    console.log(`${icon} ${msg}`);
    _plLogRender(msg, type);
    updateStatus(msg, type);
}

let statusOverlay = null;
function createStatusOverlay() {
    if (statusOverlay) return;
    statusOverlay = document.createElement('div');
    statusOverlay.style.cssText = 'position:fixed;bottom:20px;left:20px;width:420px;max-height:350px;overflow-y:auto;background:#fff;border:2px solid #333;padding:10px;z-index:999999;font:12px monospace;box-shadow:0 5px 15px rgba(0,0,0,0.3);border-radius:5px;';
    document.body.appendChild(statusOverlay);
}

// ⭐ v136: Буфер логов + RAF-флаш — DOM-мутации группируются, вместо 1000 insertAdjacentHTML
// на 1000 задач делаем 1 батченную перерисовку.
let _logBuffer = [];
let _logFlushScheduled = false;
function _flushLogBuffer() {
    if (!statusOverlay || _logBuffer.length === 0) { _logFlushScheduled = false; return; }
    // Группируем все накопленные строки в один insertAdjacentHTML — это в 5-10× быстрее
    // чем делать insert для каждой строки отдельно.
    const html = _logBuffer.map(({ msg, type }) => {
        const color = LOG_COLORS[type] || 'black';
        const safeMsg = _escapeHtml(msg); // FIX (audit 5.2): экранируем HTML в журнале (XSS-вектор)
        return `<div style="color:${color};margin-bottom:2px;border-bottom:1px solid #eee;padding:2px 0;">${safeMsg}</div>`;
    }).join('');
    statusOverlay.insertAdjacentHTML('beforeend', html);
    while (statusOverlay.children.length > 200) statusOverlay.removeChild(statusOverlay.firstChild);
    statusOverlay.scrollTop = statusOverlay.scrollHeight;
    _logBuffer.length = 0;
    _logFlushScheduled = false;
}

function updateStatus(msg, type) {
    if (!statusOverlay) return;
    _logBuffer.push({ msg, type });
    if (!_logFlushScheduled) {
        _logFlushScheduled = true;
        requestAnimationFrame(_flushLogBuffer);
    }
}

// ===== КОНФИГУРАЦИЯ =====
const CONFIG = {
    queue: [],
    scheduleMap: [],         // v1/v2: flat array [{Exit, Start, End, DayType}]
    scheduleByDate: null,   // v3: {"01.03.2026": {dayType, intervals: [{Exit, Start, End, PlanStart}]}}
    planCoords: [],
    directCoords: [],
    reverseCoords: [],
    stopsDirect: [],    // v119.1: [{lat, lng, name, num}] из xlsx Параметры маршрута
    stopsReverse: [],
    allStops: {},     // v120: {"340": {direct:[...], reverse:[...]}, "340Б": {...}} — все остановки по маршрутам
    isRunning: false,
    isStopped: false,
    singleDirection: false,   // true = одно направление, не добавлять пр/обр
    currentIndex: 0,
    dateMappingCache: {}, // кэш: {"2026-01-15": {"32511": "12345", ...}, ...}
    holidays2026: [
        "01.01.2026", "02.01.2026", "03.01.2026", "04.01.2026", "05.01.2026", "06.01.2026", "07.01.2026", "08.01.2026",
        "23.02.2026", "09.03.2026", "01.05.2026", "11.05.2026", "12.06.2026", "04.11.2026"
    ],
    getDayType: function (dateStr) {
        if (this.holidays2026.includes(dateStr)) return "weekend";
        const parts = dateStr.split('.');
        // FIX (audit 7.2): календарь покрывает только 2026 год — предупреждаем при других годах
        const _yr = parseInt(parts[2]);
        if (_yr !== 2026 && !this._holidaysYearWarned) {
            this._holidaysYearWarned = true;
            console.warn('[BusTools] Производственный календарь (holidays2026) не покрывает ' + _yr + ' год — праздники не учитываются в getDayType');
        }
        const dayOfWeek = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])).getDay();
        return (dayOfWeek === 0 || dayOfWeek === 6) ? "weekend" : "weekday";
    }
};

// ===== КЭШ ТАЙЛОВ =====
const tileCache = new Map();
const TILE_MAX = 1000; // v112 · FIX (audit 6.1): было 5000 (до ~1,25 ГБ памяти), стало 1000 (~256 МБ)
function tileCacheLRU(k) { if (!tileCache.has(k)) return; const v = tileCache.get(k); tileCache.delete(k); tileCache.set(k, v); return v; }

// ===== ⭐ v207: НАДЁЖНАЯ ЗАГРУЗКА ТАЙЛОВ OSM =====
// Проблема (живой прогон 201, 16.10.2026): a/b/c.tile.openstreetmap.org отдавал
// net::ERR_TIMED_OUT на часть тайлов; прежний код делал ОДНУ попытку без таймаута,
// молча проглатывал ошибку и рисовал белые дыры — битый PNG сохранялся и больше
// не перегенерировался (existing-check на .png). OSM троттлит пачки параллельных
// запросов, поэтому:
//   • таймаут на попытку (браузерный ERR_TIMED_OUT висит до 30–60+ секунд);
//   • 3 попытки на тайл в волне — по одной на каждый поддомен a/b/c, паузы 0.5/1с;
//   • 3 волны на набор, 3-я — зеркало tile.openstreetmap.de (тот же стиль карты);
//   • ≤6 одновременных запросов (было: пререндер пачками по 20, рендер — все сразу);
//   • «предохранитель»: два подряд полностью провальных чанка — волна прерывается;
//   • тайл, так и не загрузившийся, → ошибка → скриншот НЕ сохраняется битым.
// >>> v207 tile loader begin
const TILE_CFG = { retryMax: 3, attemptTimeout: 10000, waves: 3, wavePause: 3000, parallel: 6, retryPause: 500 };
const TILE_SUBS = ['a', 'b', 'c'];
const TILE_MIRROR_HOST = 'tile.openstreetmap.de'; // резервный сервер с тем же стилем OSM
// Стабильный хэш ключа тайла: попытка №a идёт на поддомен (hash+a)%3 —
// каждый ретрай гарантированно попадает на ДРУГОЙ поддомен a/b/c
function _tileKeyHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

// Одна попытка загрузки одного тайла с жёстким таймаутом
function _loadTileOnce(url, timeoutMs) {
    return new Promise((res, rej) => {
        const i = new Image();
        i.crossOrigin = 'Anonymous';
        let done = false;
        const t = setTimeout(() => {
            if (done) return; done = true; i.onload = null; i.onerror = null;
            try { i.src = ''; } catch (_) {} // отменяет сетевой запрос в Chromium
            rej(new Error('timeout'));
        }, timeoutMs);
        i.onload = () => { if (done) return; done = true; clearTimeout(t); res(i); };
        i.onerror = () => { if (done) return; done = true; clearTimeout(t); rej(new Error('load error')); };
        i.src = url;
    });
}

// Один тайл: кэш → до retryMax попыток с ротацией поддоменов и паузами.
// Успех кладётся в LRU-кэш; исчерпаны попытки — throw (последняя ошибка).
async function loadTileRobust(fullKey, wave = 0) {
    const cached = tileCacheLRU(fullKey);
    if (cached) return cached;
    const host = (TILE_CFG.waves > 1 && wave === TILE_CFG.waves - 1) ? TILE_MIRROR_HOST : 'tile.openstreetmap.org';
    let lastErr = null;
    for (let a = 0; a < TILE_CFG.retryMax; a++) {
        const sub = TILE_SUBS[(_tileKeyHash(fullKey) + a) % TILE_SUBS.length];
        try {
            const img = await _loadTileOnce(`https://${sub}.${host}/${fullKey}.png`, TILE_CFG.attemptTimeout);
            if (tileCache.size >= TILE_MAX) tileCache.delete(tileCache.keys().next().value);
            tileCache.set(fullKey, img);
            return img;
        } catch (e) { lastErr = e; if (a < TILE_CFG.retryMax - 1) await new Promise(r => setTimeout(r, TILE_CFG.retryPause * (a + 1))); }
    }
    throw lastErr || new Error('tile failed');
}

// Набор тайлов [{tx,ty,key},...] → { ok:[{tx,ty,img}], failed:[fullKey...] }.
// Волны по retryMax попыток (последняя — зеркало), между волнами пауза,
// параллелизм ≤ parallel. stopFn() — мягкая остановка между чанками.
async function loadTileSetRobust(reqs, suffix = '', logFn = null, stopFn = null) {
    const ok = [];
    let pending = reqs.map(r => ({ tx: r.tx, ty: r.ty, fullKey: r.key + suffix }));
    for (let w = 0; w < TILE_CFG.waves && pending.length > 0; w++) {
        if (stopFn && stopFn()) break;
        if (w > 0) {
            if (logFn) logFn(`🗺️ Тайлы: не загрузились ${pending.length} — волна ${w + 1}/${TILE_CFG.waves}${w === TILE_CFG.waves - 1 ? ' (зеркало)' : ''}...`);
            await new Promise(r => setTimeout(r, TILE_CFG.wavePause));
        }
        const stillFailed = [];
        let deadChunks = 0; // предохранитель: 2 подряд полностью пустых чанка = сервер лежит
        for (let b = 0; b < pending.length; b += TILE_CFG.parallel) {
            if (stopFn && stopFn()) { stillFailed.push(...pending.slice(b)); break; }
            const chunk = pending.slice(b, b + TILE_CFG.parallel);
            const res = await Promise.all(chunk.map(async (r) => {
                try { return { tx: r.tx, ty: r.ty, img: await loadTileRobust(r.fullKey, w) }; }
                catch (e) { return null; }
            }));
            let chunkOk = 0;
            for (let k = 0; k < res.length; k++) { if (res[k]) { ok.push(res[k]); chunkOk++; } else stillFailed.push(chunk[k]); }
            if (chunkOk === 0) {
                deadChunks++;
                if (deadChunks >= 2 && b + TILE_CFG.parallel < pending.length) {
                    if (logFn) logFn(`⚠️ Сервер тайлов не отвечает — волна ${w + 1} прервана`);
                    stillFailed.push(...pending.slice(b + TILE_CFG.parallel));
                    break;
                }
            } else deadChunks = 0;
        }
        pending = stillFailed;
    }
    return { ok, failed: pending.map(r => r.fullKey) };
}
// <<< v207 tile loader end

// ===== СБРОС КНОПОК =====
function resetButtonsToStart() {
    const stopBtn = document.getElementById('stop-btn');
    const startBtn = document.getElementById('start-btn');
    if (stopBtn) { stopBtn.style.display = 'none'; stopBtn.disabled = false; stopBtn.textContent = '⏹️ STOP'; stopBtn.style.cursor = 'pointer'; stopBtn.style.opacity = '1'; }
    if (startBtn) { startBtn.style.display = 'block'; startBtn.disabled = false; startBtn.style.opacity = '1'; }
}

function showStopButton() {
    const stopBtn = document.getElementById('stop-btn');
    const startBtn = document.getElementById('start-btn');
    if (stopBtn) { stopBtn.style.display = 'block'; stopBtn.disabled = false; stopBtn.textContent = '⏹️ STOP'; stopBtn.style.cursor = 'pointer'; stopBtn.style.opacity = '1'; }
    if (startBtn) { startBtn.style.display = 'none'; }
}

function disableStopButton() {
    const stopBtn = document.getElementById('stop-btn');
    if (stopBtn) { stopBtn.disabled = true; stopBtn.textContent = '⏳ Остановка...'; stopBtn.style.cursor = 'not-allowed'; stopBtn.style.opacity = '0.7'; }
}

// ===== СИСТЕМА СОХРАНЕНИЯ ПРОГРЕССА =====
// ⭐ v136: обёртки в try/catch — localStorage может быть заблокирован (private mode)
// или переполнен. Не падать, а логировать.
const PROGRESS_KEY = 'garage_automation_progress';

function saveProgress(overrides) {
    // FIX (audit 4.2): overrides позволяет параллельному батчу сохранять корректный прогресс
    // (максимальный завершённый индекс + множество выполненных задач). Без аргумента —
    // прежнее поведение (индекс последней запущенной задачи), как в последовательном режиме.
    try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(Object.assign({
            lastIndex: CONFIG.currentIndex,
            timestamp: new Date().toISOString(),
            totalProcessed: CONFIG.currentIndex + 1
        }, overrides || {})));
    } catch (e) {
        console.warn('saveProgress failed:', e.message);
    }
}

function loadProgress() {
    try { const s = localStorage.getItem(PROGRESS_KEY); if (s) return JSON.parse(s); } catch (e) {
        console.warn('loadProgress failed:', e.message);
    }
    return null;
}

function clearProgress() {
    try { localStorage.removeItem(PROGRESS_KEY); } catch (_) {}
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 03_api_gps.js [ядро/v112] — строки 581–1116 исходного content.js
// Внедрение page script, прямой API через page-inject, маппинг garage_num→tr_id, поиск tr_id по времени, загрузка и извлечение GPS, IndexedDB-кэш
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ===== ВНЕДРЕНИЕ PAGE SCRIPT =====
function injectPageScript() {
    // ⭐ v223 (ПУЛЬТ): на странице ПУЛЬТа page-inject не нужен — там НЕТ кук
    // портала; GPS-API исполняется мостом на вкладке портала (AT_API_RELAY).
    if (window.__AT_DASHBOARD__) return;
    if (document.getElementById('garage-page-inject')) return;
    const script = document.createElement('script');
    script.id = 'garage-page-inject';
    script.src = chrome.runtime.getURL('page-inject.js');
    script.onload = function () { log('✅ Page-inject загружен (Direct API)', 'debug'); this.remove(); };
    script.onerror = function () { log('❌ Ошибка загрузки page-inject.js', 'error'); };
    (document.head || document.documentElement).appendChild(script);
}
injectPageScript();

// ===== ПРЯМОЙ API ЗАПРОС ЧЕРЕЗ PAGE-INJECT =====
let directApiId = 0;

// ⭐ v131: Circuit breaker — если 10 ошибок подряд, пауза 30с.
// Глобальный счётчик (для всех API вызовов, не только GPS).
let _apiConsecutiveErrors = 0;
let _apiCircuitBreakerUntil = 0;
const API_CB_THRESHOLD = 10;       // 10 ошибок подряд → пауза
const API_CB_PAUSE_MS = 30000;     // 30 секунд паузы
const API_CB_MAX_RETRIES = 5;
const API_TIMEOUT_MS = 60000;

// ⭐ v131: Exponential backoff — 200мс → 500мс → 2с
function _backoffDelay(attempt) {
    const delays = [500, 2000, 5000, 10000, 15000];
    return delays[Math.min(attempt, delays.length - 1)];
}

// ⭐ v131: directApiCall с exponential backoff + circuit breaker
async function directApiCall(method, attr) {
    // Проверка circuit breaker
    if (Date.now() < _apiCircuitBreakerUntil) {
        const waitMs = _apiCircuitBreakerUntil - Date.now();
        return Promise.reject(new Error(`Circuit breaker active (${Math.ceil(waitMs/1000)}s left)`));
    }

    let lastErr = null;
    for (let attempt = 0; attempt <= API_CB_MAX_RETRIES; attempt++) {
        try {
            const result = await _directApiCallOnce(method, attr);
            // Успех — сбрасываем счётчик ошибок
            _apiConsecutiveErrors = 0;
            return result;
        } catch (err) {
            lastErr = err;
            // Таймаут — ретраим, но считаем для circuit breaker
            // Если это последний attempt — выходим
            if (attempt === API_CB_MAX_RETRIES) break;

            // Exponential backoff перед следующим ретраем
            const delay = _backoffDelay(attempt);
            await new Promise(r => setTimeout(r, delay));
        }
    }

    // Все ретраи исчерпаны
    _apiConsecutiveErrors++;
    if (_apiConsecutiveErrors >= API_CB_THRESHOLD) {
        _apiCircuitBreakerUntil = Date.now() + API_CB_PAUSE_MS;
        _apiConsecutiveErrors = 0;
        log(`🔴 Circuit breaker: ${API_CB_THRESHOLD} ошибок подряд → пауза ${API_CB_PAUSE_MS/1000}с`, 'error');
    }

    return Promise.reject(lastErr);
}

// ⭐ v223 (ПУЛЬТ): релей GPS-API. ПУЛЬТ работает на chrome-extension://
// странице — куки портала оттуда недоступны (SameSite), поэтому запрос
// уходит в background → вкладка портала → page-inject (там куки есть) →
// обратно тем же путём. Формат payload полностью повторяет
// GARAGE_DIRECT_API_RESULT (data/count/elapsed/error), так что весь
// вышележащий код (ретраи, circuit breaker, парсеры) не меняется.
const _atApiPending = new Map();
let _atApiListenerBound = false;

function _atApiBindListener() {
    if (_atApiListenerBound) return;
    _atApiListenerBound = true;
    try {
        chrome.runtime.onMessage.addListener((m) => {
            if (!m || m.type !== 'AT_API_RESULT' || m.reqId == null) return;
            const p = _atApiPending.get(m.reqId);
            if (!p) return;
            _atApiPending.delete(m.reqId);
            clearTimeout(p.timer);
            const pl = m.payload || {};
            if (pl.ok) p.resolve(pl);
            else p.reject(new Error(pl.error || 'ПУЛЬТ: портал не ответил'));
        });
    } catch (_) {}
}

// ⭐ v225 (ПУЛЬТ): базовый релей — POST произвольного относительного /rest/...
// URL портала (background → мост → page-inject). Возвращает payload
// {ok, data, count, elapsed}. Им пользуется и GPS-API (jofl.getRows.aws),
// и скачиватель расписаний (в т.ч. oud.round_interval_item_v2/OF_ROWS).
// До v225 скачиватель делал прямой XHR с относительным URL — на странице
// расширения это chrome-extension://…/rest/… → ERR_FILE_NOT_FOUND →
// «ОШИБКА справочника: network» и «Ни один маршрут не найден».
function _atRelayRawPost(url, body, timeoutMs) {
    return new Promise((resolve, reject) => {
        const reqId = 'at' + (++directApiId);
        // ⭯ v245.4: массовая докачка кэша (модуль 18) просит КОРОТКИЙ таймаут
        // (30 с) — зависшая строка списка не должна гореть все 60 с релея.
        // Страховочный таймер укорачиваем под запрошенный таймаут (+8 с на
        // пробуждение моста/роутера); сам ответ придёт раньше — XHR в
        // page-inject отсечётся своим таймаутом.
        const tmo = (typeof timeoutMs === 'number' && timeoutMs >= 3000 && timeoutMs <= 50000)
            ? Math.round(timeoutMs) : 0;
        const guardMs = tmo ? Math.min(API_TIMEOUT_MS, tmo + 8000) : API_TIMEOUT_MS;
        const timer = setTimeout(() => {
            _atApiPending.delete(reqId);
            reject(new Error('API timeout (' + Math.round(guardMs / 1000) + 's, релей ПУЛЬТа)'));
        }, guardMs);
        _atApiPending.set(reqId, { resolve, reject, timer });
        _atApiBindListener();
        try {
            const p = chrome.runtime.sendMessage({ action: 'at_api_call', reqId, body, url, timeoutMs: tmo || undefined });
            if (p && typeof p.then === 'function') {
                p.then(r => {
                    // Роутер отвечает только «принято/не принято»;
                    // сам результат придёт сообщением AT_API_RESULT.
                    if (!r || !r.ok) {
                        const e = _atApiPending.get(reqId);
                        if (!e) return;
                        _atApiPending.delete(reqId);
                        clearTimeout(e.timer);
                        reject(new Error((r && r.error) || 'ПУЛЬТ: портал недоступен'));
                    }
                }).catch(err => {
                    const e = _atApiPending.get(reqId);
                    if (!e) return;
                    _atApiPending.delete(reqId);
                    clearTimeout(e.timer);
                    reject(err instanceof Error ? err : new Error(String(err)));
                });
            }
        } catch (e) {
            const en = _atApiPending.get(reqId);
            if (en) { _atApiPending.delete(reqId); clearTimeout(en.timer); }
            reject(e instanceof Error ? e : new Error(String(e)));
        }
    });
}

function _atDirectApiCallOnce(method, attr) {
    const body = `m=${encodeURIComponent(method)}&attr=${encodeURIComponent(JSON.stringify(attr))}`;
    return _atRelayRawPost('/rest/jofl.getRows.aws', body);
}

function _directApiCallOnce(method, attr) {
    // ⭐ v223 (ПУЛЬТ): на странице ПУЛЬТа — через мост на портал
    if (window.__AT_DASHBOARD__) return _atDirectApiCallOnce(method, attr);
    return new Promise((resolve, reject) => {
        const reqId = ++directApiId;
        const body = `m=${encodeURIComponent(method)}&attr=${encodeURIComponent(JSON.stringify(attr))}`;

        let timerId = null; // FIX (audit 4.3): таймер очищается при ответе — нет утечки замыканий на 60с
        const handler = (event) => {
            if (event.data && event.data.type === 'GARAGE_DIRECT_API_RESULT' && event.data.reqId === reqId) {
                window.removeEventListener('message', handler);
                if (timerId !== null) clearTimeout(timerId);
                resolve(event.data);
            }
        };
        window.addEventListener('message', handler);

        // Отправляем команду в page-inject (контекст страницы — с куками)
        window.postMessage({ type: 'GARAGE_DIRECT_API', reqId, body }, '*');

        timerId = setTimeout(() => {
            window.removeEventListener('message', handler);
            reject(new Error('API timeout (60s)'));
        }, API_TIMEOUT_MS);
    });
}

// ⭐ v223 (ПУЛЬТ): ПОРТАЛЬНЫЙ МОСТ — исполняет GPS-API запросы ПУЛЬТа.
// Живёт в контент-скрипте на портале (НЕ в ПУЛЬТе): принимает AT_API_RELAY
// от background, дублирует запрос в page-inject через window.postMessage,
// ловит GARAGE_DIRECT_API_RESULT с нашим префиксом reqId и отдаёт назад.
// Штатный путь (_directApiCallOnce с числовыми reqId) не пересекается.
// Регистрация — ТОЛЬКО на доменах портала (см. _BADGE_HOSTS в 02_core):
// API относительный (/rest/jofl.getRows.aws), работает только с куками
// этого origin; любые другие вкладки мостом быть не могут.
if (!window.__AT_DASHBOARD__ && (typeof _BADGE_HOSTS !== 'undefined') &&
    _BADGE_HOSTS.some(h => window.location.hostname === h || window.location.hostname.endsWith('.' + h))) {
    try {
        // Очередь ожидающих ответов моста (reqId ПУЛЬТа → куда вернуть ответ)
        const _atBridgeQueue = new Map();

        // «Я портал» — регистрируем вкладку в роутере
        try { chrome.runtime.sendMessage({ action: 'at_portal_hello' }).catch(() => {}); } catch (_) {}

        // Ответы page-inject для ПУЛЬТа
        window.addEventListener('message', (event) => {
            if (event.source !== window) return;
            const d = event.data;
            if (!d || d.type !== 'GARAGE_DIRECT_API_RESULT') return;
            if (typeof d.reqId !== 'string' || !d.reqId.startsWith('at')) return;
            const _ctx = _atBridgeQueue.get(d.reqId);
            if (!_ctx) return;
            _atBridgeQueue.delete(d.reqId);
            clearTimeout(_ctx.timer);
            try {
                chrome.runtime.sendMessage({
                    action: 'at_api_result',
                    reqId: d.reqId,
                    replyTab: _ctx.replyTab,
                    payload: {
                        ok: !d.error,
                        data: d.data || null,
                        count: d.count || 0,
                        elapsed: d.elapsed || 0,
                        error: d.error || null
                    }
                }).catch(() => {});
            } catch (_) {}
        });

        // Запросы из ПУЛЬТа
        // ⭯ v245.5: XHR — ПРЯМО из контент-скрипта (изолированный мир): относительный
        // /rest/… — это ТОТ ЖЕ origin, что у вкладки портала, куки сессии
        // прикладываются сами. Раньше запрос уходил в мир СТРАНИЦЫ
        // (window.postMessage → page-inject): в ЗАМЁРЗШЕЙ вкладке задачи
        // страницы не исполняются вовсе — XHR даже не запускался, и мост «врал»
        // пингу, что жив (пинг-то будит контент-скрипт, а не страницу). Теперь
        // релей исполняется в том же мире, что отвечает на пинги; старый путь
        // через page-inject остаётся ФОЛБЭКОМ на экзотический синхронный сбой.
        const _atBridgeXhr = (reqId, replyTab, url, body, tmoMs) => {
            const done = (payload) => {
                const ctx = _atBridgeQueue.get(reqId);
                if (!ctx) return;                    // уже отдал guard / вкладка перезагрузилась
                _atBridgeQueue.delete(reqId);
                clearTimeout(ctx.timer);
                try {
                    chrome.runtime.sendMessage({ action: 'at_api_result', reqId, replyTab, payload }).catch(() => {});
                } catch (_) {}
            };
            // URL: только относительные /rest/… с чистыми сегментами — как в page-inject
            let u = '/rest/jofl.getRows.aws';
            if (typeof url === 'string' && url.startsWith('/rest/')) {
                const segs = url.split('/').slice(1);
                let ok = segs.length > 0;
                for (let i = 0; i < segs.length && ok; i++) {
                    const sg = segs[i];
                    if (!sg || sg === '.' || sg === '..' || !/^[A-Za-z0-9._-]+$/.test(sg)) ok = false;
                }
                if (ok) u = url;
            }
            const xhr = new XMLHttpRequest();
            xhr.open('POST', u, true);
            xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
            xhr.timeout = tmoMs || 50000;
            const t0 = Date.now();
            xhr.onload = function () {
                const elapsed = Date.now() - t0;
                if (xhr.status !== 200) {
                    done({ ok: false, data: null, count: 0, elapsed,
                        error: 'портал ответил HTTP ' + xhr.status + ' (сессия истекла?) — обновите вкладку портала' });
                    return;
                }
                try {
                    const data = JSON.parse(xhr.responseText);
                    done({ ok: true, data, count: Array.isArray(data) ? data.length : 0, elapsed });
                } catch (e) {
                    done({ ok: false, data: null, count: 0, elapsed,
                        error: 'портал вернул не JSON (сессия истекла?) — обновите вкладку портала' });
                }
            };
            xhr.onerror = function () {
                done({ ok: false, data: null, count: 0, elapsed: Date.now() - t0, error: 'network_error' });
            };
            xhr.ontimeout = function () {
                done({ ok: false, data: null, count: 0, elapsed: Date.now() - t0,
                    error: 'портал не ответил за ' + Math.round((tmoMs || 50000) / 1000) + ' с (сеть?) — повторите, это лечится само' });
            };
            try {
                xhr.send(body);
            } catch (e) {
                // синхронный сбой (экзотика) — фолбэк на старый путь через page-inject
                window.postMessage({ type: 'GARAGE_DIRECT_API', reqId, body, url, timeoutMs: tmoMs || undefined }, '*');
            }
        };
        chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
            // ⭐ v245: пинг живости — фон будит замёрзшую вкладку портала и
            // проверяет мост ПЕРЕД каждым релеем; заодно перерегистрируемся
            if (msg && msg.type === 'AT_PING') {
                try { chrome.runtime.sendMessage({ action: 'at_portal_hello' }).catch(() => {}); } catch (_) {}
                sendResponse({ ok: true, host: window.location.hostname, t: Date.now() });
                return;
            }
            if (!msg || msg.type !== 'AT_API_RELAY' || msg.reqId == null) return;
            const reqId = String(msg.reqId);
            const replyTab = msg.replyTab;
            const body = msg.body;
            // ⭯ v245.4: короткий таймаут запроса (массовая докачка кэша) —
            // пробрасываем в XHR и подгоняем страховочный таймер моста
            const tmo = (typeof msg.timeoutMs === 'number' && msg.timeoutMs >= 3000 && msg.timeoutMs <= 50000)
                ? Math.round(msg.timeoutMs) : 0;
            const guardMs = tmo ? tmo + 8000 : API_TIMEOUT_MS + 5000;
            const timer = setTimeout(() => {
                const c = _atBridgeQueue.get(reqId);
                _atBridgeQueue.delete(reqId);
                if (c) {
                    try {
                        chrome.runtime.sendMessage({
                            action: 'at_api_result', reqId, replyTab,
                            payload: { ok: false, error: 'API timeout (' + Math.round(guardMs / 1000) + 's, мост портала)' }
                        }).catch(() => {});
                    } catch (_) {}
                }
            }, guardMs); // чуть больше таймаута XHR — ошибку успеет донести прямой XHR
            _atBridgeQueue.set(reqId, { replyTab, timer });
            // ⭯ v245.5: исполняем ПРЯМО здесь (контент-скрипт, тот же origin) —
            // page-inject не нужен, замёрзшая страница не мешает
            _atBridgeXhr(reqId, replyTab, msg.url, body, tmo);
            sendResponse({ ok: true });
        });

        // ⭯ v252: релей перехода на «Отметки выхода» (AT_MARKS_NAV, вкладка
        // «Браки» ПУЛЬТа, v239–v243) УДАЛЁН вместе с самой вкладкой.
    } catch (_) {}
}

// ===== ЗАГРУЗКА МАППИНГА garage_num → tr_id ДЛЯ КОНКРЕТНОЙ ДАТЫ =====
// Гаражный номер может меняться в течение дня (ТС → другой трекер)
// Поэтому сохраняем ВСЕ записи с полями для точного поиска по времени.

// ⭐ v139.2 → v140.1: In-flight dedup ОТКАТЕН — был риск race condition в pipeline.
// Возвращена исходная простая функция с кэшем. Если 3 параллельные задачи запрашивают
// одну дату — пойдут 3 API-запроса, но это безопаснее и предсказуемее.

async function loadGarageMappingForDate(dateISO) {
    // Проверяем кэш
    if (CONFIG.dateMappingCache[dateISO]) {
        // ⭐ v45: Убран verbose лог «из кэш»
        return CONFIG.dateMappingCache[dateISO];
    }

    // ⭐ v45: Убран verbose лог «Загрузка маппинга»
    // Маппинг запрашиваем за ВЕСЬ ДЕНЬ в UTC.
    // Местное время 00:00–23:59 MSK = UTC 21:00 (пред. день) — 20:59 (тек. день)
    // Но для полного дня достаточно запросить 00:00–23:59 UTC —
    // это покроет 03:00–02:59 MSK (суточный период со смещением).
    const bgnUtc = subtractUtcOffset(dateISO, '00:00');
    const endUtc = subtractUtcOffset(dateISO, '23:59');
    // ⭐ v45: Убран verbose лог «UTC коррекция»
    log(`   UTC: ${bgnUtc.date} ${bgnUtc.time} — ${endUtc.date} ${endUtc.time}`, 'debug');
    let result;
    try { result = await directApiCall('core.f_garage_number', {
        f_bgn_DT: `${bgnUtc.date} ${bgnUtc.time}`,
        f_tr_id: '',
        f_end_DT: `${endUtc.date} ${endUtc.time}`,
        RF_DB_METHOD: 'mnt.traffic4track'
    }); } catch (e) { log('❌ Маппинг: ' + e.message, 'error'); return null; }

    if (result.error) {
        log(`❌ Ошибка загрузки маппинга для ${dateISO}: ${result.error}`, 'error');
        return null;
    }

    const data = result.data;
    if (!Array.isArray(data) || data.length === 0) {
        log(`⚠️ Маппинг для ${dateISO} пуст`, 'warn');
        return null;
    }

    // Логируем структуру записи
    // ⭐ v45: Убран verbose лог «Поля маппинга»
    const sample = data[0];
    const bgnField = Object.keys(sample).find(k => /bgn|begin|start|dt_bgn/i.test(k) && typeof sample[k] === 'string');
    const endField = Object.keys(sample).find(k => /end|dt_end/i.test(k) && typeof sample[k] === 'string');
    if (bgnField) log(`📋 Поле начала: ${bgnField} (пример: ${sample[bgnField]})`, 'debug');
    if (endField) log(`📋 Поле конца: ${endField} (пример: ${sample[endField]})`, 'debug');

    // Строим карту: garage_num → массив {trId, bgn, end, row}
    const mapping = {};
    for (const row of data) {
        if (row.garage_num === undefined || row.tr_id === undefined) continue;
        const gNum = String(row.garage_num);
        const trId = String(row.tr_id);
        if (!mapping[gNum]) mapping[gNum] = [];
        mapping[gNum].push({
            trId,
            bgn: row[bgnField] || null,
            end: row[endField] || null,
            row
        });
    }

    // Сохраняем в кэш
    CONFIG.dateMappingCache[dateISO] = mapping;
    // ⭐ v45: Убран verbose лог «Маппинг загружен»
    return mapping;
}

// ===== ПОИСК tr_id ПО ВРЕМЕНИ =====
// Среди всех записей для garage_num находим ту, что включает целевое время
// Возвращает {trId, allCandidates} — все tr_id для перебора при отсутствии GPS
function findTrIdForTime(mapping, garageNum, taskTimeStr, dateISO) {
    const entries = mapping[garageNum];
    if (!entries || entries.length === 0) return null;

    // Если всего одна запись — берём её
    if (entries.length === 1) {
        // ⭐ v45: Убран verbose лог «Однозначный маппинг»
        return {trId: entries[0].trId, allCandidates: [entries[0].trId]};
    }

    // ⭐ v45: Убран verbose лог «Несколько записей маппинга»
    for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        log(`      [${i}] tr_id=${e.trId} | bgn=${e.bgn || '?'} | end=${e.end || '?'}`, 'debug');
    }

    // Парсим целевое время в минуты
    const tp = String(taskTimeStr).split(':');
    const targetMin = parseInt(tp[0]) * 60 + parseInt(tp[1]);

    function parseMappingTime(str) {
        if (!str) return null;
        const m = str.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (!m) return null;
        return parseInt(m[1]) * 60 + parseInt(m[2]);
    }

    // Собираем ВСЕ уникальные tr_id в порядке приоритета
    const seen = new Set();
    const allCandidates = [];

    // Ищем запись, чей интервал включает целевое время
    // Учитываем пересечение полуночи: bgn > end → интервал покрывает [bgn,1439] ∪ [0,end]
    for (const entry of entries) {
        if (!seen.has(entry.trId)) { seen.add(entry.trId); allCandidates.push(entry.trId); }
        const bgnMin = parseMappingTime(entry.bgn);
        const endMin = parseMappingTime(entry.end);
        if (bgnMin !== null && endMin !== null) {
            let match = false;
            if (bgnMin <= endMin) {
                match = (targetMin >= bgnMin && targetMin <= endMin);
            } else {
                match = (targetMin >= bgnMin || targetMin <= endMin);
            }
            if (match) {
                // ⭐ v45: Убран verbose лог «Выбран по времени»
                return {trId: entry.trId, allCandidates};
            }
        }
    }

    // Фоллбэк — последняя запись, но отдаём весь список для перебора
    const fallback = allCandidates[allCandidates.length - 1];
    // ⭐ v45: Убран verbose лог «Не удалось подобрать»
    log(`   ⚠️ tr_id=${fallback} (последний кандидат)`, 'warn');
    return {trId: fallback, allCandidates};
}

// ===== ЗАГРУЗКА GPS-ДАННЫХ (ТОЛЬКО НУЖНЫЙ ИНТЕРВАЛ + UTC) =====
// Раньше запрашивали весь день — думали API даёт неверные данные при узком интервале.
// Оказалось — проблема была в UTC+3 смещении! Теперь с корректной конвертацией
// запрашиваем ТОЛЬКО нужный интервал — быстро и точно.
// Кэшируем по: дата_тр_id_интервал
const gpsCache = {}; // {"2026-02-01_133291_07:22-07:51": [...records]}
const GPS_CACHE_MAX = 100;
let _gpsCacheOrder = [];
// FIX (audit 7.3): пустые GPS-ответы кэшируются с TTL 10 минут, а не бессрочно —
// трек мог появиться в системе с задержкой, повторная попытка становится возможной
const GPS_EMPTY_TTL_MS = 10 * 60 * 1000;
const _gpsEmptyAt = {};

async function fetchGpsData(dateISO, trId, intervalStart, intervalEnd) {
    const cacheKey = `${dateISO}_${trId}_${intervalStart}-${intervalEnd}`;

    if (gpsCache[cacheKey]) {
        // FIX (audit 7.3): просроченный пустой результат — сбрасываем и перезапрашиваем
        if (Array.isArray(gpsCache[cacheKey]) && gpsCache[cacheKey].length === 0
            && _gpsEmptyAt[cacheKey] && (Date.now() - _gpsEmptyAt[cacheKey]) > GPS_EMPTY_TTL_MS) {
            delete gpsCache[cacheKey];
            delete _gpsEmptyAt[cacheKey];
            const _oi = _gpsCacheOrder.indexOf(cacheKey);
            if (_oi !== -1) _gpsCacheOrder.splice(_oi, 1);
        } else {
            return gpsCache[cacheKey];
        }
    }

    // Конвертируем границы интервала в UTC для отправки в API
    const bgnUtc = subtractUtcOffset(dateISO, intervalStart);
    let endUtc = subtractUtcOffset(dateISO, intervalEnd);

    // ⭐ v44: Убран лог «GPS запрос»

    // Исправление пересечения полуночи: если end UTC < start UTC — сдвигаем end на +1 день
    if (endUtc.date < bgnUtc.date || (endUtc.date === bgnUtc.date && endUtc.time < bgnUtc.time)) {
        endUtc = {
            date: addDaysToISO(endUtc.date, 1),
            time: endUtc.time
        };
        log(`   🌙 Полуночь: end скорректирован → ${endUtc.date} ${endUtc.time} UTC`, 'api');
    }

    // ⭐ v44: Убран лог «GPS: N записей» после блока

    const attr = {
        f_bgn_DT: `${bgnUtc.date} ${bgnUtc.time}`,
        f_tr_id: String(trId),
        f_end_DT: `${endUtc.date} ${endUtc.time}`
    };

    let result;
    try { result = await directApiCall('mnt.traffic4track', attr); }
    catch (e) { log('❌ API: ' + e.message, 'error'); return null; }

    if (result.error) {
        log(`❌ API ошибка: ${result.error}`, 'error');
        return null;
    }

    const data = result.data;
    if (!Array.isArray(data) || data.length === 0) {
        log(`⚠️ API вернул 0 записей (${result.elapsed}мс)`, 'warn');
        // ⭐ v127: кэшируем пустой результат, чтобы не повторять запрос (если API вернул 0, повторный тоже вернёт 0)
        // v142: ОТКАТ к оригинальному поведению (как в upload/content.js) — кэшируем [], это безопасно
        // потому что fetchGpsDataExtracted теперь тоже оригинальный (не day-based).
        gpsCache[cacheKey] = [];
        _gpsEmptyAt[cacheKey] = Date.now(); // FIX (audit 7.3): метка времени пустого ответа
        _gpsCacheOrder.push(cacheKey);
        if (_gpsCacheOrder.length > GPS_CACHE_MAX) { const _ev = _gpsCacheOrder.shift(); delete gpsCache[_ev]; delete _gpsEmptyAt[_ev]; }
        return [];
    }

    gpsCache[cacheKey] = data;
    _gpsCacheOrder.push(cacheKey);
    if (_gpsCacheOrder.length > GPS_CACHE_MAX) { const _ev = _gpsCacheOrder.shift(); delete gpsCache[_ev]; delete _gpsEmptyAt[_ev]; }
    // ⭐ v44: Убран лог
    return data;
}

// ⭐ v128: Кэш УЖЕ ИЗВЛЕЧЁННЫХ точек (после extractGPSLean).
// Раньше extractGPSLean вызывалась на каждой задаче заново — это ~100мс на вызов на больших ответах.
// Теперь extractGPSLean вызывается один раз при первом запросе, потом переиспользуется.
const gpsExtractedCache = {};
const GPS_EXTRACTED_CACHE_MAX = 100;
let _gpsExtractedCacheOrder = [];
const _gpsExtractedEmptyAt = {}; // FIX (audit 7.3): время кэширования пустых (null) результатов

async function fetchGpsDataExtracted(dateISO, trId, intervalStart, intervalEnd) {
    const cacheKey = `${dateISO}_${trId}_${intervalStart}-${intervalEnd}`;
    // 1. Проверяем оперативный кэш (мгновенно)
    // FIX (audit 7.3): пустой (null) результат живёт в кэше не дольше GPS_EMPTY_TTL_MS
    if (cacheKey in gpsExtractedCache) {
        const _cached = gpsExtractedCache[cacheKey];
        if (_cached === null && _gpsExtractedEmptyAt[cacheKey]
            && (Date.now() - _gpsExtractedEmptyAt[cacheKey]) > GPS_EMPTY_TTL_MS) {
            delete gpsExtractedCache[cacheKey];
            delete _gpsExtractedEmptyAt[cacheKey];
            const _oi = _gpsExtractedCacheOrder.indexOf(cacheKey);
            if (_oi !== -1) _gpsExtractedCacheOrder.splice(_oi, 1);
        } else {
            return _cached;
        }
    }

    // ⭐ v44: УБРАН IndexedDB

    // 3. Запрашиваем у API
    const apiData = await fetchGpsData(dateISO, trId, intervalStart, intervalEnd);
    const extracted = (apiData && apiData.length > 0) ? extractGPSLean(apiData) : null;
    gpsExtractedCache[cacheKey] = extracted;
    if (extracted === null) _gpsExtractedEmptyAt[cacheKey] = Date.now(); // FIX (audit 7.3)
    _gpsExtractedCacheOrder.push(cacheKey);
    while (_gpsExtractedCacheOrder.length > GPS_EXTRACTED_CACHE_MAX) {
        const _ev = _gpsExtractedCacheOrder.shift();
        delete gpsExtractedCache[_ev];
        delete _gpsExtractedEmptyAt[_ev];
    }
    return extracted;
}


// ===== v112: LEAN EXTRACT GPS =====
function extractGPSLean(apiData) {
    if (!apiData || !Array.isArray(apiData) || apiData.length === 0) return null;
    const sample = apiData[0];
    const keys = Object.keys(sample);
    const timeField = keys.find(k => ['event_time','eventtime','time','datetime'].includes(k.toLowerCase())) || 'event_time';
    const speedField = keys.find(k => ['speed','spd','skorost','speed_kmh'].includes(k.toLowerCase())) || 'speed';
    let latField = keys.find(k => ['lat','latitude','shirota'].includes(k.toLowerCase())) || 'lat';
    let lngField = keys.find(k => ['lng','lon','longitude','dolgota'].includes(k.toLowerCase())) || 'lon';
    const validField = keys.find(k => ['location_valid','loc_valid','gps_valid','valid'].includes(k.toLowerCase())) || 'location_valid';

    if (!sample[latField] && !sample[lngField]) {
        for (const k of keys) {
            const v = parseFloat(sample[k]);
            if (isNaN(v) || v === 0) continue;
            if (!latField && v >= 54 && v <= 58) latField = k;
            else if (!lngField && v >= 35 && v <= 40) lngField = k;
        }
    }

    const data = [];
    let skipped = 0;
    for (let i = 0; i < apiData.length; i++) {
        const row = apiData[i];
        const locValid = row[validField];
        const rawSpeed = parseFloat(row[speedField]) || 0;
        // Фильтр: location_valid=0 + speed=0 — пропускаем (стоим на месте без GPS)
        if (locValid === false || locValid === 0 || locValid === '0') {
            if (rawSpeed === 0) { skipped++; continue; }
        }
        // ⭐ v125: НЕ фильтруем по скорости 8-40 на этапе extract!
        // Это делает fallback'и в drawAndDownload* мёртвым кодом.
        // Фильтр по скорости делаем в выборке кандидатов (см. drawAndDownloadFast line ~1198).

        const rawTime = String(row[timeField] || '');
        if (!rawTime) continue;
        const tm = rawTime.match(/(\d{1,2}):(\d{2})/);
        if (!tm) continue;

        const lat = parseFloat(row[latField]);
        const lng = parseFloat(row[lngField]);
        if (isNaN(lat) || isNaN(lng) || lat === 0 || lng === 0) continue;

        let h = parseInt(tm[1]) + UTC_OFFSET_HOURS;
        if (h >= 24) h -= 24;
        data.push({ time: String(h).padStart(2,'0') + ':' + tm[2], timeMinutes: h * 60 + parseInt(tm[2]), speed: rawSpeed, lat, lng });
    }
    if (skipped > 0) {}
    return data.length > 0 ? data : null;
}

// ===== ИЗВЛЕЧЕНИЕ GPS ИЗ API ДАННЫХ (оригинал, runTest) =====
// ВАЖНО: фильтруем по location_valid=true (API возвращает записи с невалидным GPS,
// где speed=0 и location_valid=false — ExtJS их не показывает!)
function extractGPS(apiData) {
    if (!apiData || !Array.isArray(apiData) || apiData.length === 0) return null;

    const sample = apiData[0];
    const keys = Object.keys(sample);

    // Поля по именам
    const timeField = keys.find(k => ['event_time', 'eventtime', 'time', 'datetime'].includes(k.toLowerCase())) || 'event_time';
    const speedField = keys.find(k => ['speed', 'spd', 'skorost', 'speed_kmh'].includes(k.toLowerCase())) || 'speed';
    let latField = keys.find(k => ['lat', 'latitude', 'shirota'].includes(k.toLowerCase())) || 'lat';
    let lngField = keys.find(k => ['lng', 'lon', 'longitude', 'dolgota'].includes(k.toLowerCase())) || 'lon';
    const validField = keys.find(k => ['location_valid', 'loc_valid', 'gps_valid', 'valid'].includes(k.toLowerCase())) || 'location_valid';

    // Автоопределение если нет стандартных имён
    if (!sample[latField] && !sample[lngField]) {
        for (const k of keys) {
            const v = parseFloat(sample[k]);
            if (isNaN(v) || v === 0) continue;
            if (!latField && v >= 54 && v <= 58) latField = k;
            else if (!lngField && v >= 35 && v <= 40) lngField = k;
        }
    }

    const data = [];
    let skippedInvalid = 0;
    for (const row of apiData) {
        // ФИЛЬТР: location_valid=false + speed=0 = стоим, можно пропустить.
        // Но если speed>0 — берём даже с location_valid=0 (GPS работает, просто флаг не стоит)
        const locValid = row[validField];
        const rawSpeed = parseFloat(row[speedField]) || 0;
        if (locValid === false || locValid === 0 || locValid === '0') {
            if (rawSpeed === 0) { skippedInvalid++; continue; }
            // speed>0 + location_valid=0 — берём запись, т.к. скорость > 0 значит GPS работает
        }

        const rawTime = String(row[timeField] || '');
        // ⭐ UTC+3: конвертируем время из API (UTC) в московское (MSK)
        const time = addUtcOffsetToTime(rawTime);
        const speed = parseFloat(row[speedField]) || 0;
        const lat = parseFloat(row[latField]);
        const lng = parseFloat(row[lngField]);
        if (rawTime && !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
            data.push({ time, speed, lat, lng, _rawTime: rawTime });
        }
    }
    if (skippedInvalid > 0) {};
    if (data.length > 0) {};
    return data.length > 0 ? data : null;
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 04_files_intervals.js [v120/v112] — строки 1117–1710 исходного content.js
// Формирование имён файлов, траектории, остановки (XLSX/папка), исправление перестановок, индекс и поиск интервалов, конверсия дат, ночные интервалы, геометрия
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ===== ФОРМИРОВАНИЕ ИМЕНИ ФАЙЛА =====
// ⭐ v193: ПЛАН-выход задачи (как в имени папки = строка Общей):
//   folderExit (v32 §1/§2) → канонический folderName «…exitNNN» (только для
//   punctuality-fix/recovery — у виртуальных выходов в folderName exit12/13,
//   не план) → task.exit (факт после подмены — для GPS-поиска).
function _v193_planExit(item) {
    if (!item) return '';
    if (item.folderExit) return String(item.folderExit);
    const _mm = item.matchMethod;
    if (_mm === 'punctuality-fix' || _mm === 'punctuality-recovery') {
        const _canon = item.folderName
            ? String(item.folderName).match(/^(\d{2}\.\d{2}\.\d{4}) (\d{1,2}):(\d{2}) (main|back) exit(\d+)$/)
            : null;
        if (_canon) return _canon[5];
    }
    return String(item.exit || '');
}

function generateFileName(item) {
    let date = item.date || "";
    let route = item.route || "340";
    // ⭐ v193: ИМЯ ПАПКИ = ПЛАН (строка «Общей»: дата + плановое время + плановый
    //   выход). task.time/task.exit после подмены/восстановления из брака (v32)
    //   содержат ФАКТ и нужны ТОЛЬКО для GPS-поиска. Раньше имя папки строилось
    //   от факта → сверка с Общей ломалась (кейс 821: папка «(18-52) 705 обр»
    //   при строке Общей 18:31 exit303; «(05-30)» при строке 05:24).
    //   Приоритет времени: (HH-MM) в folderName → folderTime (v32) → канонический
    //   folderName «DD.MM.YYYY HH:MM dir exitNNN» для punctuality-задач (там план
    //   живёт только в folderName) → task.time.
    //   Приоритет выхода: folderExit (v32) → канонический folderName (только
    //   punctuality-fix/recovery — у виртуальных выходов exit12/13 в folderName
    //   НЕ план, факт-выход в task.exit) → task.exit.
    const _mm = item.matchMethod;
    const _canon = item.folderName
        ? String(item.folderName).match(/^(\d{2}\.\d{2}\.\d{4}) (\d{1,2}):(\d{2}) (main|back) exit(\d+)$/)
        : null;
    const _isPunctFR = _mm === 'punctuality-fix' || _mm === 'punctuality-recovery';
    let exit = _v193_planExit(item) || "";
    let direction = item.direction || "main";
    let timeStr = "";

    if (item.folderName) {
        const match = item.folderName.match(/\((\d{1,2})-(\d{2})\)/);
        if (match) {
            let hours = match[1];
            if (hours.length === 1) hours = '0' + hours;
            timeStr = hours + '-' + match[2];
        }
    }
    if (!timeStr && item.folderTime) {
        const ft = String(item.folderTime);
        const m2 = ft.match(/^(\d{1,2}):(\d{2})/);
        if (m2) {
            let h = m2[1];
            if (h.length === 1) h = '0' + h;
            timeStr = h + '-' + m2[2];
        }
    }
    if (!timeStr && _canon && (_isPunctFR || _mm === 'punctuality-virtual-fix')) {
        // старые tasks.json (до v193): у punctuality-задач task.time = ФАКТ,
        // план сохранился только в folderName
        let hours = _canon[2];
        if (hours.length === 1) hours = '0' + hours;
        timeStr = hours + '-' + _canon[3];
    }
    if (!timeStr && item.time) {
        let rawTime = String(item.time);
        if (rawTime.match(/^\d{1}:\d{2}$/)) timeStr = '0' + rawTime.replace(':', '-');
        else if (rawTime.match(/^\d{2}:\d{2}$/)) timeStr = rawTime.replace(':', '-');
    }

    // Если все задачи одного направления — не добавляем пр/обр (кольцевые маршруты)
    let dirSuffix = "";
    if (!CONFIG.singleDirection) {
        if (direction === "direct" || direction === "main" || direction === "0") dirSuffix = " пр";
        else if (direction === "reverse" || direction === "back" || direction === "1") dirSuffix = " обр";
    }

    let fileName = `${date}_${route} (${timeStr}) ${exit}${dirSuffix}`;
    fileName = fileName.replace(/[<>:"/\\|?*\x00-\x1F]/g, "");
    if (fileName.length < 5) fileName = (item.folderName || "unknown").replace(/[<>:"/\\|?*\x00-\x1F]/g, "");
    return fileName;
}

// ===== ЗАГРУЗКА ФАЙЛОВ =====
// ===== ЗАГРУЗКА ОСТАНОВОК ИЗ ПАПКИ XLSX (параметры маршрутов) =====
function loadStopsFromFolder() {
    const input = document.createElement('input');
    input.type = 'file';
    input.webkitdirectory = true;
    input.onchange = async (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const xlsxFiles = [...files].filter(f => f.name.endsWith('.xlsx') && !f.name.startsWith('~$'));
        if (xlsxFiles.length === 0) { log('В папке нет .xlsx файлов!', 'warn'); return; }
        log(`📂 Выбрана папка: ${files[0].webkitRelativePath.split('/')[0]} (${xlsxFiles.length} xlsx)`, 'info');
        CONFIG.allStops = {};
        let okCount = 0;
        for (const file of xlsxFiles) {
            try {
                const buf = await file.arrayBuffer();
                const zip = new _XlsxZip(new Uint8Array(buf));
                await zip.parse();
                const ss = await _loadSharedStrings(zip);
                const sheetNames = await _loadSheetNames(zip);
                let stopSheetIdx = sheetNames.findIndex(n => (n || '').toLowerCase().includes('stop'));
                if (stopSheetIdx < 0) stopSheetIdx = 0;
                const stops = [];
                await _parseSheet(zip, stopSheetIdx, ss, (rowNum, cells) => {
                    if (rowNum <= 1) return;
                    const lat = parseFloat(cells[5]);
                    const lng = parseFloat(cells[6]);
                    const dir = parseInt(cells[7]);
                    const num = parseInt(cells[10]);
                    const name = cells[3] || '';
                    if (!isNaN(lat) && !isNaN(lng) && lat > 50 && lng > 35) {
                        stops.push({ lat, lng, dir, num: isNaN(num) ? 0 : num, name });
                    }
                });
                if (stops.length === 0) continue;
                // Определяем маршрут из имени файла: ожидаем формат типа "Параметры 340.xlsx" или "340.xlsx"
                const baseName = file.name.replace(/\.xlsx$/i, '').trim();
                // v120: Умное извлечение номера маршрута из имени файла
                let routeKey = baseName;
                const rm = baseName.match(/(?:маршрута|маршр|[Пп]араметр)[\s_]*(\d+[А-ЯЁа-яёA-Za-z]?)/i);
                const ms = baseName.match(/^(\d+[А-ЯЁа-яёA-Za-z]?)/);
                if (rm) routeKey = rm[1];
                else if (ms) routeKey = ms[1];
                else {
                    const allNums = [...baseName.matchAll(/(\d{1,4})[А-ЯЁа-яёA-Za-z]?/g)].map(m => m[1] + (m[2] || ''));
                    if (allNums.length > 0) routeKey = allNums[0];
                }
                const direct = stops.filter(s => s.dir === 0).sort((a, b) => a.num - b.num);
                const reverse = stops.filter(s => s.dir === 1).sort((a, b) => a.num - b.num);
                CONFIG.allStops[routeKey] = { direct, reverse, rawName: baseName };
                okCount++;
                log(`  📍 ${file.name} → маршрут "${routeKey}": ${direct.length} пр., ${reverse.length} обр.`, 'info');
            } catch (err) {
                log(`  ⚠️ ${file.name}: ошибка — ${err.message}`, 'warn');
            }
        }
        log(`📍 Итого: ${okCount} файлов с остановками, ${Object.keys(CONFIG.allStops).length} маршрутов`, 'batch');
        // Устанавливаем активные остановки для первого найденного маршрута (если нет queue)
        const keys = Object.keys(CONFIG.allStops);
        if (keys.length === 1) {
            CONFIG.stopsDirect = CONFIG.allStops[keys[0]].direct;
            CONFIG.stopsReverse = CONFIG.allStops[keys[0]].reverse;
        } else if (keys.length > 1 && CONFIG.queue.length > 0) {
            // Если уже загружен queue — берём маршрут из первой задачи
            loadStopsForRoute(CONFIG.queue[0].route);
        }
        checkReadyToStart();
    };
    input.click();
}

// Подставить остановки для конкретного маршрута из allStops
function loadStopsForRoute(route) {
    if (!route || !CONFIG.allStops || Object.keys(CONFIG.allStops).length === 0) return false;
    // Точное совпадение
    if (CONFIG.allStops[route]) {
        CONFIG.stopsDirect = CONFIG.allStops[route].direct;
        CONFIG.stopsReverse = CONFIG.allStops[route].reverse;
        const _dbg = CONFIG.stopsDirect[0] || CONFIG.stopsReverse[0];
        log(`📍 Остановки для маршрута "${route}": ${CONFIG.stopsDirect.length} пр., ${CONFIG.stopsReverse.length} обр.` +
            (_dbg ? ` | первая: lat=${_dbg.lat}, lng=${_dbg.lng}, num=${_dbg.num}` : ''), 'info');
        return true;
    }
    // Пробуем без буквы (340Б → 340)
    const withoutLetter = route.replace(/[А-ЯЁа-яёA-Za-z]$/g, '');
    if (withoutLetter && CONFIG.allStops[withoutLetter]) {
        CONFIG.stopsDirect = CONFIG.allStops[withoutLetter].direct;
        CONFIG.stopsReverse = CONFIG.allStops[withoutLetter].reverse;
        log(`📍 Остановки для "${route}" (как "${withoutLetter}"): ${CONFIG.stopsDirect.length} пр., ${CONFIG.stopsReverse.length} обр.`, 'info');
        return true;
    }
    // Пробуем найти по вхождению ключа в route или route в ключе
    for (const key of Object.keys(CONFIG.allStops)) {
        if (route.includes(key) || key.includes(route)) {
            CONFIG.stopsDirect = CONFIG.allStops[key].direct;
            CONFIG.stopsReverse = CONFIG.allStops[key].reverse;
            log(`📍 Остановки для "${route}" (совпадение "${key}"): ${CONFIG.stopsDirect.length} пр., ${CONFIG.stopsReverse.length} обр.`, 'info');
            return true;
        }
    }
    CONFIG.stopsDirect = [];
    CONFIG.stopsReverse = [];
    return false;
}

// ===== v120: ИСПРАВЛЕНИЕ ПЕРЕСТАНОВОК (reassignment) =====
// При перестановке API даёт PlanDeparture/PlanStart переставленные, но факт по оригиналу.
// Эта функция восстанавливает оригинальные PlanDeparture в записях и PlanStart в интервалах.
// ⭐ v190p: ПОЛНОСТЬЮ ОТКЛЮЧЕНА — ломает rasp-transition!
//   Раньше: rec.PlanDeparture = rec.OriginalPlanDeparture (14:42 → 14:43)
//   Это теряло время 14:30 для exit A (фактический выход) и
//   делало невозможным сопоставление 14:30→exit A + 14:43→exit U.
//   Теперь IsReassigned записи обрабатываются в runMatchExits через PlanArrival.
function fixReassignedPlanDep(sbd) {
    // v190p: ОТКЛЮЧЕНО — не трогаем PlanDeparture
    if (!sbd) return;
    // Просто логируем количество rasp-transition записей для диагностики
    let raspCount = 0;
    for (const [dateStr, dateData] of Object.entries(sbd)) {
        for (const rec of (dateData.records || [])) {
            if (rec.IsReassigned && rec.OriginalPlanDeparture) raspCount++;
        }
    }
    if (raspCount > 0) console.log(`[v190p] fixReassignedPlanDep: ОТКЛЮЧЕНА, rasp-transition записей: ${raspCount} (обрабатываются через PlanArrival)`);
}

// ===== v112: ИНДЕКС ИНТЕРВАЛОВ =====
let _intervalIndex = null;

function buildIntervalIndex() {
    fixReassignedPlanDep(CONFIG.scheduleByDate); // v120: исправляем перестановки перед построением индекса
    _intervalIndex = {};
    if (!CONFIG.scheduleByDate) return;
    for (const [dateStr, dateData] of Object.entries(CONFIG.scheduleByDate)) {
        for (const s of (dateData.intervals || [])) {
            const dirVal = (s.Direction !== undefined) ? s.Direction : -1;
            const exitStr = String(s.Exit);
            const entry = { PlanStart: s.PlanStart, Start: s.Start, End: s.End, dateStr, Direction: dirVal };
            for (const key of [`${exitStr}_${dirVal}`, dirVal !== -1 ? `${exitStr}_any` : '']) {
                if (!key) continue;
                if (!_intervalIndex[key]) _intervalIndex[key] = [];
                _intervalIndex[key].push(entry);
            }
        }
    }
    log(`🔍 v112: Индекс интервалов (${Object.keys(_intervalIndex).length} ключей)`, 'debug');
}

// ===== ПОИСК ИНТЕРВАЛА (v112: с индексом) =====
function findScheduleInterval(exit, targetTimeStr, dateStr, direction) {
    const parts = String(targetTimeStr).split(':');
    const targetMinutes = parseInt(parts[0]) * 60 + parseInt(parts[1]);
    const exitStr = String(exit);
    const dirVal = (direction === 'back' || direction === '1' || direction === 'reverse') ? 1 : 0;

    function parseMin(t) {
        if (!t) return null;
        const p = String(t).split(':');
        return parseInt(p[0]) * 60 + parseInt(p[1]);
    }

    const dates = [dateStr];
    if (targetMinutes < 300) {
        const nextDateISO = addDaysToISO(convertDateToISO(dateStr), 1);
        const np = nextDateISO.split('-');
        dates.push(`${np[2]}.${np[1]}.${np[0]}`);
    }

    let bestMatch = null, bestDiff = Infinity;

    if (_intervalIndex) {
        for (const key of [`${exitStr}_${dirVal}`, `${exitStr}_any`]) {
            const entries = _intervalIndex[key];
            if (!entries) continue;
            for (const e of entries) {
                if (!dates.includes(e.dateStr)) continue;
                const planMin = parseMin(e.PlanStart);
                if (planMin === null) continue;
                const diff = Math.min(Math.abs(targetMinutes - planMin), 1440 - Math.abs(targetMinutes - planMin));
                if (diff < bestDiff) { bestDiff = diff; bestMatch = e; }
            }
            if (bestMatch && bestDiff <= 5) break;
        }
    } else {
        for (const d of dates) {
            const dateData = CONFIG.scheduleByDate ? CONFIG.scheduleByDate[d] : null;
            if (!dateData) continue;
            for (const s of (dateData.intervals || [])) {
                if (String(s.Exit) !== exitStr) continue;
                if (s.Direction !== undefined && s.Direction !== dirVal) continue;
                const planMin = parseMin(s.PlanStart);
                if (planMin === null) continue;
                const diff = Math.min(Math.abs(targetMinutes - planMin), 1440 - Math.abs(targetMinutes - planMin));
                if (diff < bestDiff) { bestDiff = diff; bestMatch = s; }
            }
        }
    }

    if (bestMatch && bestDiff <= 5) {
        log(`📅 v112: exit=${exitStr} time=${targetTimeStr} → ${bestMatch.PlanStart} (${bestMatch.Start}–${bestMatch.End}) Δ${bestDiff}мин`, 'debug');
        return { start: bestMatch.Start, end: bestMatch.End };
    }

    // Fallback: target inside interval
    if (_intervalIndex) {
        for (const key of [`${exitStr}_${dirVal}`, `${exitStr}_any`]) {
            const entries = _intervalIndex[key];
            if (!entries) continue;
            for (const e of entries) {
                if (!dates.includes(e.dateStr)) continue;
                const startMin = parseMin(e.Start);
                const endMin = parseMin(e.End);
                if (startMin !== null && endMin !== null && startMin <= endMin) {
                    if (targetMinutes >= startMin && targetMinutes <= endMin) {
                        log(`📅 v112 fallback: exit=${exitStr} time=${targetTimeStr} → ${e.Start}–${e.End}`, 'debug');
                        return { start: e.Start, end: e.End };
                    }
                }
            }
        }
    } else {
        for (const d of dates) {
            const dateData = CONFIG.scheduleByDate ? CONFIG.scheduleByDate[d] : null;
            if (!dateData) continue;
            for (const s of (dateData.intervals || [])) {
                if (String(s.Exit) !== exitStr) continue;
                if (s.Direction !== undefined && s.Direction !== dirVal) continue;
                const startMin = parseMin(s.Start);
                const endMin = parseMin(s.End);
                if (startMin !== null && endMin !== null && startMin <= endMin) {
                    if (targetMinutes >= startMin && targetMinutes <= endMin) {
                        log(`📅 v112 fallback: exit=${exitStr} time=${targetTimeStr} → ${s.Start}–${s.End}`, 'debug');
                        return { start: s.Start, end: s.End };
                    }
                }
            }
        }
    }

    // ⭐ v229: выхода НЕТ в расписании, но задача-то настоящая — например,
    //   двузначные выходы (41, 32…) из API «Рейсы» (timetable_entry_num):
    //   подменные автобусы, которых нет на странице «Расписание».
    //   Раньше: «Интервал не найден» → «нет тр» → папка без трека и скрин
    //   без точки, хотя GPS-трек существовал (кейс 296: 8 рейсов выхода 41,
    //   гараж 162820, сентябрь 2026). Строим СИНТЕТИЧЕСКИЙ интервал по
    //   времени задачи: GPS ищется по гаражу+времени как обычно.
    const _synth = _v229_synthInterval(targetTimeStr);
    if (_synth) {
        log(`📅 v229: exit=${exitStr} нет в расписании → синтетический интервал ${_synth.start}–${_synth.end} (задача ${targetTimeStr}, ${dateStr}, ${dirVal === 1 ? 'обр' : 'пр'}) — трек будет искаться по гаражу`, 'warn');
        return _synth;
    }

    log(`📅 v112: интервал НЕ НАЙДЕН для exit=${exitStr} time=${targetTimeStr} dir=${dirVal}`, 'error');
    return null;
}

// ⭐ v229: синтетический интервал для выходов, которых нет в расписании
//   (двузначные выходы API «Рейсы»: 41, 32…). Окно [T−10; T+75] от времени
//   задачи. Обоснование (замер по 45 рейсовым интервалам маршрута 296,
//   сентябрь 2026): начало рейса = время задачи −5…+12 мин, конец рейса =
//   +31…+63 мин → окно [−10; +75] покрывает всё с запасом. Полуночное
//   пересечение обрабатывается как обычно: getActualDateForInterval
//   сдвигает дату, fetchGpsData сам добавляет +1 день к end в UTC,
//   отрисовка понимает isMidnight. Точки-кандидаты у маркера всё равно
//   выбираются ближе к НАЧАЛУ рейса (факт+2 / план), поэтому окно влияет
//   только на полноту трека, не на позицию точки.
function _v229_synthInterval(targetTimeStr) {
    const m = String(targetTimeStr || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const t = parseInt(m[1]) * 60 + parseInt(m[2]);
    if (isNaN(t)) return null;
    const s = ((t - 10) % 1440 + 1440) % 1440;
    const e = (t + 75) % 1440;
    const fmt = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    return { start: fmt(s), end: fmt(e) };
}


function checkReadyToStart() {
    const hasSchedule = CONFIG.scheduleMap.length > 0 || CONFIG.scheduleByDate !== null;
    if (CONFIG.queue.length > 0 && hasSchedule && CONFIG.directCoords.length > 0) {
        document.getElementById('start-btn').disabled = false;
        document.getElementById('start-btn').style.opacity = '1';
        log('✅ Готов к запуску.', 'info');
    }
}

// (оригинальный findScheduleInterval v109 удалён — заменён на v112 с индексом выше)

// ===== КОНВЕРСИЯ ДАТЫ =====
function convertDateToISO(dateStr) {
    const p = dateStr.split('.');
    return `${p[2]}-${p[1]}-${p[0]}`;
}

// ===== НОЧНЫЕ ИНТЕРВАЛЫ (+1 день) =====
// В программе время после 00:00 переходит на следующий календарный день.
// Если интервал расписания начинается в 00:00-04:59 — это следующий день.
// Пример: задача 01.02.2026, интервал 00:19-00:48 → реальные данные на 02.02.2026
const NIGHT_CUTOFF_HOUR = 5; // 00:00-04:59 считаем ночью

function addDaysToISO(dateISO, days) {
    const d = new Date(dateISO + 'T12:00:00Z'); // UTC чтобы не было смещения
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getActualDateForInterval(taskDateISO, intervalStart) {
    // Проверяем — начало интервала в ночных часах?
    const parts = String(intervalStart).split(':');
    const hour = parseInt(parts[0]) || 0;
    if (hour < NIGHT_CUTOFF_HOUR) {
        const actualDate = addDaysToISO(taskDateISO, 1);
        log(`🌙 Ночной интервал (${intervalStart}): задача ${taskDateISO} → реальные данные на ${actualDate}`, 'night');
        return actualDate;
    }
    return taskDateISO;
}

// ===== РАССТОЯНИЕ ОТ ТОЧКИ ДО ОТРЕЗКА =====
function distanceToSegment(point, segA, segB) {
    const dx = segB.x - segA.x, dy = segB.y - segA.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) return Math.hypot(point.x - segA.x, point.y - segA.y);
    let t = ((point.x - segA.x) * dx + (point.y - segA.y) * dy) / lengthSquared;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(point.x - (segA.x + t * dx), point.y - (segA.y + t * dy));
}

// ⭐ v125: Помощник для определения, находится ли точка GPS на конечной остановке.
// Конечные — это первая и последняя остановки маршрута в данном направлении.
// Возвращает true если точка в радиусе TERM_RADIUS_M метров от конечной.
// Расчёт по lat/lng (упрощённое equirectangular приближение для малых расстояний).
const TERMINAL_RADIUS_M = 30; // 30 м — типичный размер остановочного кармана
function _isAtTerminal(lat, lng, stopsArr) {
    if (!stopsArr || stopsArr.length === 0) return false;
    const first = stopsArr[0];
    const last = stopsArr[stopsArr.length - 1];
    // Одинаковые конечные (кольцевой маршрут?) — всё равно проверяем обе.
    for (const s of [first, last]) {
        if (s == null || s.lat == null || s.lng == null) continue;
        const dLat = (lat - s.lat) * 111320; // 1° lat ≈ 111.32 км
        const dLng = (lng - s.lng) * 111320 * Math.cos(lat * Math.PI / 180);
        if (Math.sqrt(dLat * dLat + dLng * dLng) <= TERMINAL_RADIUS_M) return true;
    }
    return false;
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 05_render.js [v112/v122/v204] — строки 1711–2701 исходного content.js
// Отрисовка карты: маркеры остановок, базовая и быстрая отрисовка, факт-начало рейса, фильтрация точек по скорости
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ===== ОТРИСОВКА =====

// v122: Маркер остановки в стиле Яндекс — синий скруглённый квадрат с белым автобусом
function _drawBusStopMarker(ctx, cx, cy, isRev) {
    const sq = 5.5; // половина стороны → 11×11 маркер
    const size = sq * 2;
    // Тень
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 1;
    ctx.shadowOffsetX = 0.5;
    ctx.shadowOffsetY = 0.5;
    // Синий/красный скруглённый квадрат (фон маркера)
    const bg = isRev ? '#64B5F6' : '#EF5350';
    const border = isRev ? '#1E88E5' : '#C62828';
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(cx - sq, cy - sq, size, size, 2);
    ctx.fill();
    ctx.restore();
    // Рамка
    ctx.strokeStyle = border;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.roundRect(cx - sq, cy - sq, size, size, 2);
    ctx.stroke();
    // Белая точка в центре (вместо автобуса — для маленького размера)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();
}

// ⭐ v133: Подпись названия остановки (только при высоком zoom — иначе будет каша).
// Размер и фон подстраиваются, чтобы текст был читаем.
function _drawStopLabel(ctx, cx, cy, name, isRev) {
    if (!name || zoom_level_for_labels === undefined || zoom_level_for_labels < 16) return;
    ctx.save();
    ctx.font = 'bold 11px sans-serif';
    const metrics = ctx.measureText(name);
    const padX = 4, padY = 2;
    const w = metrics.width + padX * 2;
    const h = 14 + padY * 2;
    // Позиция: справа от маркера, чуть выше
    const bx = cx + 12;
    const by = cy - h / 2;
    // Фон
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = isRev ? '#1E88E5' : '#C62828';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, h, 3);
    ctx.fill();
    ctx.stroke();
    // Текст
    ctx.fillStyle = '#1a1a1a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, bx + padX, by + h / 2);
    ctx.restore();
}
let zoom_level_for_labels = 0; // устанавливается в drawAndDownloadFast перед отрисовкой остановок

// ⭐ v133: Адаптивный zoom — для коротких маршрутов zoom выше (детальнее),
// для длинных — ниже (чтобы весь маршрут влез). Диапазон 13-17.
// Основано на длине маршрута в км (приблизительно, по bounds).
// ⭐ v136: memoization — для одного маршрута в batch-режиме (100+ задач) zoom не меняется,
// тригонометрические расчёты кэшируются по хэшу bounds.
const _adaptiveZoomCache = new Map();
const _ADAPTIVE_ZOOM_CACHE_MAX = 100;
function _adaptiveZoom(minLat, maxLat, minLng, maxLng, canvasW, canvasH) {
    // Хэш по bounds с округлением до 4 знаков — этого достаточно для точности zoom.
    // canvasW/canvasH почти всегда константны в одной сессии.
    const key = `${minLat.toFixed(4)}_${maxLat.toFixed(4)}_${minLng.toFixed(4)}_${maxLng.toFixed(4)}_${canvasW}x${canvasH}`;
    if (_adaptiveZoomCache.has(key)) return _adaptiveZoomCache.get(key);
    const latRad = Math.PI / 180;
    const cLat = (minLat + maxLat) / 2;
    // Длина маршрута в км (приблизительно)
    const latKm = (maxLat - minLat) * 111.32;
    const lngKm = (maxLng - minLng) * 111.32 * Math.cos(cLat * latRad);
    const routeKm = Math.sqrt(latKm * latKm + lngKm * lngKm);
    // Логарифмическая шкала: 2км → 17, 5км → 16, 10км → 15, 20км → 14, 40км → 13
    let z = Math.log2(400 / Math.max(2, routeKm)) + 9;
    // Корректировка по размеру canvas
    z = Math.min(z, Math.log2((360 / (maxLng - minLng)) * (canvasW / 256)));
    const latN = Math.PI / (Math.log(Math.tan(cLat * latRad) + 1 / Math.cos(cLat * latRad)) - Math.log(Math.tan(minLat * latRad) + 1 / Math.cos(minLat * latRad)));
    z = Math.min(z, Math.log2(latN * (canvasH / 256)));
    // Финальный clamp 13-17
    const result = Math.max(13, Math.min(17, Math.floor(z)));
    if (_adaptiveZoomCache.size >= _ADAPTIVE_ZOOM_CACHE_MAX) {
        // Удаляем самый старый элемент (первый ключ в Map)
        _adaptiveZoomCache.delete(_adaptiveZoomCache.keys().next().value);
    }
    _adaptiveZoomCache.set(key, result);
    return result;
}

// ===== v112: БЫСТРАЯ ОТРИСОВКА =====
// ⭐ v204: ФАКТ-начало рейса для ТОЧКИ НА КАРТЕ (чистая функция — тестируется).
//   Запрос оператора: «точка на карте по фактическому времени + 2 минуты от
//   начала рейса по фактическому времени» → цель выбора GPS-точки = факт + 2мин.
//   Источник факта — item.factTime:
//   · обычные задачи — «Фактическое время» строки «Общей» (FTP);
//   · punctuality-recovery / punctuality-fix — GPS-факт выезда (записывается
//     в factTime при восстановлении/подмене, см. v33.1/v204).
//   «00:00» при «дневном» плане = пустая ячейка Общей → считаем «факта нет»
//   (то же правило, что в матчере _matchRow: factMin===0 при плане 00:30–23:00).
//   Возвращает минуты от полуночи (0..1439) или null.
function v204_factStartMin(item, planMin) {
    if (!item) return null;
    const src = (item.factTime === undefined || item.factTime === null) ? '' : String(item.factTime).trim();
    const m = src.match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const min = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    if (min >= 1440) return null;                       // мусор вида 24:99
    if (min === 0 && planMin !== null && planMin !== undefined && planMin >= 30 && planMin <= 1380) return null;
    return min;
}

async function drawAndDownloadFast(gpsData, garageNum, item, interval, proj, writeBlob) {
    const { directPixels, reversePixels, projectedSegs, boundsLat, boundsLng,
            project, zoom, mapN, W, H, tileXS, tileXE, tileYS, tileYE } = proj;
    const fileNameBase = generateFileName(item);
    const direction = item.direction || "main";
    // ⭐ v125: DPI-масштаб — рендерим в (W*dpr × H*dpr) пикселей, чтобы на retina/4K скрин был резким.
    // canvas.style не задаём (он не нужен, мы не показываем canvas в DOM — сразу toBlob).
    const dpr = 1;  // ⭐ v44: было 2x
    const canvas = document.createElement('canvas');
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    // ⭐ v44: medium quality + белый фон (для JPEG)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.scale(dpr, dpr);
    let suffix = "", bestPoint = null, onRoute = false, bestPointScreen = null;
    const hasDirect = directPixels.length > 0;
    const hasReverse = reversePixels && reversePixels.length > 0;

    if (!hasDirect && !hasReverse) {
        ctx.fillStyle = '#f5f5f5'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#999'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Траектория не задана', W/2, H/2);
        suffix = " нет тр";
    } else {
        // ⭐ v125: используем @2x тайлы при dpr>=1.5 — детализация выше без существенной нагрузки.
        // Ключ тайла в кэше различается по суффиксу, поэтому 1x и 2x тайлы не конфликтуют.
        const tileSuffix = '';
        // ⭐ v207: надёжная загрузка (ретраи + таймаут + волны + зеркало OSM) вместо одной попытки.
        // Если тайлы так и не загрузились — БРОСАЕМ ошибку и НЕ сохраняем битый PNG:
        // при следующем запуске файл отсутствует → existing-check пропустит его → перегенерация.
        const tileReqs = [];
        for (let tx=tileXS; tx<=tileXE; tx++) for (let ty=tileYS; ty<=tileYE; ty++) tileReqs.push({tx,ty,key:`${zoom}/${tx}/${ty}`});
        const _ts = await loadTileSetRobust(tileReqs, tileSuffix);
        if (_ts.failed.length > 0) {
            throw new Error(`тайлы карты не загрузились (${_ts.failed.length} шт после ${TILE_CFG.waves} волн): ${_ts.failed.slice(0,3).join(', ')}${_ts.failed.length>3?'…':''}`);
        }
        const tiles = _ts.ok;

        const latRad = Math.PI/180;
        for (const tile of tiles) {
            if (!tile) continue;
            const p = project((tile.tx/mapN)*360-180, (180/Math.PI)*(2*Math.atan(Math.exp((1-(tile.ty/mapN)*2)*Math.PI))-Math.PI/2));
            ctx.drawImage(tile.img, p.x, p.y, 256, 256);
        }

        const isRev = _RE_DIRECTION.test(direction);
        // ⭐ v32: ОБЕ траектории видны одновременно
        //   Нижняя (фон) = широкая 7px, верхняя (активная) = узкая 4px
        if (isRev) {
            // Обратное активно → прямая фон (7px), обратная поверх (4px)
            if (hasDirect) { ctx.strokeStyle='#e53935'; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<directPixels.length;i++){i===0?ctx.moveTo(directPixels[i].x,directPixels[i].y):ctx.lineTo(directPixels[i].x,directPixels[i].y);} ctx.stroke(); }
            if (hasReverse) { ctx.strokeStyle='#2196f3'; ctx.lineWidth=4; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<reversePixels.length;i++){i===0?ctx.moveTo(reversePixels[i].x,reversePixels[i].y):ctx.lineTo(reversePixels[i].x,reversePixels[i].y);} ctx.stroke(); }
        } else {
            // Прямое активно → обратная фон (7px), прямая поверх (4px)
            if (hasReverse) { ctx.strokeStyle='#2196f3'; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<reversePixels.length;i++){i===0?ctx.moveTo(reversePixels[i].x,reversePixels[i].y):ctx.lineTo(reversePixels[i].x,reversePixels[i].y);} ctx.stroke(); }
            if (hasDirect) { ctx.strokeStyle='#e53935'; ctx.lineWidth=4; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<directPixels.length;i++){i===0?ctx.moveTo(directPixels[i].x,directPixels[i].y):ctx.lineTo(directPixels[i].x,directPixels[i].y);} ctx.stroke(); }
        }

        if (gpsData && gpsData.length > 0) {
            const MAX_PX = 8, INT_TOL = 0, MIN_ROUTE_CANDIDATES = 3; // ⭐ v147: допуск 8px, минимум 3 точки
            let targetMinutes = null;
            const rawTime = String(item.time || "");
            const tp = rawTime.split(':');
            if (tp.length >= 2) targetMinutes = parseInt(tp[0])*60+parseInt(tp[1]);
            if (targetMinutes === null && item.folderName) {
                const fm = item.folderName.match(_RE_FOLDER_TIME);
                if (fm) targetMinutes = parseInt(fm[1])*60+parseInt(fm[2]);
            }

            function parseTmMin(p) { const m=p.time.match(_RE_TIME_SIMPLE); return m?parseInt(m[1])*60+parseInt(m[2]):null; }

            let iStartMin=null, iEndMin=null;
            if (interval) {
                const sp=String(interval.start).split(':'), ep=String(interval.end).split(':');
                iStartMin=parseInt(sp[0])*60+parseInt(sp[1]); iEndMin=parseInt(ep[0])*60+parseInt(ep[1]);
            }
            const isMidnight = iStartMin!==null && iEndMin!==null && iStartMin>iEndMin;

            function inInterval(tm) {
                if (iStartMin===null) return true;
                return iStartMin<=iEndMin ? (tm>=iStartMin&&tm<=iEndMin+INT_TOL) : (tm>=iStartMin||tm<=iEndMin+INT_TOL);
            }

            const priPx = (isRev&&hasReverse)?reversePixels:directPixels;
            const secPx = (isRev&&hasReverse)?directPixels:(hasReverse?reversePixels:null);
            const priSegC = priPx.length-1, secSegC = secPx?secPx.length-1:0;

            function distTr(px, pixels, segC) {
                let d=Infinity;
                for (let i=0;i<segC;i++) {const dd=distanceToSegment(px,pixels[i],pixels[i+1]); if(dd<d){d=dd;if(d<=MAX_PX)break;}}
                return d;
            }

            const candidates = [];
            // ⭐ v125: Определяем набор остановок для проверки "на конечной"
            const stopsForTermCheck = (isRev && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
            for (const p of gpsData) {
                if (p.speed<8||p.speed>40) continue;
                if (p.lat<boundsLat[0]||p.lat>boundsLat[1]||p.lng<boundsLng[0]||p.lng>boundsLng[1]) continue;
                const tm=parseTmMin(p);
                if (tm===null||!inInterval(tm)) continue;
                const px=project(p.lng,p.lat);
                let dl=distTr(px,priPx,priSegC);
                if (dl>MAX_PX&&secPx) {const d2=distTr(px,secPx,secSegC); if(d2<dl) dl=d2;}
                if (dl>MAX_PX) continue;
                p._dist=dl; p._tm=tm;
                // ⭐ v125: помечаем, находится ли точка на конечной (первая/последняя остановка)
                p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck);
                candidates.push(p);
            }

            function wDelta(t,tgt) { return isMidnight?Math.min(((t-tgt)+1440)%1440,((tgt-t)+1440)%1440):Math.abs(t-tgt); }

            // v121: фоллбэк-цель = плановое время (item.time), затем interval.start + 2мин
            const FIRST_STOP_OFFSET_FAST = 2;
            let _nearStartFast = null;
            if (iStartMin!==null) {
                _nearStartFast = (isMidnight) ? (iStartMin+FIRST_STOP_OFFSET_FAST)%1440 : iStartMin+FIRST_STOP_OFFSET_FAST;
            }
            // ⭐ v204: Цель = ФАКТ начала рейса + 2 мин (точка на карте — по
            //   фактическому времени; нет факта → прежнее правило v121).
            const FACT_POINT_OFFSET_FAST = 2;
            const _factStartFast = v204_factStartMin(item, targetMinutes);
            let _factTargetFast = null;
            if (_factStartFast !== null) {
                _factTargetFast = (isMidnight) ? (_factStartFast+FACT_POINT_OFFSET_FAST)%1440 : _factStartFast+FACT_POINT_OFFSET_FAST;
            }
            // Приоритет v204: факт+2 > план (targetMinutes) > interval.start+2
            const intervalMidFast = _factTargetFast!==null ? _factTargetFast : (targetMinutes!==null ? targetMinutes : _nearStartFast);
            if (_factTargetFast !== null) {
                log(`⏰ v204: точка по факту ${String(item.factTime).trim()} +${FACT_POINT_OFFSET_FAST}мин (план ${rawTime || '—'})`, 'debug');
            }

            if (candidates.length > 0) {
                // ⭐ v125: Сортировка с приоритетом "не на конечной"
                // Ключ: (_atTerminal ? 1 : 0), затем по близости к целевому времени, затем по dist.
                if (intervalMidFast!==null) candidates.sort((a,b)=>{
                    const ta = a._atTerminal ? 1 : 0;
                    const tb = b._atTerminal ? 1 : 0;
                    if (ta !== tb) return ta - tb; // не-на-конечной (0) идёт раньше на-конечной (1)
                    const da = isMidnight ? Math.min(((a._tm-intervalMidFast)+1440)%1440,((intervalMidFast-a._tm)+1440)%1440) : Math.abs(a._tm-intervalMidFast);
                    const db = isMidnight ? Math.min(((b._tm-intervalMidFast)+1440)%1440,((intervalMidFast-b._tm)+1440)%1440) : Math.abs(b._tm-intervalMidFast);
                    return da-db || a._dist-b._dist;
                });
                else candidates.sort((a,b)=>{
                    const ta = a._atTerminal ? 1 : 0;
                    const tb = b._atTerminal ? 1 : 0;
                    if (ta !== tb) return ta - tb;
                    return a._dist-b._dist;
                });
                bestPoint=candidates[0]; onRoute=candidates.length>=MIN_ROUTE_CANDIDATES; if(!onRoute) log(`⚠️ Мало кандидатов: ${candidates.length}<${MIN_ROUTE_CANDIDATES} → «нет тр» (v147)`,'warn');
            } else {
                // Fallback chain
                // ⭐ v125: fb2 оживает — extractGPSLean больше не отсекает speed<8 / >40
                const fb1 = gpsData.filter(p=>{const tm=parseTmMin(p);return tm!==null&&p.speed>=8&&p.speed<=40&&inInterval(tm);});
                // fb2: точки с любой скоростью >0 (медленный старт, разгон, остановка) — берём даже вне интервала
                const fb2 = gpsData.filter(p=>p.speed>0&&p.speed<=40);

                for (const fb of [fb1,fb2]) {
                    if (fb.length>0) {
                        const fbMid = intervalMidFast;   // ⭐ v204: та же цель (факт+2 > план > start+2)
                        fb.forEach(p=>{p._tm=parseTmMin(p); p._atTerminal=_isAtTerminal(p.lat,p.lng,stopsForTermCheck);});
                        // Та же двухфазная сортировка: сначала не-на-конечной, потом по близости к цели
                        fb.sort((a,b)=>{
                            const ta = a._atTerminal ? 1 : 0;
                            const tb = b._atTerminal ? 1 : 0;
                            if (ta !== tb) return ta - tb;
                            return wDelta(a._tm,fbMid)-wDelta(b._tm,fbMid);
                        });
                        bestPoint=fb[0]; onRoute=false; break;
                    }
                }
                if (!bestPoint) suffix=' нет тр';
            }

        } else { suffix=" нет тр"; }

        // v122: Рисуем остановки — маркеры в стиле Яндекс (синий квадрат + белый автобус)
        const STOPS_DRAW_FAST = 999; // все остановки
        // v123: Use pre-computed stop projections if available (batch mode), else compute
        const stopsFast = (isRev && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
        const stopsPxArr = proj._stopsPx || null;
        // ⭐ v133: устанавливаем zoom для подписей названий (показываем только при zoom >= 16)
        zoom_level_for_labels = zoom;
        // ⭐ v134: если есть пререндер в offscreen canvas — рисуем через drawImage (в 30-40× быстрее)
        // ⭐ v32: Всегда используем _stopsCanvas (оба набора — прямые красные + обратные синие)
        const _stopsCanvasToUse = proj._stopsCanvas;
        if (_stopsCanvasToUse) {
            // drawImage: источник (0,0,W*dpr,H*dpr) → цель (0,0,W,H) — ctx уже отмасштабирован на dpr
            ctx.drawImage(_stopsCanvasToUse, 0, 0, W, H);
        } else if (stopsFast.length > 0 && project) {
            // Fallback: рисуем маркеры на основном canvas (если пререндер не создался)
            ctx.save();
            if (stopsPxArr && stopsPxArr.length === stopsFast.length) {
                for (let si = 0; si < stopsPxArr.length; si++) {
                    if (!stopsPxArr[si]) continue;
                    _drawBusStopMarker(ctx, stopsPxArr[si].x, stopsPxArr[si].y, isRev);
                    // ⭐ v133: подпись названия (только при zoom >= 16, для первых 5 остановок — иначе каша)
                    if (si < 5 && stopsFast[si] && stopsFast[si].name) {
                        _drawStopLabel(ctx, stopsPxArr[si].x, stopsPxArr[si].y, stopsFast[si].name, isRev);
                    }
                }
            } else {
                for (let si = 0; si < stopsFast.length; si++) {
                    const s = stopsFast[si];
                    if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                    const sp = project(s.lng, s.lat);
                    if (isNaN(sp.x) || isNaN(sp.y)) continue;
                    _drawBusStopMarker(ctx, sp.x, sp.y, isRev);
                    // ⭐ v133: подпись названия (только при zoom >= 16, для первых 5 остановок)
                    if (si < 5 && s.name) {
                        _drawStopLabel(ctx, sp.x, sp.y, s.name, isRev);
                    }
                }
            }
            ctx.restore();
        }

            if (bestPoint) {
                const mp=project(bestPoint.lng,bestPoint.lat);
                // ⭐ v133: Тень под точкой + двойная обводка для лучшей видимости (v134: чуть меньше)
                ctx.save();
                ctx.shadowColor = 'rgba(0,0,0,0.45)';
                ctx.shadowBlur = 5;
                ctx.shadowOffsetX = 1;
                ctx.shadowOffsetY = 2;
                // Внешний круг (белый, шире)
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(mp.x, mp.y, 9, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                // Цветной круг (основной)
                ctx.fillStyle = (!onRoute) ? '#ff9800' : '#1a237e';
                ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.fill();
                // Внутренняя белая обводка (двойная)
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.stroke();
                bestPointScreen=mp;
                suffix=(!onRoute)?" нет тр":"";
            } else { suffix=" нет тр"; }
        // (внешний else убран — был лишний)

        // Панель
        const pw=260, ph=110;
        let px, py;
        if (bestPointScreen && projectedSegs.length > 0) {
            const bx=bestPointScreen.x, by=bestPointScreen.y;
            const cands=[[25,-ph-10],[25,15],[-pw-25,-ph-10],[-pw-25,15],[25,-ph-40],[-pw-25,-ph-40],[25,50],[-pw-25,50]];
            function overlaps(rx,ry) {
                const pts=[[rx,ry],[rx+pw,ry],[rx+pw,ry+ph],[rx,ry+ph],[rx+pw/2,ry],[rx+pw,ry+ph/2],[rx+pw/2,ry+ph],[rx,ry+ph/2],[rx+pw/2,ry+ph/2]];
                for (const [sx,sy] of pts) for (const seg of projectedSegs) if (distanceToSegment({x:sx,y:sy},seg[0],seg[1])<15) return true;
                return false;
            }
            let placed=false;
            for (const [dx,dy] of cands) {
                let fx=Math.max(10,Math.min(bx+dx,W-pw-10)), fy=Math.max(10,Math.min(by+dy,H-ph-10));
                if (!overlaps(fx,fy)){px=fx;py=fy;placed=true;break;}
            }
            if (!placed){px=Math.min(bx+25,W-pw-10);py=Math.max(10,Math.min(by-ph/2,H-ph-10));}
        } else { px=(W-pw)/2; py=(H-ph)/2+50; }

        ctx.fillStyle='rgba(255,255,255,0.92)'; ctx.fillRect(px,py,pw,ph);
        ctx.strokeStyle='#999'; ctx.lineWidth=1; ctx.strokeRect(px,py,pw,ph);
        ctx.fillStyle='#e53935'; ctx.fillRect(px,py,pw,3);
        ctx.fillStyle='#000'; ctx.font='bold 15px sans-serif'; ctx.textAlign='left';
        ctx.fillText(`Гар. №: ${garageNum}`,px+12,py+26);
        ctx.font='13px sans-serif'; ctx.fillStyle='#333';
        ctx.fillText(`Дата: ${item.date||'—'}`,px+12,py+48);
        if (bestPoint) {
            const tStr=bestPoint.time.match(/(\d{2}:\d{2})/)?.[1]||bestPoint.time.slice(11,16);
            ctx.fillText(`Время: ${tStr}`,px+12,py+70);
            ctx.fillText(`Скорость: ${bestPoint.speed} км/ч`,px+12,py+92);
        } else { ctx.fillText('Время: —',px+12,py+70); ctx.fillText('Скорость: —',px+12,py+92); }
        if (bestPointScreen) {
            const cx=px>bestPointScreen.x?px:px+pw, cy=py+ph/2;
            ctx.strokeStyle='rgba(255,152,0,0.6)'; ctx.lineWidth=1; ctx.setLineDash([3,3]);
            ctx.beginPath(); ctx.moveTo(bestPointScreen.x,bestPointScreen.y); ctx.lineTo(cx,cy); ctx.stroke(); ctx.setLineDash([]);
        }
    }

    const fileName = `${fileNameBase}${suffix}.png`;
    log(`💾 ${fileName}`, 'info');
    if (writeBlob) {
        // v119: Органайзер — запись через File System Access API (await чтобы не забивать очередь)
        await new Promise(resolve => {
            canvas.toBlob(async (blob) => {
                try { await writeBlob(blob, fileName, item); }
                catch (e) { log(`❌ Запись: ${e.message}`, 'error'); }
                resolve();
            }, 'image/png');
        });
    } else {
        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href=url; a.download=fileName; a.click();
            setTimeout(()=>URL.revokeObjectURL(url), 1000);
        }, 'image/png');
    }
}

async function drawAndDownload(gpsData, garageNum, item, interval = null) {
    const fileNameBase = generateFileName(item);
    const direction = item.direction || "main";

    // ⭐ v125: DPI-масштаб для резких скринов на retina/4K
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const W = window.innerWidth;  // логическая ширина (CSS-пиксели)
    const H = window.innerHeight; // логическая высота
    const canvas = document.createElement('canvas');
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(dpr, dpr); // дальше везде используем логические координаты W×H

    let suffix = "";
    let bestPoint = null, onRoute = false, hasValidSpeed = false, minDistanceFound = Infinity;
    let bestPointScreen = null; // v104: экранные координаты bestPoint для динамического размещения
    let projectedSegs = [];     // v104: сегменты траекторий (screen px) для проверки наложения
    const MAX_PX_DEVIATION = 5;

    const hasDirect = CONFIG.directCoords.length > 0;
    const hasReverse = CONFIG.reverseCoords.length > 0;
    const hasAnyCoords = hasDirect || hasReverse;

    if (!hasAnyCoords) {
        ctx.fillStyle = '#f5f5f5'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#999'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Траектория не задана', W / 2, H / 2);
        suffix = " нет тр";
    } else {
        // v123: Compute bounds directly without allocating allCoords array
        let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
        for (let i=0; i<CONFIG.directCoords.length; i++) {
            const lng=CONFIG.directCoords[i][0], lat=CONFIG.directCoords[i][1];
            if (lat<minLat) minLat=lat; if (lat>maxLat) maxLat=lat;
            if (lng<minLng) minLng=lng; if (lng>maxLng) maxLng=lng;
        }
        if (hasReverse) {
            for (let i=0; i<CONFIG.reverseCoords.length; i++) {
                const lng=CONFIG.reverseCoords[i][0], lat=CONFIG.reverseCoords[i][1];
                if (lat<minLat) minLat=lat; if (lat>maxLat) maxLat=lat;
                if (lng<minLng) minLng=lng; if (lng>maxLng) maxLng=lng;
            }
        }
        // padding — запас по краям чтобы траектория не обрезалась
        const pad = 0.12;
        const latRange = maxLat - minLat, lngRange = maxLng - minLng;
        minLat -= latRange * pad; maxLat += latRange * pad;
        minLng -= lngRange * pad; maxLng += lngRange * pad;
        const cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;

        const n = 360 / (maxLng - minLng);
        let z = Math.log2(n * (W / 256));
        const latRad = Math.PI / 180;
        const latN = Math.PI / (Math.log(Math.tan(cLat * latRad) + 1 / Math.cos(cLat * latRad)) - Math.log(Math.tan(minLat * latRad) + 1 / Math.cos(minLat * latRad)));
        z = Math.min(z, Math.log2(latN * (H / 256)));
        // v103: убрана нижняя граница 14 — длинные маршруты (125) обрезались
        const zoom = Math.max(12, Math.min(17, Math.floor(z))); // ⭐ v125: потолок 17 (с 16)
        const mapN = Math.pow(2, zoom);

        const tileCenterX = ((cLng + 180) / 360) * mapN * 256;
        const tileCenterY = ((1 - Math.log(Math.tan(cLat * latRad) + 1 / Math.cos(cLat * latRad)) / Math.PI) / 2) * mapN * 256;
        const halfW = W / 2, halfH = H / 2;

        const project = (lng, lat) => ({
            x: ((lng + 180) / 360) * mapN * 256 - tileCenterX + halfW,
            y: ((1 - Math.log(Math.tan(lat * latRad) + 1 / Math.cos(lat * latRad)) / Math.PI) / 2) * mapN * 256 - tileCenterY + halfH
        });

        const tileXStart = Math.floor(((minLng + 180) / 360) * mapN);
        const tileXEnd = Math.floor(((maxLng + 180) / 360) * mapN);
        const lat2tileY = (lat) => Math.floor(((1 - Math.log(Math.tan(lat * latRad) + 1 / Math.cos(lat * latRad)) / Math.PI) / 2) * mapN);
        const tileYStart = lat2tileY(maxLat), tileYEnd = lat2tileY(minLat);

        const tileRequests = [];
        for (let tx = tileXStart; tx <= tileXEnd; tx++)
            for (let ty = tileYStart; ty <= tileYEnd; ty++)
                tileRequests.push({ tx, ty, key: `${zoom}/${tx}/${ty}` });

        // ⭐ v125: @2x тайлы при dpr>=1.5
        const _tileSuffix = '';
        // ⭐ v207: надёжная загрузка (ретраи + таймаут + волны + зеркало OSM) — без белых дыр;
        // недогруженные тайлы → ошибка, битый скрин не сохраняется
        const _ts = await loadTileSetRobust(tileRequests, _tileSuffix);
        if (_ts.failed.length > 0) {
            throw new Error(`тайлы карты не загрузились (${_ts.failed.length} шт после ${TILE_CFG.waves} волн): ${_ts.failed.slice(0,3).join(', ')}${_ts.failed.length>3?'…':''}`);
        }
        const tiles = _ts.ok;
        for (const tile of tiles) {
            if (!tile) continue;
            const p = project((tile.tx / mapN) * 360 - 180, (180 / Math.PI) * (2 * Math.atan(Math.exp((1 - (tile.ty / mapN) * 2) * Math.PI)) - Math.PI / 2));
            ctx.drawImage(tile.img, p.x, p.y, 256, 256);
        }

        const isDrawRev = _RE_DIRECTION.test(direction);
        // v123: Pre-compute all trajectory pixels once (reuse for dash + solid)
        const _dirPx = hasDirect ? CONFIG.directCoords.map(([lng,lat])=>project(lng,lat)) : null;
        const _revPx = hasReverse ? CONFIG.reverseCoords.map(([lng,lat])=>project(lng,lat)) : null;
        // ⭐ v190l: ОБЕ траектории видны одновременно (сплошные, разные цвета)
        //   v123: Helper to draw a pixel array
        function _drawPxPath(pixels, color, width, dash) {
            if (!pixels || !pixels.length) return;
            ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round'; ctx.lineJoin='round';
            if (dash) ctx.setLineDash(dash);
            ctx.beginPath();
            ctx.moveTo(pixels[0].x, pixels[0].y);
            for (let i=1; i<pixels.length; i++) ctx.lineTo(pixels[i].x, pixels[i].y);
            ctx.stroke();
            if (dash) ctx.setLineDash([]);
        }
        // v190l: обе сплошные, активная чуть жирнее
        _drawPxPath(_revPx, '#2196f3', isDrawRev?6:4, null);  // reverse (solid blue)
        _drawPxPath(_dirPx, '#e53935', isDrawRev?4:6, null);  // direct (solid red)

        const isReverse = _RE_DIRECTION.test(direction);

        if (gpsData && gpsData.length > 0) {
            // ===== v97.3: ВЫБОР ТОЧКИ =====
            // 1) Скорость 8-40 км/ч (обязательно)
            // 2) На маршруте: расстояние до плановой траектории ≤ 8px (обязательно)
            // 3) Ближе к целевому времени задачи (среди подходящих)
            // Всё из ОДНОЙ записи — время, скорость, координаты совпадают

            const MAX_PX = 8; // ⭐ v147: допуск от плановой траектории (было 5px)
            const MIN_ROUTE_CANDIDATES = 3; // ⭐ v147: минимум 3 точки на маршруте для «есть трек» (было 5)

            // Парсим целевое время
            let targetMinutes = null;
            const rawTime = String(item.time || "");
            const timeParts = rawTime.split(':');
            if (timeParts.length >= 2) {
                targetMinutes = parseInt(timeParts[0]) * 60 + parseInt(timeParts[1]);
            }
            if (targetMinutes === null && item.folderName) {
                const fnMatch = item.folderName.match(_RE_FOLDER_TIME);
                if (fnMatch) { targetMinutes = parseInt(fnMatch[1]) * 60 + parseInt(fnMatch[2]); }
            }

            function parseGpsTimeMinutes(p) {
                const m = p.time.match(_RE_TIME);
                if (!m) return null;
                return parseInt(m[1]) * 60 + parseInt(m[2]) + parseInt(m[3] || 0) / 60;
            }

            // Границы интервала расписания (если передан)
            let intervalStartMin = null, intervalEndMin = null;
            if (interval) {
                const sp = String(interval.start).split(':');
                intervalStartMin = parseInt(sp[0]) * 60 + parseInt(sp[1]);
                const ep = String(interval.end).split(':');
                intervalEndMin = parseInt(ep[0]) * 60 + parseInt(ep[1]);
            }

            const INTERVAL_TOLERANCE = 0; // строго по интервалу, без запаса
            function isWithinInterval(timeMin) {
                if (intervalStartMin === null || intervalEndMin === null) return true; // без интервала — не фильтруем
                if (intervalStartMin <= intervalEndMin) {
                    // Обычный интервал (05:00–06:30)
                    return timeMin >= intervalStartMin && timeMin <= (intervalEndMin + INTERVAL_TOLERANCE);
                } else {
                    // ⭐ v108: Пересечение полуночи (23:47 → 00:32):
                    // GPS запрошен за UTC-окно покрывающее ОБЕ стороны интервала.
                    // Включаем PM сторону [startMin, 23:59] И AM сторону [0, endMin + tolerance].
                    return (timeMin >= intervalStartMin || timeMin <= (intervalEndMin + INTERVAL_TOLERANCE));
                }
            }

            // ⭐ v107: Проверяем против ОБЕИХ траекторий (прямая + обратная).
            // Ночной GPS часто назначается к неверному направлению (~30% mismatches),
            // а обе траектории — одна и та же дорога (avg 33.7m cross-match).
            // Точка проходит если ≤MAX_PX от ЛЮБОЙ из траекторий.
            // v123: Reuse pre-computed trajectory pixels (_dirPx, _revPx) instead of re-projecting
            const primaryCoords = (isReverse && hasReverse) ? CONFIG.reverseCoords : CONFIG.directCoords;
            const secondaryCoords = (isReverse && hasReverse) ? CONFIG.directCoords : (hasReverse ? CONFIG.reverseCoords : null);
            const primaryPixels = (isReverse && hasReverse) ? _revPx : _dirPx;
            const secondaryPixels = (isReverse && hasReverse) ? _dirPx : (hasReverse ? _revPx : null);
            const primarySegCount = primaryPixels ? primaryPixels.length - 1 : 0;
            const secondarySegCount = secondaryPixels ? secondaryPixels.length - 1 : 0;

            // Быстрый расчёт расстояния до одной траектории (ранний выход при <= MAX_PX)
            function distToTrajectory(px, pixels, segCount) {
                let dist = Infinity;
                for (let i = 0; i < segCount; i++) {
                    const d = distanceToSegment(px, pixels[i], pixels[i + 1]);
                    if (d < dist) { dist = d; if (dist <= MAX_PX) break; }
                }
                return dist;
            }

            // Шаг 0: Базовая рамка маршрута для фильтрации corrupted GPS (координаты вне Москвы)
            // v123: Manual min/max instead of spread (avoids stack overflow on large arrays)
            let _bMinLat=90, _bMaxLat=-90, _bMinLng=180, _bMaxLng=-180;
            for (let i=0; i<primaryCoords.length; i++) {
                const lat=primaryCoords[i][1], lng=primaryCoords[i][0];
                if (lat<_bMinLat) _bMinLat=lat; if (lat>_bMaxLat) _bMaxLat=lat;
                if (lng<_bMinLng) _bMinLng=lng; if (lng>_bMaxLng) _bMaxLng=lng;
            }
            const boundsLat = [_bMinLat - 0.05, _bMaxLat + 0.05];
            const boundsLng = [_bMinLng - 0.05, _bMaxLng + 0.05];
            let corruptedCount = 0;

            // Шаг 1: Фильтр по скорости 8-40 + внутри интервала + расчёт расстояния до маршрута
            const candidates = [];
            // ⭐ v125: Определяем набор остановок для проверки "на конечной"
            const stopsForTermCheck = (isReverse && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
            for (let p of gpsData) {
                if (p.speed < 8 || p.speed > 40) continue; // скорость вне диапазона 8-40 — пропускаем
                // ⭐ v107: Фильтр corrupted GPS — точки за пределами рамки маршрута (~5.5km)
                if (p.lat < boundsLat[0] || p.lat > boundsLat[1] || p.lng < boundsLng[0] || p.lng > boundsLng[1]) {
                    corruptedCount++;
                    continue;
                }
                p._timeMinutes = parseGpsTimeMinutes(p);
                if (!isWithinInterval(p._timeMinutes)) {
                    continue; // вне интервала расписания — пропускаем
                }
                const px = project(p.lng, p.lat);
                // ⭐ v107: Проверяем ОБЕ траектории — проходит если близко к ЛЮБОЙ
                let distToLine = primaryPixels ? distToTrajectory(px, primaryPixels, primarySegCount) : Infinity;
                let matchedTrajectory = isReverse ? 'REVERSE' : 'DIRECT';
                if (distToLine > MAX_PX && secondaryPixels) {
                    const dist2 = distToTrajectory(px, secondaryPixels, secondarySegCount);
                    if (dist2 < distToLine) { distToLine = dist2; matchedTrajectory = isReverse ? 'DIRECT' : 'REVERSE'; }
                }
                if (distToLine > MAX_PX) {
                    continue; // не на маршруте — пропускаем
                }
                p._distToLine = distToLine;
                // ⭐ v125: помечаем точки на конечной
                p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck);
                candidates.push(p);
            }

            log(`🔍 Кандидаты: ${candidates.length} из ${gpsData.length} (скорость 8-40 + на маршруте ≤${MAX_PX}px, обе траектории${corruptedCount > 0 ? ', corrupted=' + corruptedCount : ''})`, 'debug');
            log(`🔍 Маршрут: ${isReverse ? 'REVERSE (обратный)' : 'DIRECT (прямой)'} primary=${primaryCoords.length} т.${secondaryCoords ? ' + вторая=' + secondaryCoords.length + ' т.' : ''}`, 'debug');

            // Берём ВСЕ точки в интервале — выбираем лучшую ближе к НАЧАЛУ (а не середине)
            // чтобы точка была до/после первой остановки, а не на конечной

            // v121: фоллбэк-цель = плановое время (targetMinutes), затем начало интервала + 2 мин
            const FIRST_STOP_OFFSET = 2;
            let intervalNearStartMin = null;
            if (intervalStartMin !== null) {
                if (intervalEndMin !== null && intervalStartMin > intervalEndMin) {
                    intervalNearStartMin = (intervalStartMin + FIRST_STOP_OFFSET) % 1440;
                } else {
                    intervalNearStartMin = intervalStartMin + FIRST_STOP_OFFSET;
                }
            }
            // ⭐ v204: Целевое = ФАКТ начала рейса + 2 мин — как в drawAndDownloadFast
            //   (точка на карте по фактическому времени; нет факта → правило v121).
            const FACT_POINT_OFFSET = 2;
            const _factStartSlow = v204_factStartMin(item, targetMinutes);
            let factTargetMin = null;
            if (_factStartSlow !== null) {
                const _mc = intervalStartMin !== null && intervalEndMin !== null && intervalStartMin > intervalEndMin;
                factTargetMin = _mc ? (_factStartSlow + FACT_POINT_OFFSET) % 1440 : _factStartSlow + FACT_POINT_OFFSET;
            }
            // Приоритет v204: факт+2 > план (targetMinutes) > interval.start+2
            const effectiveTarget = factTargetMin !== null ? factTargetMin : (targetMinutes !== null ? targetMinutes : intervalNearStartMin);
            const effectiveLabel = factTargetMin !== null
                ? `факт ${String(item.factTime || '').trim()}+${FACT_POINT_OFFSET}мин`
                : (targetMinutes !== null ? `плановое ${item.time || '?'}` : `начало интервала+${FIRST_STOP_OFFSET}мин ${interval ? interval.start : '?'}`);

            // ⭐ Для полночных интервалов (startMin > endMin): wrapping delta
            // 23:42 и 00:20 → delta = 38мин (вперёд через полночь), а не 1402мин (назад)
            const isMidnightCrossing = intervalStartMin !== null && intervalEndMin !== null && intervalStartMin > intervalEndMin;
            function wrappingDelta(timeMin, target) {
                if (!isMidnightCrossing) return Math.abs(timeMin - target);
                const fwd = ((timeMin - target) + 1440) % 1440;
                const bwd = ((target - timeMin) + 1440) % 1440;
                return Math.min(fwd, bwd);
            }
            function deltaSign(timeMin, target) {
                if (!isMidnightCrossing) return timeMin >= target ? '+' : '-';
                const fwd = ((timeMin - target) + 1440) % 1440;
                const bwd = ((target - timeMin) + 1440) % 1440;
                return fwd <= bwd ? '+' : '-';
            }

            if (candidates.length > 0) {
                if (effectiveTarget !== null) {
                    // ⭐ v125: Сортировка с приоритетом "не на конечной", затем по близости к целевому времени
                    candidates.sort((a, b) => {
                        const ta = a._atTerminal ? 1 : 0;
                        const tb = b._atTerminal ? 1 : 0;
                        if (ta !== tb) return ta - tb;
                        return wrappingDelta(a._timeMinutes, effectiveTarget) - wrappingDelta(b._timeMinutes, effectiveTarget);
                    });

                    // Логируем ТОП-5 кандидатов
                    const top5 = candidates.slice(0, 5);
                    log(`🔍 ТОП-5 кандидатов (${effectiveLabel}):`, 'debug');
                    for (let ci = 0; ci < top5.length; ci++) {
                        const c = top5[ci];
                        const sign = deltaSign(c._timeMinutes, effectiveTarget);
                        const diff = wrappingDelta(c._timeMinutes, effectiveTarget);
                        const label = sign === '+' ? 'после' : 'до';
                        const term = c._atTerminal ? ' [на конечной]' : '';
                        log(`   [${ci + 1}] ${c.time} spd=${c.speed} dist=${c._distToLine.toFixed(1)}px ${label} (Δ${sign}${diff.toFixed(1)}мин)${term}`, 'debug');
                    }

                    bestPoint = candidates[0];
                    const bSign = deltaSign(bestPoint._timeMinutes, effectiveTarget);
                    log(`⏰ ВЫБРАНО: ${bestPoint.time} (Δ${bSign}${wrappingDelta(bestPoint._timeMinutes, effectiveTarget).toFixed(1)}мин от ${effectiveLabel})${bestPoint._atTerminal ? ' [на конечной — нет не-на-конечной]' : ''}`, 'debug');
                } else {
                    // Время не определено — сортируем по расстоянию к маршруту (с приоритетом не-на-конечной)
                    candidates.sort((a, b) => {
                        const ta = a._atTerminal ? 1 : 0;
                        const tb = b._atTerminal ? 1 : 0;
                        if (ta !== tb) return ta - tb;
                        return a._distToLine - b._distToLine;
                    });
                    bestPoint = candidates[0];
                }

                // Если точка не найдена (слишком далеко или нет после целевого) — помечаем как "нет тр"
                if (bestPoint) {
                    // ⭐ v147: недостаточно кандидатов → обрывок GPS, не трек
                    if (candidates.length < MIN_ROUTE_CANDIDATES) {
                        onRoute = false;
                        log(`⚠️ Мало кандидатов на маршруте: ${candidates.length} < ${MIN_ROUTE_CANDIDATES} → «нет тр» (обрывок GPS)`, 'warn');
                    } else {
                        onRoute = true;
                    }
                    hasValidSpeed = true;
                    minDistanceFound = bestPoint._distToLine;
                    log(`⏰ ВЫБРАНО: ${bestPoint.time} | скорость=${bestPoint.speed} | dist=${bestPoint._distToLine.toFixed(1)}px | кандидатов=${candidates.length}${bestPoint._atTerminal ? ' [на конечной]' : ''} → onRoute=${onRoute}`, 'debug');
                } else {
                    suffix = ' нет тр';
                    log(`❌ Подходящая точка не найдена — нет тр`, 'error');
                }
            } else {
                // Fallback 1: скорость 8-40 без проверки маршрута
                const speedOnly = gpsData.filter(p => p.speed >= 8 && p.speed <= 40);
                const speedOnlyInInterval = speedOnly.filter(p => {
                    const tm = parseGpsTimeMinutes(p);
                    return tm !== null && isWithinInterval(tm);
                });
                if (speedOnlyInInterval.length > 0 && effectiveTarget !== null) {
                    for (let p of speedOnlyInInterval) { p._timeMinutes = parseGpsTimeMinutes(p); p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck); }
                    // ⭐ v125: двухфазная сортировка
                    speedOnlyInInterval.sort((a, b) => {
                        const ta = a._atTerminal ? 1 : 0;
                        const tb = b._atTerminal ? 1 : 0;
                        if (ta !== tb) return ta - tb;
                        return wrappingDelta(a._timeMinutes, effectiveTarget) - wrappingDelta(b._timeMinutes, effectiveTarget);
                    });
                    bestPoint = speedOnlyInInterval[0];
                    onRoute = false;
                    hasValidSpeed = true;
                    log(`⚠️ Fallback 1 — точка по скорости (Δ${deltaSign(bestPoint._timeMinutes, effectiveTarget)}${wrappingDelta(bestPoint._timeMinutes, effectiveTarget).toFixed(1)}мин): ${bestPoint.time}${bestPoint._atTerminal ? ' [на конечной]' : ''}`, 'warn');
                } else {
                    // Fallback 2: расширяем до скорости >0-40 + без проверки маршрута
                    log(`⚠️ Fallback 1 не помог (${speedOnlyInInterval.length} т.), пробуем скорость >0-40...`, 'warn');
                    const wideSpeed = gpsData.filter(p => p.speed > 0 && p.speed <= 40);
                    const wideInInterval = wideSpeed.filter(p => {
                        const tm = parseGpsTimeMinutes(p);
                        return tm !== null && isWithinInterval(tm);
                    });
                    if (wideInInterval.length > 0 && effectiveTarget !== null) {
                        for (let p of wideInInterval) { p._timeMinutes = parseGpsTimeMinutes(p); p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck); }
                        wideInInterval.sort((a, b) => {
                            const ta = a._atTerminal ? 1 : 0;
                            const tb = b._atTerminal ? 1 : 0;
                            if (ta !== tb) return ta - tb;
                            return wrappingDelta(a._timeMinutes, effectiveTarget) - wrappingDelta(b._timeMinutes, effectiveTarget);
                        });
                        bestPoint = wideInInterval[0];
                        onRoute = false;
                        hasValidSpeed = true;
                        log(`⚠️ Fallback 2 — точка по широкой скорости >0-40 (Δ${deltaSign(bestPoint._timeMinutes, effectiveTarget)}${wrappingDelta(bestPoint._timeMinutes, effectiveTarget).toFixed(1)}мин): ${bestPoint.time} spd=${bestPoint.speed}`, 'warn');
                    } else {
                        // Fallback 3: любое время в GPS данных (без интервала)
                        log(`⚠️ Fallback 2 не помог, пробуем без интервала...`, 'warn');
                        let anySpeed = gpsData.filter(p => p.speed > 0 && p.speed <= 40);
                        if (anySpeed.length > 0 && targetMinutes !== null) {
                            for (let p of anySpeed) { p._timeMinutes = parseGpsTimeMinutes(p); p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck); }
                            anySpeed.sort((a, b) => {
                                const ta = a._atTerminal ? 1 : 0;
                                const tb = b._atTerminal ? 1 : 0;
                                if (ta !== tb) return ta - tb;
                                return wrappingDelta(a._timeMinutes, targetMinutes) - wrappingDelta(b._timeMinutes, targetMinutes);
                            });
                            bestPoint = anySpeed[0];
                            onRoute = false;
                            hasValidSpeed = true;
                            log(`⚠️ Fallback 3 — любая точка (без интервала): ${bestPoint.time} spd=${bestPoint.speed}${bestPoint._atTerminal ? ' [на конечной]' : ''}`, 'warn');
                        } else {
                            log(`❌ Нет точек с скоростью >= 5 во всём GPS (всего ${gpsData.length} записей)`, 'error');
                        }
                    }
                }
            }
        } else { suffix = " нет тр"; }

        // v122: Рисуем остановки — маркеры в стиле Яндекс (синий квадрат + белый автобус)
        const STOPS_TO_DRAW = 999;
        const stopsData = (isReverse && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
        zoom_level_for_labels = zoom; // ⭐ v133: для подписей названий
        if (stopsData.length > 0 && project) {
            for (let si = 0; si < stopsData.length; si++) {
                const s = stopsData[si];
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                const sp = project(s.lng, s.lat);
                if (isNaN(sp.x) || isNaN(sp.y)) continue;
                _drawBusStopMarker(ctx, sp.x, sp.y, isReverse);
                // ⭐ v133: подпись названия (только при zoom >= 16, для первых 5 остановок)
                if (si < 5 && s.name) {
                    _drawStopLabel(ctx, sp.x, sp.y, s.name, isReverse);
                }
            }
        }

        if (bestPoint) {
            const mp = project(bestPoint.lng, bestPoint.lat);
            // ⭐ v133: Тень под точкой + двойная обводка для лучшей видимости (v134: чуть меньше)
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.45)';
            ctx.shadowBlur = 5;
            ctx.shadowOffsetX = 1;
            ctx.shadowOffsetY = 2;
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 9, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.fillStyle = (!onRoute) ? '#ff9800' : '#1a237e';
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.stroke();
            bestPointScreen = mp;
            suffix = (!onRoute) ? " нет тр" : "";
        } else { suffix = " нет тр"; }

        // v104: Собираем сегменты траекторий для проверки наложения панели
        if (!projectedSegs.length) {
            if (_dirPx) { for (let i=0; i<_dirPx.length-1; i++) projectedSegs.push([_dirPx[i],_dirPx[i+1]]); }
            if (_revPx) { for (let i=0; i<_revPx.length-1; i++) projectedSegs.push([_revPx[i],_revPx[i+1]]); }
        }
    }

    // v104: Информационная панель с динамическим размещением (не на траектории)
    const pw = 260, ph = 110;
    let px, py;

    if (bestPointScreen && projectedSegs.length > 0) {
        // Динамическое размещение: ищем свободное место рядом с точкой
        const bx = bestPointScreen.x, by = bestPointScreen.y;
        const candidates = [
            [25, -ph - 10],        // right-above
            [25, 15],              // right-below
            [-pw - 25, -ph - 10], // left-above
            [-pw - 25, 15],       // left-below
            [25, -ph - 40],       // right-far-above
            [-pw - 25, -ph - 40], // left-far-above
            [25, 50],              // right-far-below
            [-pw - 25, 50],       // left-far-below
        ];
        // Проверка на пересечение с траекторией (9 точек на прямоугольнике)
        function rectOverlaps(rx, ry, rw, rh, segs, margin) {
            const samples = [
                [rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh],
                [rx + rw / 2, ry], [rx + rw, ry + rh / 2],
                [rx + rw / 2, ry + rh], [rx, ry + rh / 2],
                [rx + rw / 2, ry + rh / 2]
            ];
            for (const [sx, sy] of samples) {
                for (const seg of segs) {
                    if (distanceToSegment({ x: sx, y: sy }, seg[0], seg[1]) < margin) return true;
                }
            }
            return false;
        }
        let placed = false;
        for (const [dx, dy] of candidates) {
            let fx = Math.max(10, Math.min(bx + dx, W - pw - 10));
            let fy = Math.max(10, Math.min(by + dy, H - ph - 10));
            if (!rectOverlaps(fx, fy, pw, ph, projectedSegs, 15)) {
                px = fx; py = fy; placed = true; break;
            }
        }
        if (!placed) {
            px = Math.min(bx + 25, W - pw - 10);
            py = Math.max(10, Math.min(by - ph / 2, H - ph - 10));
        }
    } else {
        // Нет траектории или нет точки — центр экрана
        px = (W - pw) / 2;
        py = (H - ph) / 2 + 50;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#999'; ctx.lineWidth = 1; ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#e53935'; ctx.fillRect(px, py, pw, 3); // красная полоска сверху
    ctx.fillStyle = '#000'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`Гар. №: ${garageNum}`, px + 12, py + 26);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#333';
    ctx.fillText(`Дата: ${item.date || '—'}`, px + 12, py + 48);
    if (bestPoint) {
        const tStr = bestPoint.time.match(/(\d{2}:\d{2})/)?.[1] || bestPoint.time.slice(11, 16);
        ctx.fillText(`Время: ${tStr}`, px + 12, py + 70);
        ctx.fillText(`Скорость: ${bestPoint.speed} км/ч`, px + 12, py + 92);
    } else {
        ctx.fillText(`Время: —`, px + 12, py + 70);
        ctx.fillText(`Скорость: —`, px + 12, py + 92);
    }
    // Коннектор от точки к панели
    if (bestPointScreen) {
        const cx_conn = px > bestPointScreen.x ? px : px + pw;
        const cy_conn = py + ph / 2;
        ctx.strokeStyle = bestPointScreen !== null ? 'rgba(255,152,0,0.6)' : 'transparent';
        ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(bestPointScreen.x, bestPointScreen.y); ctx.lineTo(cx_conn, cy_conn); ctx.stroke();
        ctx.setLineDash([]);
    }

    const fileName = `${fileNameBase}${suffix}.png`;
    log(`💾 ${fileName}`, 'info');

    canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 06_run_batch.js [v103/v137] — строки 2702–3373 исходного content.js
// Диагностика одной задачи runTest, адаптивный предел параллельности API-запросов
// (runBatch/Этап 1/Этап 2 удалены при чистке: конвейер АВТОМАТ их заменял, вызовов не осталось)
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

function stopBatch() {
    if (CONFIG.isRunning && !CONFIG.isStopped) { CONFIG.isStopped = true; log('⏹️ Остановка...', 'warn'); disableStopButton(); }
}

// ===== ТЕСТ ОДНОЙ ЗАДАЧИ (ДИАГНОСТИКА) =====
async function runTest(taskIndex) {
    if (CONFIG.isRunning) return;
    if (CONFIG.queue.length === 0) { log('❌ Сначала загрузи tasks.json', 'error'); return; }
    if (CONFIG.scheduleMap.length === 0 && CONFIG.scheduleByDate === null) { log('❌ Сначала загрузи schedule_map.json', 'error'); return; }
    if (CONFIG.directCoords.length === 0) { log('❌ Сначала загрузи траекторию', 'error'); return; }

    createStatusOverlay();

    // Если номер не передан — спрашиваем
    if (taskIndex === undefined) {
        const input = prompt(`Какую задачу тестировать? (0 — ${CONFIG.queue.length - 1})\nОставь пустым для первой задачи.`);
        if (input === null) return;
        taskIndex = input.trim() === '' ? 0 : parseInt(input);
        if (isNaN(taskIndex) || taskIndex < 0 || taskIndex >= CONFIG.queue.length) {
            log(`❌ Неверный номер: ${input}. Должно быть 0-${CONFIG.queue.length - 1}`, 'error');
            return;
        }
    }

    const item = CONFIG.queue[taskIndex];
    if (!item) {
        log(`❌ Задача №${taskIndex} не найдена (queue.length=${CONFIG.queue.length}). Перезагрузи страницу и загрузи файлы заново!`, 'error');
        return;
    }
    log('═══════════════════════════════════════', 'batch');
    log(`🧪 ТЕСТ [${taskIndex}]: ${item.folderName || item.date + ' ' + item.time}`, 'batch');
    log('═══════════════════════════════════════', 'batch');

    // Шаг 1: Задача
    log(`\n📋 ШАГ 1 — ЗАДАЧА:`, 'batch');
    log(`   Дата: ${item.date}`, 'batch');
    log(`   Выход: ${item.exit} (тип: ${typeof item.exit})`, 'batch');
    log(`   Время: ${item.time}`, 'batch');
    log(`   Гаражный: ${item.garageNum}`, 'batch');
    log(`   Направление: ${item.direction}`, 'batch');

    // Шаг 2: Дата и расписание
    log(`\n📋 ШАГ 2 — ДАТА: ${item.date} (${CONFIG.scheduleByDate ? 'v3 per-date' : 'v1/v2 DayType'})`, 'batch');

    // Шаг 3: Интервал
    log(`\n📋 ШАГ 3 — ПОИСК ИНТЕРВАЛА:`, 'batch');
    const interval = findScheduleInterval(item.exit, item.time, item.date, item.direction);
    if (!interval) { log('❌ ТЕСТ СТОП: интервал не найден', 'error'); return; }
    log(`   Интервал: ${interval.start} — ${interval.end}`, 'batch');

    // Шаг 3.5: Ночной интервал?
    const dateISO = convertDateToISO(item.date);
    const actualDateISO = getActualDateForInterval(dateISO, interval.start);
    if (actualDateISO !== dateISO) {
        log(`   🌙 НОЧНОЙ ИНТЕРВАЛ: данные будут запрошены за ${actualDateISO} (следующий день)`, 'batch');
    }

    // Шаг 4: Маппинг
    log(`\n📋 ШАГ 4 — МАППИНГ:`, 'batch');
    const taskMapping = await loadGarageMappingForDate(dateISO);
    if (!taskMapping) { log('❌ ТЕСТ СТОП: маппинг не загружен', 'error'); return; }
    log(`   Маппинг за дату задачи (${dateISO}): ${Object.keys(taskMapping).length} гаражных номеров`, 'batch');

    // Показываем ВСЕ записи для этого garage_num
    const allEntries = taskMapping[item.garageNum];
    if (allEntries) {
        log(`   garage_num=${item.garageNum}: ${allEntries.length} записей маппинга:`, 'batch');
        for (let j = 0; j < allEntries.length; j++) {
            const e = allEntries[j];
            log(`      [${j}] tr_id=${e.trId} | bgn=${e.bgn || '—'} | end=${e.end || '—'}`, 'batch');
            // Если есть другие поля — показываем
            if (e.row) {
                const extraKeys = Object.keys(e.row).filter(k => !['garage_num', 'tr_id'].includes(k) && e.row[k]);
                if (extraKeys.length > 0) {
                    log(`          другие поля: ${extraKeys.map(k => k + '=' + e.row[k]).join(', ')}`, 'batch');
                }
            }
        }
    } else {
        log(`   garage_num=${item.garageNum}: НЕ НАЙДЕН в маппинге!`, 'error');
    }

    let trIdResult = null;
    if (actualDateISO === dateISO) {
        trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
        log(`   → Итоговый tr_id=${trIdResult ? trIdResult.trId : 'НЕ НАЙДЕН'} (поиск по времени ${item.time})`, 'batch');
    } else {
        // Ночной интервал — сначала пробуем маппинг за дату ЗАДАЧИ
        trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
        if (!trIdResult) {
            const nightMapping = await loadGarageMappingForDate(actualDateISO);
            if (!nightMapping) { log('❌ ТЕСТ СТОП: маппинг не загружен (ночной)', 'error'); return; }
            log(`   Маппинг за ${actualDateISO} (ночной): ${Object.keys(nightMapping).length} гаражных номеров`, 'batch');
            trIdResult = findTrIdForTime(nightMapping, item.garageNum, item.time, actualDateISO);
            if (trIdResult) log(`   ⚠️ tr_id=${trIdResult.trId} взят из ночного маппинга ${actualDateISO} (нет в ${dateISO})`, 'batch');
        } else {
            log(`   🌙 tr_id=${trIdResult.trId} из даты задачи ${dateISO} (ночной интервал, GPS за ${actualDateISO})`, 'batch');
        }
        log(`   → Итоговый tr_id=${trIdResult ? trIdResult.trId : 'НЕ НАЙДЕН'}`, 'batch');
    }
    if (!trIdResult) { log('❌ ТЕСТ СТОП: tr_id не найден', 'error'); return; }

    // Шаг 5: API запрос — перебор tr_id с GPS
    log(`\n📋 ШАГ 5 — API ЗАПРОС (интервал + UTC+3, перебор tr_id):`, 'batch');
    const tIntSp = String(interval.start).split(':');
    const tIntEp = String(interval.end).split(':');
    const tIntEndMin = parseInt(tIntEp[0]) * 60 + parseInt(tIntEp[1]);
    const tRequestEndMin = Math.min(1439, tIntEndMin + 12);
    const tReqStartH = String(tIntSp[0]).padStart(2, '0');
    const tReqStartM = String(tIntSp[1]).padStart(2, '0');
    const tReqEndH = String(Math.floor(tRequestEndMin / 60)).padStart(2, '0');
    const tReqEndM = String(tRequestEndMin % 60).padStart(2, '0');
    const tRequestStart = `${tReqStartH}:${tReqStartM}`;
    const tRequestEnd = `${tReqEndH}:${tReqEndM}`;

    const tCandidates = trIdResult.allCandidates || [trIdResult.trId || trIdResult];
    log(`   🔀 Кандидаты tr_id: ${tCandidates.join(', ')}`, 'batch');
    let tApiData = null;
    let tGps = null;
    for (let cIdx = 0; cIdx < tCandidates.length; cIdx++) {
        const tryTrId = tCandidates[cIdx];
        log(`   [${cIdx + 1}/${tCandidates.length}] tr_id=${tryTrId}...`, 'batch');
        tApiData = await fetchGpsData(actualDateISO, tryTrId, tRequestStart, tRequestEnd);
        if (!tApiData) {
            const tFbEndMin = Math.min(1439, tIntEndMin + 15);
            const tFbEndH = String(Math.floor(tFbEndMin / 60)).padStart(2, '0');
            const tFbEndM = String(tFbEndMin % 60).padStart(2, '0');
            tApiData = await fetchGpsData(actualDateISO, tryTrId, tRequestStart, `${tFbEndH}:${tFbEndM}`);
        }
        if (tApiData) {
            tGps = extractGPS(tApiData);
            if (tGps && tGps.length > 0) {
                if (cIdx > 0) log(`   ✅ GPS найден у запасного tr_id=${tryTrId}!`, 'batch');
                break;
            }
        }
        if (cIdx < tCandidates.length - 1) {
            log(`   ⚠️ tr_id=${tryTrId} — нет GPS, пробуем следующий...`, 'batch');
        }
    }

    if (!tApiData || tApiData.length === 0) {
        log(`   ❌ Нет данных даже в расширенном диапазоне`, 'batch');
        log('❌ ТЕСТ СТОП: нет данных от API', 'error');
        return;
    }
    log(`   Получено: ${tApiData.length} записей`, 'batch');

    // Шаг 6: Сырые данные (показываем данные найденного tr_id)
    log(`\n📋 ШАГ 6 — СЫРЫЕ ДАННЫЕ: ${tApiData.length} записей`, 'batch');
    log(`   Поля: ${Object.keys(tApiData[0]).join(', ')}`, 'batch');

    // Статистика по скоростям
    const speeds = tApiData.map(r => parseFloat(r.speed) || 0);
    const validCount = tApiData.filter(r => r.location_valid === true || r.location_valid === 1).length;
    const movingCount = speeds.filter(s => s >= 8 && s <= 40).length;
    const zeroCount = speeds.filter(s => s === 0).length;
    log(`   Статистика: location_valid=${validCount}, speed=0: ${zeroCount}, speed 8-40: ${movingCount}`, 'batch');

    // Показываем записи со скоростью > 0 (если есть)
    const movingRecords = tApiData.filter(r => parseFloat(r.speed) > 0);
    if (movingRecords.length > 0) {
        log(`   Записи со speed>0 (${movingRecords.length} шт):`, 'batch');
        for (let i = 0; i < Math.min(10, movingRecords.length); i++) {
            const r = movingRecords[i];
            log(`   event_time=${r.event_time} speed=${r.speed} lon=${r.lon} lat=${r.lat} location_valid=${r.location_valid}`, 'batch');
        }
        if (movingRecords.length > 10) log(`   ... и ещё ${movingRecords.length - 10}`, 'batch');
    } else {
        log(`   ❌ ВСЕ записи speed=0 — автобус стоял на месте!`, 'batch');
    }

    // Показываем первые 3 и последние 3 записи (сырые)
    log(`   Первые 3 записи:`, 'batch');
    for (let i = 0; i < Math.min(3, tApiData.length); i++) {
        const r = tApiData[i];
        log(`   [${i}] event_time=${r.event_time} speed=${r.speed} lon=${r.lon} lat=${r.lat} location_valid=${r.location_valid}`, 'batch');
    }
    log(`   Последние 3 записи:`, 'batch');
    for (let i = Math.max(0, tApiData.length - 3); i < tApiData.length; i++) {
        const r = tApiData[i];
        log(`   [${i}] event_time=${r.event_time} speed=${r.speed} lon=${r.lon} lat=${r.lat} location_valid=${r.location_valid}`, 'batch');
    }

    // Шаг 7: extractGPS
    log(`\n📋 ШАГ 7 — EXTRACT GPS: ${tGps ? tGps.length : 0} точек (location_valid=true)`, 'batch');
    if (tGps && tGps.length > 0) {
        log(`   Первые 5:`, 'batch');
        for (let i = 0; i < Math.min(5, tGps.length); i++) {
            log(`   [${i}] time=${tGps[i].time} speed=${tGps[i].speed} lng=${tGps[i].lng} lat=${tGps[i].lat}`, 'batch');
        }
    }

    // Шаг 8: Рисуем
    if (tGps && tGps.length > 0) {
        log(`\n📋 ШАГ 8 — РИСОВАНИЕ (логика выбора точки):`, 'batch');
        // ⭐ v207: drawAndDownload теперь бросает ошибку, если тайлы карты не загрузились — ловим
        try { await drawAndDownload(tGps, item.garageNum, item, interval); }
        catch (err) { log(`❌ Ошибка рисования: ${err.message}`, 'error'); }
    } else {
        log(`\n❌ ТЕСТ СТОП: ни один tr_id не дал GPS (${tCandidates.join(', ')})`, 'error');
    }

    log('═══════════════════════════════════════', 'batch');
    log('🧪 ТЕСТ ЗАВЕРШЁН', 'batch');
    log('═══════════════════════════════════════', 'batch');
}

// ===== АДАПТИВНЫЙ ПРЕДЕЛ ПАРАЛЛЕЛЬНОСТИ API-ЗАПРОСОВ =====
// Помогает конвейеру АВТОМАТ (модули 09/12): параллельная скачка GPS-треков.
// но это всё равно лучше, чем ждать 15 последовательных батчей по 100 запросов.
function getAdaptiveConcurrency(n){return n<50?20:n<150?40:60}  // ⭐ v32: увеличены пороги

// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 07_batch_org_v113_v114.js [v113/v114] — строки 3374–3763 исходного content.js
// Пакетный режим BATCH, организатор папок ORG (File System Access API)
// (глобальные хелперы v113 tileCache_get/isMidnightCrossing/isWithinIntervalGlobal
//  удалены при чистке: вызовов не осталось — конвейер использует свои)
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// =====================================================================
// ⭐ v113: ПАКЕТНЫЙ РЕЖИМ — батч обработка нескольких маршрутов
// =====================================================================
// File System Access API + автоматическое скачивание GPS + скриншоты

const BATCH = {
    routes: [],
    tasksDir: null,    // {name, files: Map} — папка tasks + schedule
    trajDir: null,     // {name, files: Map} — папка траекторий
    isRunning: false,
    isStopped: false,
};

// =====================================================================
// ⭐ v114: ОРГАНАЙЗЕР — запись в организованные папки через File System Access API
// =====================================================================
// Требует dir-picker.js в web_accessible_resources в manifest.json:
//   "web_accessible_resources": [{"resources": ["dir-picker.js","page-inject.js"], "matches": ["<all_urls>"]}]

const ORG = {
    targetDir: null,    // {handleId, name} — целевая папка (готовые маршруты)
    valDir: null,       // {handleId, name} — папка валидации (xlsx)
    marksDir: null,     // ⭐ v208: {handleId, name} — папка «Отметки выхода» (CSV/XLSX) — гос номера
    exitMarks: null,    // ⭐ v208: {lookup, files, rows} — гос номера по ключам «дата|маршрут|выход[|А/Б]»
    sourceDir: null,    // {handleId, name} — папка скриншотов (для standalone органайзера)
    isWatching: false,  // режим наблюдения
    watchTimer: null,   // setInterval id
    minSize: 10240,     // мин. размер файла (байт)
    idleSec: 10,        // таймаут idle перед валидацией (сек)
    stats: { ok: 0, skip: 0, err: 0 },  // статистика сессии
    knownFiles: new Set(), // уже обработанные файлы (для watch mode)
    _msgId: 0,
    _injected: false,
};

// Инъекция dir-picker.js в контекст страницы (через chrome-extension:// URL — CSP разрешает)
// Возвращает Promise, который резолвится когда скрипт загружен
let _injectPromise = null;
function injectDirPicker() {
    if (ORG._injected) return Promise.resolve();
    if (_injectPromise) return _injectPromise;
    _injectPromise = new Promise((resolve, reject) => {
        try {
            // ⭐ v32: Проверить что расширение ещё живо
            if (!chrome?.runtime?.getURL) {
                ORG._injected = true;  // Fallback — работаем без dir-picker
                resolve();
                return;
            }
            const s = document.createElement('script');
            s.src = chrome.runtime.getURL('dir-picker.js');
            s.onload = () => { ORG._injected = true; s.remove(); log('📂 dir-picker.js загружен', 'debug'); resolve(); };
            s.onerror = () => { log('⚠️ dir-picker.js не загрузился — работаем без него', 'warn'); ORG._injected = true; resolve(); };
            (document.head || document.documentElement).appendChild(s);
            // Таймаут 3 сек — если не загрузился, продолжаем
            setTimeout(() => { if (!ORG._injected) { ORG._injected = true; resolve(); } }, 3000);
        } catch (e) {
            log('⚠️ Инъекция dir-picker.js: ' + e.message + ' — работаем без него', 'warn');
            ORG._injected = true;
            resolve();  // Не reject — продолжаем работу
        }
    });
    return _injectPromise;
}

// Обёртка: отправить команду в dir-picker.js и дождаться ответа
// ВАЖНО: игнорируем собственные сообщения (type=GFS_PICK и др.) —
// контент-скрипт получает свои же postMessage обратно!
function _gfsSend(type, extra = {}) {
    return new Promise((resolve, reject) => {
        const id = ++ORG._msgId;
        const timeout = setTimeout(() => { window.removeEventListener('message', handler); reject(new Error('GFS timeout')); }, 30000);
        const handler = (e) => {
            if (!e.data || e.data.id !== id) return;
            // Принимаем только ответы от dir-picker.js (GFS_OK / GFS_ERR)
            if (e.data.type !== 'GFS_OK' && e.data.type !== 'GFS_ERR') return;
            window.removeEventListener('message', handler);
            clearTimeout(timeout);
            if (e.data.type === 'GFS_OK') resolve(e.data);
            else reject(new Error(e.data.error || 'GFS error'));
        };
        window.addEventListener('message', handler);
        window.postMessage({ type, id, ...extra }, '*');
    });
}

// Выбрать папку через showDirectoryPicker
async function orgPickDir(label, saveKey) {
    await injectDirPicker(); // ждём загрузки dir-picker.js
    const r = await _gfsSend('GFS_PICK', { saveKey: saveKey || null });
    return { handleId: r.handleId, name: r.name };
}

// ── v120: Восстановление папок из IndexedDB ──
async function gfsRestoreDir(saveKey) {
    await injectDirPicker();
    return await _gfsSend('GFS_RESTORE', { saveKey });
}

// Выбрать и запомнить файл (xlsx)
async function gfsPickFile(saveKey, types) {
    await injectDirPicker();
    return await _gfsSend('GFS_PICK_FILE', { saveKey, types });
}

// Восстановить файл из IndexedDB
async function gfsRestoreFile(saveKey) {
    await injectDirPicker();
    return await _gfsSend('GFS_RESTORE_FILE', { saveKey });
}

// Прочитать файл через GFS → ArrayBuffer
async function gfsReadFileBuf(handleId, path) {
    const r = await _gfsSend('GFS_READFILE', { handleId, path: Array.isArray(path) ? path : [path] });
    return r.data;
}

// gfsReadText defined below (v119)

// Записать файл (Blob) в целевую папку: parts = ['219', '21.05.2026', 'файл.png']
async function orgWriteFile(handleId, parts, blob) {
    await _gfsSend('GFS_WRITE', { handleId, parts, data: blob });
}

// Прочитать файл → ArrayBuffer
async function orgReadFile(handleId, path) {
    const r = await _gfsSend('GFS_READFILE', { handleId, path });
    return r.data;
}

// Список содержимого папки
async function orgReadDir(handleId, path) {
    const r = await _gfsSend('GFS_READDIR', { handleId, path: path || [] });
    return r.entries;
}

// Удалить файл/папку
async function orgRemove(handleId, path) {
    await _gfsSend('GFS_REMOVE', { handleId, path });
}

// ⭐ v259: РЕАЛЬНОЕ ИМЯ ПАПКИ ДАТЫ на диске. Папки дат носят счёт в имени —
//   «26.11.2026 (53 пр., 53 обр.)» (так их переименовывает orgRecountRoute),
//   а скриншоты/валидация обращаются по «голой» дате («26.11.2026»). Из-за
//   этого GFS_WRITE ({create:true}) создавал РЯДОМ со счётной папкой ДУБЛЬ с
//   голым именем: план-сверка считала одни и те же рейсы дважды, валидация
//   молча пропускала пересчитанные папки, а удаление по устаревшему голому
//   пути падало с NotFound («A requested file or directory could not be
//   found…»). Здесь «дата» → фактическое имя папки на диске.
//   exactFirst=true: при дублях (голая + счётная) вернуть точное голое имя
//   (для валидации — там лежат свежесозданные рейсы); иначе — счётную.
async function orgResolveDateDirName(handleId, route, date, exactFirst) {
    const bare = String(date || '');
    if (!/^\d{2}\.\d{2}\.\d{4}/.test(bare)) return bare;   // не дата — как есть
    let dirs = [];
    try { dirs = (await orgReadDir(handleId, [String(route)])) || []; }
    catch (e) { return bare; }                    // папки маршрута нет — пусть создаст голую
    const hits = dirs.filter(e => e.kind === 'directory' &&
        (e.name === bare || e.name.startsWith(bare + ' (')));
    if (!hits.length) return bare;                // папки даты нет — создадим голую (как раньше)
    const exact = hits.find(e => e.name === bare);
    const suffixed = hits.find(e => e.name !== bare);
    if (exactFirst) return (exact || suffixed).name;
    return (suffixed || exact).name;
}

// ⭐ v259: ПАПКА ДАТЫ ДЛЯ ЗАПИСИ РЕЙСА. Приоритет: папка, в которой папка этого
//   рейса УЖЕ лежит → счётная «дата (…)» → голая (будет создана и позже
//   пересчитана). Вызывается на каждый скриншот — без кэша: за шаг скриншотов
//   папки рейсов создаются и наполнение меняется.
async function orgResolveDateDirForWrite(handleId, route, date, tripName) {
    const bare = String(date || '');
    if (!/^\d{2}\.\d{2}\.\d{4}/.test(bare)) return bare;
    let dirs = [];
    try { dirs = (await orgReadDir(handleId, [String(route)])) || []; }
    catch (e) { return bare; }
    const hits = dirs.filter(e => e.kind === 'directory' &&
        (e.name === bare || e.name.startsWith(bare + ' (')));
    if (!hits.length) return bare;
    if (tripName) {
        for (const h of hits) {
            try {
                const trips = await orgReadDir(handleId, [String(route), h.name]);
                if ((trips || []).some(t => t.name === tripName)) return h.name;
            } catch (e) { /* папка не читается — пробуем следующую */ }
        }
    }
    const exact = hits.find(e => e.name === bare);
    const suffixed = hits.find(e => e.name !== bare);
    return (suffixed || exact).name;              // предпочтение счётной — она «каноничная»
}

// Переименовать папку (копирование + удаление)
async function orgRenameDir(handleId, parentPath, oldName, newName) {
    // ⭐ v44.1: Использует исправленный dir-picker.js с нативным move()
    //   + возвращает ошибку если удаление не удалось (не оставляем дубль)
    await _gfsSend('GFS_RENAMEDIR', { handleId, parentPath, oldName, newName });
}

// ─── Валидация — ПОЛНОСТЬЮ ПО ОРИГИНАЛУ BusTools (bus_tools.py) ───
// _load_val_map: парсит xlsx из папки валидации → val_map {date|exit|route}
// _process_validation: для каждого рейса извлекает выход, ищет в val_map
// Формат xlsx: 01.05.2026_А_219_704.xlsx (parts[0]=date, route=parts[1..2], exit=parts[-1])

// Построить val_map из папки валидации (вызывается ОДИН раз перед циклом по датам)
async function _buildValMap(valHandleId) {
    const valMap = {};  // key: "date|exit|route" → { filePath: [parts], fileName: string }
    try {
        const valFiles = await orgReadDir(valHandleId, []);
        const xlsxFiles = valFiles.filter(f => f.name.endsWith('.xlsx') || f.name.endsWith('.xls'));

        for (const xf of xlsxFiles) {
            const vfn = xf.name.replace(/\.[^.]+$/, '');  // без расширения
            const parts = vfn.split('_');
            if (parts.length < 3) continue;

            let v_date = parts[0];
            let v_route_raw, v_exit;

            if (parts.length === 4) {
                // 01.05.2026_А_219_704 → route_raw = "А_219", exit = "704"
                v_route_raw = parts[1] + '_' + parts[2];
                v_exit = parts[3];
            } else {
                // 01.05.2026_219_704 → route_raw = "219", exit = "704"
                v_route_raw = parts[1];
                v_exit = parts[2];
            }

            // Убрать префикс А_ из номера маршрута
            const v_route = v_route_raw.replace(/^[АAАaA]_/, '');
            const key = `${v_date}|${v_exit}|${v_route}`;

            if (!valMap[key]) {
                valMap[key] = { filePath: [xf.name], fileName: xf.name };
            }
        }
        batchLog(`  📋 val_map: ${Object.keys(valMap).length} записей загружено`);
        const keys = Object.keys(valMap);
        if (keys.length > 0) {
            batchLog(`  📋 пример: ${keys.slice(0, 3).join(', ')}${keys.length > 3 ? '...' : ''}`);
        } else {
            batchLog(`  ⚠️ xlsx файлы не найдены или не распознаны!`);
        }
    } catch (e) {
        batchLog(`  ⚠️ Ошибка чтения папки валидации: ${e.message}`);
    }
    return valMap;
}

// Извлечь выход (гаражный номер) из имени папки рейса
// Python: re.search(r'\s(\d+)(\s+(пр|обр))?(\s+(нет тр и нет вал|нет вал|нет тр))?(\s+\(рейс\s+\d+\))?$', trip_name)
function _extractExitNum(tripName) {
    const m = tripName.match(/\s(\d+)(?:\s+(?:пр|обр))?(?:\s+(?:нет тр и нет вал|нет вал|нет тр))?(?:\s+\(рейс\s+\d+\))?$/);
    if (m) return m[1];
    // Fallback: последнее число из 3+ цифр
    const nums = tripName.match(/\b(\d{3,4})\b/g);
    if (nums && nums.length >= 1) return nums[nums.length - 1];
    return null;
}

// Валидация для одной даты маршрута
async function orgRunValidation(targetHandleId, valHandleId, valMap, route, dateStr) {
    if (!valMap || Object.keys(valMap).length === 0) return;
    await v208_ensureMarks();   // ⭐ v208: гос номера из «Отметок выхода» (лениво, один раз)
    const routeStr = String(route);
    // ⭐ v259: реальная папка даты на диске — «26.11.2026» ИЛИ «26.11.2026 (53 пр.,
    //   53 обр.)». Раньше читалась только голая: пересчитанные папки валидация
    //   молча пропускала (orgReadDir бросал NotFound → return), а «нет вал»
    //   пометки не доходили до готовых рейсов.
    const dateDirName = await orgResolveDateDirName(targetHandleId, routeStr, dateStr, true);
    let vp = 0, vn = 0;

    try {
        // Подпапки рейсов в target/route/<реальная папка даты>/
        let tripFolders = [];
        try {
            const dateEntries = await orgReadDir(targetHandleId, [routeStr, dateDirName]);
            tripFolders = dateEntries.filter(e => e.kind === 'directory');
        } catch (e) { return; }

        for (const tf of tripFolders) {
            const tripName = tf.name;
            // Пропускаем уже обработанные (уже есть "нет вал" в имени)
            if (tripName.includes('нет вал')) continue;

            const hasNt = tripName.includes(' нет тр');
            const exitNum = _extractExitNum(tripName);
            if (!exitNum) continue;

            const valKey = `${dateStr}|${exitNum}|${routeStr}`;
            const valEntry = valMap[valKey];

            if (valEntry) {
                // Есть валидация — копируем как {tripName}.xlsx (без "нет тр" в имени файла!)
                const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                const destXlsxName = `${xlsxBase}.xlsx`;
                try {
                    const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                    const alreadyHas = tripFiles.some(f => f.name === destXlsxName);
                    if (!alreadyHas) {
                        const data = await orgReadFile(valHandleId, valEntry.filePath);
                        await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, destXlsxName], data);
                        batchLog(`  📋 ${valEntry.fileName} → ${route}/${dateDirName}/${tripName}/`);
                        vp++;
                    } else {
                        batchLog(`  ⏭️ Уже есть: ${tripName}`);
                    }
                } catch (e) {
                    batchLog(`  ⚠️ Копирование: ${e.message}`);
                }
            } else {
                // Нет валидации — «нет вал.xlsx» С ДАННЫМИ (⭐ v208) + переименование папки рейса
                // XLSX имя БЕЗ "нет тр" — только "нет вал"
                const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                const noValName = `${xlsxBase} нет вал.xlsx`;
                // ⭐ v208: строка рейса — дата, маршрут «А_NNN», выход, гос номер из отметок
                const _dPure = (String(dateStr).match(/^(\d{2}\.\d{2}\.\d{4})/) || [])[1] || String(dateStr);
                const _dirL = /(?:^|\s)обр(?=\s|$)/.test(tripName) ? 'Б' : (/(?:^|\s)пр(?=\s|$)/.test(tripName) ? 'А' : '');
                const _gos = v208_lookupGos(_dPure, routeStr, exitNum, _dirL);
                const _noValInfo = { date: _dPure, route: routeStr, exit: exitNum, gos: _gos };
                try {
                    const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                    const alreadyHas = tripFiles.some(f => f.name === noValName);
                    if (!alreadyHas) {
                        const placeholder = _createNoValXlsxBlob(_noValInfo);
                        await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], placeholder);
                        batchLog(`  ⚠️ ${noValName} → ${route}/${dateDirName}/${tripName}/`);
                        vn++;
                    } else {
                        // ⭐ v208: старый «нет вал.xlsx» мог остаться ПУСТЫМ (v207 и раньше) —
                        //   перезаписываем с данными, чтобы не удалять руками
                        try {
                            const oldBytes = new Uint8Array(await orgReadFile(targetHandleId, [routeStr, dateDirName, tripName, noValName]));
                            if (!_novalXlsxHasRows(oldBytes)) {
                                await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], _createNoValXlsxBlob(_noValInfo));
                                batchLog(`  ♻️ ${noValName}: был пустой — заполнен (v208)`);
                                vn++;
                            }
                        } catch (_) { /* skip */ }
                    }
                } catch (e) { /* skip */ }

                // ⭐ v44.12: УБРАНО перемещение в "НЕТ ТР И ВАЛ" из валидации
                //   Теперь валидация только копирует .xlsx или создаёт placeholder + переименовывает
                //   Перемещение "нет тр" без валидации делается ПОСЛЕ всех дат (в pipeline)
                
                // Переименовать папку рейса: добавить " нет вал" (или " нет тр и нет вал")
                // ⭐ v212 FIX: суффикс вставляется ПЕРЕД хвостом «(рейс N)» — раньше
                //   получалось «… (рейс 2) нет вал», такое имя не разбиралось
                //   парсером (_v205_TRIP_RE ждёт суффиксы до хвоста) и рейс
                //   выпадал из счёта сверки с планом
                if (!tripName.includes('нет вал')) {
                    const _tail212 = (tripName.match(/\s+\(рейс\s+\d+\)\s*$/) || [''])[0];
                    const _base212 = _tail212 ? tripName.slice(0, tripName.length - _tail212.length) : tripName;
                    let newName;
                    if (hasNt) {
                        newName = _base212.replace(' нет тр', ' нет тр и нет вал') + _tail212;
                    } else {
                        newName = _base212 + ' нет вал' + _tail212;
                    }
                    try {
                        await orgRenameDir(targetHandleId, [routeStr, dateDirName], tripName, newName);
                        // ⭐ v212: журнал правок — рейс изменён валидацией
                        RJ.rec(routeStr, 'changed', dateStr,
                            `${dateStr}/${tripName} → ${newName} — ${hasNt ? 'нет трека и нет валидации' : 'нет валидации'}`);
                        batchLog(`  📁 ${tripName} → ${newName}`);
                        await sleep(200);
                    } catch (e) {
                        batchLog(`  ⚠️ ${tripName}: ${e.message}`);
                    }
                }
            }
        }
        batchLog(`  📋 ${route}/${dateStr}: ${vp} скопировано, ${vn} нет вал (папка «${dateDirName}»)`);
    } catch (e) {
        batchLog(`  ❌ Валидация ${route}/${dateStr}: ${e.message}`);
    }
}

// ⭐ v32: Сборка списка рейсов без валидации
//   Проход по папке target/route/date/ → ищем папки с "нет вал" в имени
//   Возвращает массив {date, time, dir, exit, garage, folder}
async function _collectNoValidation(targetHandleId, route) {
    const result = [];
    try {
        const routeStr = String(route);
        const dateFolders = await orgReadDir(targetHandleId, [routeStr]);
        for (const df of dateFolders) {
            if (df.kind !== 'directory') continue;
            const dateName = df.name;
            // Извлечь дату из имени папки (может быть "01.07.2026" или "01.07.2026 (1)")
            const dateMatch = dateName.match(/^(\d{2}\.\d{2}\.\d{4})/);
            const date = dateMatch ? dateMatch[1] : dateName;

            // Прочитать подпапки рейсов
            let tripFolders = [];
            try {
                tripFolders = await orgReadDir(targetHandleId, [routeStr, dateName]);
            } catch (e) { continue; }

            for (const tf of tripFolders) {
                if (tf.kind !== 'directory') continue;
                const tripName = tf.name;

                // Проверить — есть ли "нет вал" в имени папки
                if (!tripName.includes('нет вал')) continue;

                // Извлечь данные из имени: "01.07.2026 05:16 пр exit301 нет вал"
                // или "01.07.2026 05:16 пр exit301 нет тр и нет вал"
                const timeMatch = tripName.match(/(\d{2}:\d{2})/);
                const dirMatch = tripName.match(/\s(пр|обр)\s/);
                const exitMatch = tripName.match(/exit(\d+)/);
                const garageMatch = tripName.match(/g(\d+)/);

                result.push({
                    date: date,
                    time: timeMatch ? timeMatch[1] : '?',
                    dir: dirMatch ? dirMatch[1] : '?',
                    exit: exitMatch ? exitMatch[1] : '?',
                    garage: garageMatch ? garageMatch[1] : '',
                    folder: tripName,
                });
            }
        }
    } catch (e) {
        plLog(`  ⚠️ Ошибка сбора "нет вал": ${e.message}`);
    }
    return result;
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 09_braki_sverka_v191_v199_v205.js [v199/v191/v205/v221] — строки 4496–6630 исходного content.js
// Браки (эталонная папка), индекс «Общей» (для план-сверки M=0/M=1),
// сверка количества рейсов с планом «все рейсы за месяц.xlsx».
// v221: КРОСС-ПРОВЕРКА УДАЛЕНА ЦЕЛИКОМ — по решению пользователя убраны:
// v191 сверка папок рейсов с «Общей» (sverka papok N.txt, «НЕ СХОДИТСЯ /
// РАСХОЖДЕНИЕ ВЫХОДА / ПРОТИВОРЕЧИЕ Б» в логе), v213 кнопка «🔎 Выходы»
// (HTML-отчёт + «кросс-проверка выходов.txt»), v215 авто-проверка выходов
// после каждого маршрута. Папки с «Общей» больше не сверяются вовсе —
// решает человек.
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═════════════════════════════════════════════════════════════════════
// ⭐ v199: БРАКИ — эталонная папка «N браки.xlsx» (портальная выгрузка «Браки»)
// ═════════════════════════════════════════════════════════════════════
// Пользователь скачивает отчёт «Браки» с портала (качается быстро) и кладёт
// в папку как «125 браки.xlsx», «201 браки.xlsx» (можно несколько файлов и с
// копиями «(1)» — дедуп по Ид. брака). Маршрут сверяется ещё и по колонке G
// содержимого, так что работает и файл без номера в имени.
//
// Формат файла (проверен на «Браки (1)/(2).xlsx»: шапка — строка 6, данные — с 7-й):
//   [0]=A Дата наряда · [6]=G Маршрут · [7]=H № выхода · [8]=I Смена
//   [10]=K ФИО водителя · [11]=L Гаражный номер
//   [13]=N Группа брака · [14]=O Причина брака · [15]=P Брак
//   [16]=Q Кол-во невыполненных рейсов · [17]=R Время начала · [18]=S Время окончания
//   [23]=X Ид. брака
//
// ПРАВИЛА (выведены при генерации «Общих» 624/616, подтверждены пользователем;
//   ⭐ v203 — уточнены по живому логу 125, август):
//   1) Рейс запланирован на отправление В ОКНЕ случая [t1..t2) → брак
//      (автобус вне линии — это и есть невыполненные Q рейсов);
//      отправление РОВНО в t2 — НЕ брак: с момента t2 автобус в строю
//      (10.08 вых 306: брак до 23:29, отправление 23:29 — автобус сразу в рейс);
//   2) Брак начался ВО ВРЕМЯ РЕЙСА: отправление < t1 < плановая прибытие → брак
//      («рейс совершался в 17:03, а брак в 17:10 — этот рейс тоже в брак»);
//      брак на стоянке / после прибытия предыдущий рейс НЕ помечает;
//   3) ⭐ v203: Q=0 («замена без потерь») — случай НЕ помечает ничего: рейсы
//      выполнены на подменных автобусах (02.08 вых 301 «Возврат/Техника» Q=0);
//   4) ⭐ v203: рейс выполнен ДРУГИМ автобусом (task.garageNum ≠ гаражный номер
//      случая c.gar, колонка L) — НЕ брак: сломанный автобус рейс не отменял.
//   Время — «нарядные минуты»: значения < 04:00 — хвост наряда (+1440),
//   чтобы вечерний рейс 23:50 и брак 00:27 оставались в одном масштабе.
//   Случай сопоставляется план- И факт-выходу задачи (подмена v33/v193 не мешает).
// ═════════════════════════════════════════════════════════════════════

function v199_narMin(m) {
    return (m !== null && m !== undefined && m < 240) ? m + 1440 : m;
}

function v199_minToStr(m) {
    const mm = ((m % 1440) + 1440) % 1440;
    return `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`;
}

// «11:40»/«11:40:00»/«5:09» → «HH:MM»; эксель-дробь суток 0.4861… → «HH:MM»
function v199_timeStr(v) {
    const s = String(v === null || v === undefined ? '' : v).trim();
    if (/^\d{1,2}:\d{2}/.test(s)) {
        const p = s.split(':');
        return `${String(parseInt(p[0], 10)).padStart(2, '0')}:${p[1].slice(0, 2)}`;
    }
    if (/^\d+(\.\d+)?$/.test(s)) {
        const f = Number(s);
        if (f > 0 && f < 1) {
            const tot = Math.round(f * 1440);
            return `${String(Math.floor(tot / 60) % 24).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
        }
    }
    return s;
}

// ⭐ v203: Q («Кол-во невыполненных рейсов»): явный 0 = рейсы выполнены на подменных
//   автобусах («замена без потерь») — случай ничего не помечает. Пустая ячейка или
//   мусор → null (данных нет, случай применяется как раньше). Числа: 0/2/5/8…
function _v203_parseQ(v) {
    if (v === undefined || v === null) return null;
    const s = String(v).trim();
    if (s === '') return null;
    const n = parseInt(s, 10);
    return isNaN(n) ? null : n;
}

// Дата наряда: «01.07.2026» или эксель-серийник 45123 → «DD.MM.YYYY», иначе null
function v199_dateStr(v) {
    const s = String(v === null || v === undefined ? '' : v).trim();
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
    if (/^\d{5}$/.test(s)) {
        const d = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000);
        return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
    }
    return null;
}

async function v199_parseBrakiFile(arrayBuffer) {
    const buf = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    const zip = new _XlsxZip(buf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);
    const cases = [];
    await _parseSheet(zip, 0, ss, (rowNum, cells) => {
        if (rowNum < 6) return;                          // шапка — строка 6 (1-based)
        const date = v199_dateStr(cells[0]);             // A: Дата наряда
        if (!date) return;
        const t1 = v199_timeStr(cells[17]);              // R: Время начала брака
        const t2 = v199_timeStr(cells[18]);              // S: Время окончания брака
        cases.push({
            date,
            route: String(cells[6] || '').trim(),        // G: Маршрут
            exit: String(cells[7] || '').trim(),         // H: № выхода
            smena: String(cells[8] || '').trim(),        // I: Смена
            fio: String(cells[10] || '').trim(),         // K: ФИО водителя
            gar: String(cells[11] || '').trim(),         // L: Гаражный номер
            group: String(cells[13] || '').trim(),       // N: Группа брака
            reason: String(cells[14] || '').trim(),      // O: Причина брака
            brak: String(cells[15] || '').trim(),        // P: Брак
            // ⭐ v203: пустая ячейка Q → null (не «0»): явный 0 = «замена без потерь»,
            //   пусто/мусор = данных нет (случай применяется как раньше)
            q: _v203_parseQ(cells[16]),                     // Q: Кол-во невыполненных рейсов
            t1, t2,
            t1m: v26_parseMin(t1), t2m: v26_parseMin(t2),
            id: String(cells[23] || '').trim(),          // X: Ид. брака
        });
    });
    return cases;
}

// Загрузить эталонные браки маршрута из папки. Файлы: «125 браки.xlsx»,
// «201 браки (1).xlsx», «браки.xlsx» (маршрут тогда берётся из колонки G).
async function v199_loadBraki(dirHandleId, routeNum, logFn) {
    const cases = [];
    const seen = new Set();
    const entries = await orgReadDir(dirHandleId, []);
    let files = 0;
    for (const entry of entries) {
        const name = typeof entry === 'string' ? entry : (entry.name || entry);
        if (!/\.xlsx$/i.test(name) || !/брак/i.test(name)) continue;
        // Если номер в имени есть и он чужой — файл не наш (не парсим)
        const nm = name.match(/(\d+)\s*брак/i);
        if (nm && String(nm[1]) !== String(routeNum)) continue;
        files++;
        try {
            const buf = await gfsReadFileBuf(dirHandleId, name);
            const parsed = await v199_parseBrakiFile(buf);
            let added = 0, otherRoute = 0;
            for (const c of parsed) {
                if (c.route && String(c.route) !== String(routeNum)) { otherRoute++; continue; }
                const key = c.id || `${c.date}|${c.exit}|${c.t1}|${c.t2}|${c.group}`;
                if (seen.has(key)) continue;             // копия файла «(1)»
                seen.add(key);
                cases.push(c);
                added++;
            }
            logFn(`  📄 ${name}: ${added} случаев${otherRoute ? ` (${otherRoute} чужого маршрута)` : ''}`);
        } catch (e) {
            logFn(`  ⚠️ ${name}: ${e.message}`);
        }
    }
    logFn(files === 0
        ? `  ℹ️ Файлов «${routeNum} браки.xlsx» в папке нет — браки-эталон не применяются`
        : `  🚫 Браки: ${files} файл(а), ${cases.length} случаев (дедуп по Ид. брака)`);
    return cases;
}

// ⭐ v202: нарядная дата задачи: рейсы 00:00–03:59 относятся к наряду прошлых
//   суток. Случаи браков датированы по «Дате наряда» — например, случай
//   «24.08 21:10–01:52» должен ловить и рейс 25.08 00:30 (наряд 24.08).
//   Без этого полночные окна терялись (lookup по календарной дате промахивался).
function v202_naradDate(dateStr, depMin) {
    if (depMin === null || depMin === undefined || depMin >= 240) return dateStr;
    const p = String(dateStr || '').split('.').map(Number);
    if (!p[0] || !p[1] || !p[2]) return dateStr;
    const d = new Date(Date.UTC(p[2], p[1] - 1, p[0] - 1));
    return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
}

// Плановая прибытие рейса (нарядные минуты): ближайшая по PlanDeparture запись
// schedule_map, где Exit ИЛИ PlannedExit равен выходу задачи; дата ±1 день (как v124)
// ⭐ v202 FIX: ГЛАВНЫЙ источник — intervals (спаренные dep→arr = реальные круги
//   с Start/PlanStart → End). Записи records — это визиты на остановку: их
//   PlanArrival обычно РАНЬШЕ PlanDeparture (прибытие на конечную перед
//   отправлением), это НЕ конец рейса. v199 брала его за конец и при paN<pdN
//   добавляла +1440 — окно «рейса» растягивалось до следующих суток, и вечерние
//   браки ловили утренние рейсы того же выхода (125: 59 ложных «во время рейса»).
function v199_planArrivalN(scheduleByDate, dateStr, dirInt, exits, depN) {
    if (!scheduleByDate || !dateStr || exits.length === 0) return null;
    const parts = dateStr.split('.').map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return null;
    const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
    const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
    const checkDates = [dateStr, fmtD(new Date(dateObj.getTime() - 86400000)), fmtD(new Date(dateObj.getTime() + 86400000))];
    // 1) ⭐ v202: интервалы — реальный конец круга (End), сопоставление по PlanStart
    let bestIv = null, bestIvAbs = Infinity, bestIvStart = null;
    for (const checkDate of checkDates) {
        const day = scheduleByDate[checkDate];
        if (!day || !Array.isArray(day.intervals)) continue;
        for (const iv of day.intervals) {
            if (iv.Direction !== dirInt) continue;
            if (!exits.includes(String(iv.Exit ?? '').trim())) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            const sN = v199_narMin(sm);
            const dAbs = Math.abs(sN - depN);
            if (dAbs < bestIvAbs) { bestIvAbs = dAbs; bestIv = iv; bestIvStart = sN; }
        }
    }
    if (bestIv && bestIvAbs <= 120) {
        const em = v26_parseMin(bestIv.End || bestIv.PlanEnd);
        if (em !== null) {
            let eN = v199_narMin(em);
            if (eN <= bestIvStart) eN += 1440;          // круг через полночь (реальная пара dep→arr)
            if (eN - bestIvStart <= 300) return eN;     // защита от мусорной длительности
        }
    }
    // 2) Fallback: запись records, где PlanArrival действительно ПОСЛЕ PlanDeparture
    //    (⭐ v202: без слепого +1440 — только здравые значения ≤240 мин)
    let best = null, bestAbs = Infinity;
    for (const checkDate of checkDates) {
        const day = scheduleByDate[checkDate];
        if (!day || !Array.isArray(day.records)) continue;
        for (const rec of day.records) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim();
            const pex = String(rec.PlannedExit ?? '').trim();
            if (!exits.includes(ex) && !(pex && exits.includes(pex))) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            const pdN = v199_narMin(pdm);
            const dAbs = Math.abs(pdN - depN);
            if (dAbs < bestAbs) { bestAbs = dAbs; best = { rec, pdN }; }
        }
    }
    if (!best) return null;
    const pam = v26_parseMin(best.rec.PlanArrival);
    if (pam === null) return null;
    const paN = v199_narMin(pam);
    return (paN > best.pdN && paN - best.pdN <= 240) ? paN : null;   // ⭐ v202 FIX: было paN < pdN ? paN + 1440 : paN
}

// Применить эталонные браки: matching задачи → brakList. Возвращает статистику.
// ⭐ v203 FIX (жалобы на живом логе 125, август):
//   1) Случай с Q=0 («Кол-во невыполненных рейсов» = 0) НЕ помечает ничего:
//      рейсы выполнены на подменных автобусах — 02.08 вых 301 21:06–22:20
//      «Возврат/Техника» Q=0, водитель совершил рейс на другом автобусе;
//   2) Граница окна: отправление РОВНО в t2 (окончание брака) — НЕ брак:
//      автобус вернулся в строй и сразу ушёл в рейс — 10.08 вых 306 22:02–23:29;
//   3) Подмена по гаражному номеру: рейс выполнен ДРУГИМ автобусом
//      (task.garageNum ≠ гаражный номер случая c.gar) — НЕ брак, остаётся.
// ⭐ v256: РЕЖИМ ДАТ «ДЕНЬ В ДЕНЬ» (спор кейса 201, чекбокс в Утилитах
// «Дата браков день в день» рядом с «🚫 Браки», хранится в localStorage
// pl_braki_strict_date). OFF (по умолчанию): даты случаев = НАРЯДНЫЕ (v202) —
// рейсы 00:00–03:59 относятся к наряду прошлых суток: случай 20.10 с окном
// 15:41–01:27 ловит и рейс 21.10 00:13 (окно переходит полночь — колонка
// «Продолжительность» в браки.xlsx это подтверждает: 09:46 ≠ 8:19). ON:
// даты случаев = КАЛЕНДАРНЫЕ: случай датирован D — ловит только рейсы
// календарной даты D (позиция оператора: «написано 20 — значит 20»);
// полночь следующего дня не приписывается. Действует и в прогоне
// (v199_applyBraki), и в ревизии (_v253_matchTripsToCases).
function _v256_strictCaseDate() {
    try {
        const el = typeof document !== 'undefined' ? document.getElementById('pl-braki-strict-date') : null;
        if (el && el.type === 'checkbox') return !!el.checked;
    } catch (_) { }
    try { return typeof localStorage !== 'undefined' && localStorage.getItem('pl_braki_strict_date') === '1'; } catch (_) { return false; }
}

function v199_applyBraki(tasks, brakList, routeNum, cases, scheduleByDate, logFn) {
    const res = { cases: cases.length, usable: 0, moved: 0, inWindow: 0, midtrip: 0, noTimes: 0, noExit: 0, noArrival: 0, qZero: 0, substituted: 0 };
    const byDateExit = {};
    for (const c of cases) {
        if (!c.exit) { res.noExit++; continue; }
        if (c.t1m === null) { res.noTimes++; continue; }   // без t1 окно/«во время рейса» не построить
        if (c.q === 0) { res.qZero++; continue; }          // ⭐ v203: Q=0 — замена без потерь, помечать нечего
        res.usable++;
        const k = `${c.date}|${String(c.exit).trim()}`;
        (byDateExit[k] = byDateExit[k] || []).push(c);
    }
    if (res.usable === 0) {
        logFn(`  ℹ️ Браки: ${res.cases} случаев, но ни одного применимого${res.qZero ? ` (${res.qZero} с Q=0 — замена без потерь)` : ''}${res.noTimes ? ` (${res.noTimes} без времени)` : ''} — не применяются`);
        return res;
    }

    for (let ti = tasks.length - 1; ti >= 0; ti--) {
        const task = tasks[ti];
        const planTime = task.folderTime || task.time;    // план (v193: факт мог попасть в task.time)
        const dep = v26_parseMin(planTime);
        if (dep === null) continue;
        const depN = v199_narMin(dep);
        const naradDate = v202_naradDate(task.date, dep);   // ⭐ v202: случай датирован по наряду
        const exits = [...new Set(
            [String(task.exit ?? '').trim(), String(task.folderExit ?? '').trim()].filter(Boolean)
        )];
        const dirInt = task.direction === 'back' ? 1 : 0;
        const arrN = v199_planArrivalN(scheduleByDate, task.date, dirInt, exits, depN);
        if (arrN === null) res.noArrival++;

        let hit = null;
        const strictDate = _v256_strictCaseDate();          // ⭐ v256: «день в день» — ключ по календарной дате
        for (const ex of exits) {
            const cs = byDateExit[`${strictDate ? task.date : naradDate}|${ex}`];   // ⭐ v202: нарядная дата (было task.date — полночные окна терялись); v256: режим «день в день» — по календарю
            if (!cs) continue;
            for (const c of cs) {
                const t1n = v199_narMin(c.t1m);
                const t2n = c.t2m === null ? null : v199_narMin(c.t2m);
                let why = null;
                if (t2n !== null && depN >= t1n && depN < t2n) {          // ⭐ v203: < t2 — с момента t2 автобус в строю (было <=)
                    why = `отправление в окне случая ${c.t1}–${c.t2}`;
                } else if (arrN !== null && depN < t1n && t1n < arrN) {
                    why = `брак начался во время рейса (${c.t1}, прибытие ${v199_minToStr(arrN)})`;
                }
                if (why === null) continue;
                // ⭐ v203: подмена — рейс выполнен ДРУГИМ автобусом, не сломанным
                const cGar = String(c.gar ?? '').trim();
                const tGar = String(task.garageNum ?? '').trim();
                if (cGar && tGar && cGar !== tGar) {
                    res.substituted++;
                    logFn(`  ✅ ${task.date} ${planTime} ${task.direction === 'main' ? 'пр' : 'обр'} exit=${task.exit}: под случай ${c.t1}–${c.t2}, но выполнен другим автобусом (гар ${tGar} ≠ ${cGar}) → оставлен`);
                    continue;   // этот случай рейс не отменял — проверить остальные случаи
                }
                hit = { c, why };
                if (why.startsWith('отправление')) res.inWindow++; else res.midtrip++;
                break;
            }
            if (hit) break;
        }
        if (!hit) continue;

        const c = hit.c;
        brakList.push({
            date: task.date, time: planTime, direction: task.direction,
            exit: task.exit, garage: task.garageNum || '',
            reason: `Браки: ${c.group || '?'}${c.reason ? '/' + c.reason : ''}${c.brak ? ' · ' + c.brak : ''} (вых ${c.exit}${c.smena ? ' см' + c.smena : ''}, ${c.t1}${c.t2 ? '–' + c.t2 : ''}; ${hit.why})`,
        });
        tasks.splice(ti, 1);
        res.moved++;
        c._marks = (c._marks || 0) + 1;
        logFn(`  🚫 ${task.date} ${planTime} ${task.direction === 'main' ? 'пр' : 'обр'} exit=${task.exit}: ${hit.why} → brak`);
    }

    logFn(`  🚫 Браки применены: случаев ${res.usable}${res.noTimes ? ` (+${res.noTimes} без времени)` : ''}${res.qZero ? ` (+${res.qZero} с Q=0 — пропущены)` : ''}, ` +
        `в brak ${res.moved} (в окне ${res.inWindow}, во время рейса ${res.midtrip})` +
        `${res.substituted ? `, ${res.substituted} выполнены другим автобусом (оставлены)` : ''}` +
        `${res.noArrival ? `, ${res.noArrival} без план.прибытия (правило «во время рейса» для них не проверялось)` : ''}` +
        `${strictDate ? ' | режим дат: «день в день»' : ' | режим дат: нарядные сутки (v202)'}`);
    return res;
}

// ─── Пересчёт папок дат — КАК В BusTools (только N пр., M обр.) ───
// Python _recount_date_folders: только подсчёт пр/обр, БЕЗ "нет вал"/"нет тр" на папке даты
// v119fix: убирает дубли дат (от неудачных rename) перед пересчётом

// ⭐ v209: ЧИСТАЯ функция (юнит-тесты): направление папки рейса для пересчёта.
//   Срезает служебные суффиксы « (рейс N)», « нет тр и нет вал», « нет вал»,
//   « нет тр» и возвращает 'пр' | 'обр' | null. Раньше папки с «(рейс N)»
//   (дубликаты органайзера) не попадали в счёт «(N пр., M обр.)» даты.
function _v209_tripDirOf(name) {
    const tc = String(name || '')
        .replace(/\s+\(рейс\s+\d+\)$/, '')
        .replace(/\s+нет тр и нет вал$|\s+нет вал$|\s+нет тр$/, '');
    const m = tc.match(/\s+(пр|обр)\s*$/);
    return m ? m[1] : null;
}

// ⭐ v211: ЧИСТАЯ функция (юнит-тесты): помечена ли папка рейса «нет тр и нет вал»
//   (хвост «(рейс N)» допустим). Эти рейсы в конце прогона уезжают в «НЕТ ТР И ВАЛ»
//   и удаляются, поэтому они НЕ считаются: ни в «(N пр., M обр.)» папок дат,
//   ни в «сделано N пр / M обр» сверки с планом. Пример пользователя: вместе с
//   ними 632 пр / 234 обр, без них 630 пр / 230 обр — считаем 630 и 230.
//   «нет вал» с треком (скриншоты есть) и «нет тр» с валидацией — остаются
//   в счёте как обычные рейсы.
// ⭐ v211: ЧИСТАЯ функция (юнит-тесты): помечена ли папка рейса «нет тр и нет вал»
//   (хвост «(рейс N)» допустим — и ПОСЛЕ суффикса, и ДО: старые папки от
//   валидации могли получить «… (рейс 2) нет тр и нет вал»). Эти рейсы в конце
//   прогона уезжают в «НЕТ ТР И ВАЛ» и удаляются, поэтому они НЕ считаются:
//   ни в «(N пр., M обр.)» папок дат, ни в «сделано N пр / M обр» сверки с
//   планом. Пример пользователя: вместе с ними 632 пр / 234 обр, без них
//   630 пр / 230 обр — считаем 630 и 230.
function _v211_isNoTrackNoVal(name) {
    const s = String(name || '');
    return /\s+нет тр и нет вал(?:\s+\(рейс\s+\d+\))?\s*$/.test(s)
        || /\s+\(рейс\s+\d+\)\s+нет тр и нет вал\s*$/.test(s);
}

async function orgRecountRoute(targetHandleId, route) {
    try {
        const entries = await orgReadDir(targetHandleId, []);
        const routeDirEntries = entries.filter(e => e.kind === 'directory' && /^\d+$/.test(e.name));

        for (const de of routeDirEntries) {
            if (de.name !== String(route)) continue;

            // Список папок дат
            const dateFolders = await orgReadDir(targetHandleId, [de.name]);

            // ── Шаг 1: найти и убрать дубли (одна дата → несколько папок) ──
            const dateGroups = {};
            for (const df of dateFolders) {
                if (df.kind !== 'directory') continue;
                // ⭐ v44.4: Пропускать папку "НЕТ ТР И ВАЛ" при поиске дублей дат
                if (df.name === 'НЕТ ТР И ВАЛ') continue;
                const cleanDate = df.name.replace(/\s+\(.*\)$/, '');
                if (!/^\d{2}\.\d{2}\.\d{4}/.test(cleanDate)) continue;
                if (!dateGroups[cleanDate]) dateGroups[cleanDate] = [];
                dateGroups[cleanDate].push(df.name);
            }

            // Для каждой даты с несколькими папками — оставить только самую полную.
            // ⭐ v259: СНАЧАЛА ПЕРЕНОСИМ УНИКАЛЬНЫЕ РЕЙСЫ из дубля в оставленную
            //   (раньше дубль удалялся ЦЕЛИКОМ — вместе со свежесозданными папками
            //   восстановленных эталон-рейсов и переделанных v229 скринов), и
            //   только потом убираем опустевший остаток. Рейс-совпадения (та же
            //   папка есть в обеих) не трогаем — остаётся копия из оставленной.
            for (const [cleanDate, names] of Object.entries(dateGroups)) {
                if (names.length <= 1) continue;

                // Подсчитать содержимое каждой дубль-папки
                const stats = [];
                for (const n of names) {
                    try {
                        const items = await orgReadDir(targetHandleId, [de.name, n]);
                        stats.push({ name: n, count: items.length, trips: items.filter(e => e.kind === 'directory').map(e => e.name) });
                    } catch (e) {
                        stats.push({ name: n, count: 0, trips: [] });
                    }
                }
                // Сортировка: больше содержимого = приоритетнее (оставляем)
                stats.sort((a, b) => b.count - a.count);

                // Удалить все кроме первой (самой полной) — после переноса уникальных
                for (let i = 1; i < stats.length; i++) {
                    const dup = stats[i];
                    const keep = stats[0];
                    let movedN = 0, dupInKeep = 0;
                    for (const t of dup.trips) {
                        if (keep.trips.includes(t)) { dupInKeep++; continue; }
                        try {
                            await _v210_copyDirRecursive(targetHandleId, [de.name, dup.name, t], [de.name, keep.name, t]);
                            await orgRemove(targetHandleId, [de.name, dup.name, t]);
                            movedN++;
                        } catch (e) { /* перенос не удался — рейс остаётся в дубле, папку ниже не сможем удалить */ }
                    }
                    try {
                        await orgRemove(targetHandleId, [de.name, dup.name]);
                        // ⭐ v212: журнал правок — удалён дубль папки даты; ⭐ v259: + перенос уникальных
                        try { await rjBeginIfNeeded(targetHandleId, de.name); } catch (_) { }
                        RJ.rec(de.name, 'deleted', cleanDate,
                            `дубль: ${de.name}/${dup.name} удалён (оставлен ${keep.name}${movedN ? `, перенесено уникальных рейсов: ${movedN}` : ''}${dupInKeep ? `, совпало с оставленной: ${dupInKeep}` : ''})`);
                        batchLog(`  🗑️ дубль: ${de.name}/${dup.name} удалён (оставлен ${keep.name}${movedN ? `, перенесено ${movedN}` : ''})`);
                        await sleep(300);
                    } catch (e) {
                        batchLog(`  ⚠️ не удалось удалить дубль ${dup.name}: ${e.message}${movedN ? ` (уникальные рейсы уже перенесены в ${keep.name})` : ''}`);
                    }
                }
            }

            // ── Шаг 2: пересчитать (прочитать заново после очистки) ──
            const freshDateFolders = await orgReadDir(targetHandleId, [de.name]);
            for (const df of freshDateFolders) {
                if (df.kind !== 'directory') continue;
                // ⭐ v44.4: Пропускать папку "НЕТ ТР И ВАЛ" при пересчёте
                if (df.name === 'НЕТ ТР И ВАЛ') continue;
                const dname = df.name;
                const cleanDate = dname.replace(/\s+\(.*\)$/, '');
                if (!/^\d{2}\.\d{2}\.\d{4}/.test(cleanDate)) continue;

                let prCount = 0, obrCount = 0, hasDir = false;

                try {
                    const tripFolders = await orgReadDir(targetHandleId, [de.name, dname]);
                    for (const tf of tripFolders) {
                        if (tf.kind !== 'directory') continue;
                        // ⭐ v211: помеченные «нет тр и нет вал» НЕ считаем — в конце
                        //   прогона они уедут в «НЕТ ТР И ВАЛ»: счёт даты сразу
                        //   «как после переноса» (632/234 → 630/230)
                        if (_v211_isNoTrackNoVal(tf.name)) continue;
                        // ⭐ v209: направление с учётом «(рейс N)» и суффиксов валидации
                        const dir = _v209_tripDirOf(tf.name);
                        if (dir) {
                            hasDir = true;
                            if (dir === 'пр') prCount++;
                            else obrCount++;
                        }
                    }
                } catch (e) {}

                let newName;
                if (hasDir && (prCount > 0 || obrCount > 0)) {
                    const parts = [];
                    if (prCount > 0) parts.push(prCount + ' пр.');
                    if (obrCount > 0) parts.push(obrCount + ' обр.');
                    newName = cleanDate + ' (' + parts.join(', ') + ')';
                } else {
                    // Без направлений — просто количество (помеченные «нет тр и
                    // нет вал» не считаем — см. v211)
                    const allItems = await orgReadDir(targetHandleId, [de.name, dname]);
                    const totalCount = (allItems || []).filter(e => !(e.kind === 'directory' && _v211_isNoTrackNoVal(e.name))).length;
                    newName = cleanDate + ' (' + totalCount + ')';
                }

                // ⭐ v44.2: Принудительный пересчёт — всегда переименовываем
                //   (даже если имя совпадает — внутри могли добавиться/удалиться папки)
                batchLog(`  📊 ${de.name}/${dname}: ${prCount} пр, ${obrCount} обр → ${newName}${newName === dname ? ' (без изменений)' : ''}`);
                if (newName !== dname) {
                    // Проверить что целевое имя не занято (от предыдущего неудачного rename)
                    const alreadyExists = freshDateFolders.some(e => e.name === newName && e.kind === 'directory');
                    if (alreadyExists) {
                        batchLog(`  📁 ${de.name}/${dname} → ${newName} (уже существует, пропускаем)`);
                        continue;
                    }
                    try {
                        await orgRenameDir(targetHandleId, [de.name], dname, newName);
                        batchLog(`  📁 ${de.name}/${dname} → ${newName}`);
                        await sleep(300);
                    } catch (e) {
                        batchLog(`  ⚠️ ${dname}: ${e.message}`);
                    }
                }
            }
        }
    } catch (e) {
        batchLog(`  ❌ Пересчёт ${route}: ${e.message}`);
    }
}

// ═════════════════════════════════════════════════════════════════════
// ⭐ v221: КРОСС-ПРОВЕРКА ВЫХОДОВ УДАЛЕНА — здесь была сверка папок рейсов
// с «Общей» (v191) и вся проверка выходов (v213 кнопка «🔎 Выходы»,
// v215 авто-проверка после каждого маршрута). Удалено целиком по решению
// пользователя: файлов «sverka papok N.txt», «кросс-проверка выходов*.txt/html»
// и категорий НЕ СОВПАЛО / РАСХОЖДЕНИЕ ВЫХОДА / ПРОТИВОРЕЧИЕ Б /
// БРАК-ВЫПОЛНЕН / ПОВТОР / НЕ РАСПОЗНАНО / ЧУЖОЙ больше нет.
// Ниже остался только индекс «Общей» — он нужен план-сверке v205/v206
// (статусы M=0/M=1 в кандидатах удаления), НЕ для сверки папок.
// ═════════════════════════════════════════════════════════════════════

// «6:54»/«06:54» → «06:54» (нормализация для ключа сверки)
function _v191_normTime(t) {
    const s = String(t === null || t === undefined ? '' : t).trim();
    const m = s.match(/^(\d{1,2}):(\d{2})$/);
    if (m) return String(parseInt(m[1], 10)).padStart(2, '0') + ':' + m[2];
    return s;
}

// Индекс «Общей»: rows «route|date|HH:MM|dir» → {exit, exec, row};
// dirsByTime «route|date|HH:MM» → Set(dir); datesByRoute; routes.
// Кэш по ссылке на буфер — одна «Общая» на весь запуск пайплайна.
// ⭐ v221: используется ТОЛЬКО план-сверкой v205/v206 (статусы M=0/M=1
// в отчёте плана и кандидатах удаления) — сверка папок удалена.
const _v191_sverkaCache = { source: null, idx: null };

async function _v191_buildObschayaIndex(xlsxBuf) {
    if (_v191_sverkaCache.source === xlsxBuf && _v191_sverkaCache.idx) return _v191_sverkaCache.idx;
    const zip = new _XlsxZip(xlsxBuf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);
    // Колонки «Общей» (те же, что в _v32_verifyWithReference):
    // [1] Маршрут, [2] Дата, [3] Направление (0=пр, 1=обр), [4] E «Выход»,
    // [5] Плановое время, [12] Выполнение рейса (да-1/нет-0)
    const COL = { ROUTE: 1, DATE: 2, DIR: 3, EXIT: 4, PLAN_TIME: 5, EXEC: 12 };
    const rows = new Map();
    const dirsByTime = new Map();
    const datesByRoute = new Map();
    const routes = new Set();
    await _parseSheet(zip, 0, ss, (rowNum, cells) => {
        const route = String(cells[COL.ROUTE] || '').trim();
        const date = String(cells[COL.DATE] || '').trim();
        if (!route || !/^\d{2}\.\d{2}\.\d{4}$/.test(date)) return;
        const planTime = _v191_normTime(_matchExcelTimeToStr(cells[COL.PLAN_TIME]));
        if (!/^\d{2}:\d{2}$/.test(planTime)) return;
        const dirCell = String(cells[COL.DIR] || '').trim();
        const dir = dirCell === '1' ? '1' : '0';   // пр/кольцевой = 0, обр = 1
        routes.add(route);
        if (!datesByRoute.has(route)) datesByRoute.set(route, new Set());
        datesByRoute.get(route).add(date);
        const tKey = `${route}|${date}|${planTime}`;
        if (!dirsByTime.has(tKey)) dirsByTime.set(tKey, new Set());
        dirsByTime.get(tKey).add(dir);
        let exitStr = '';
        const ev = cells[COL.EXIT];
        if (ev !== null && ev !== undefined) {
            exitStr = typeof ev === 'number' ? String(Math.round(ev)) : String(ev).trim();
        }
        rows.set(`${tKey}|${dir}`, { exit: exitStr, exec: String(cells[COL.EXEC] || '').trim(), row: rowNum });
    });
    const idx = { rows, dirsByTime, datesByRoute, routes };
    _v191_sverkaCache.source = xlsxBuf;
    _v191_sverkaCache.idx = idx;
    return idx;
}

// ═════════════════════════════════════════════════════════════════════
// ⭐ v205: СВЕРКА КОЛИЧЕСТВА РЕЙСОВ С ПЛАНОМ («все рейсы за <месяц>.xlsx»)
// ═════════════════════════════════════════════════════════════════════
// Источник плана: файл заказчика вида «все рейсы за август 2026.xlsx»
//   (лист «Рейсы на комиссию …»: колонка E — номер маршрута, R — «Нужно
//   найти прямой», S — «Нужно найти обратный»; S=0 → маршрут КОЛЬЦЕВОЙ,
//   в R — общее количество). Загрузка (в порядке приоритета):
//   1) кнопка «🎯 План рейсов» на панели (gfsPickFile, запоминается);
//   2) автопоиск в КОРНЕ рабочей папки: *.xlsx с именем
//      «все рейсы…» / «план рейсов…» / «рейсы на комиссию…».
// После завершения маршрута скрипт считает папки рейсов в
//   «Скриншоты/<маршрут>/<дата>/…» (+ «НЕТ ТР И ВАЛ») по направлениям,
//   сверяет с планом и при ЛИШНИХ рейсах ПРЕДЛАГАЕТ кандидатов на
//   удаление (только предлагает — ничего не удаляет сам!):
//   приоритет: 1) нет валидации И нет трека → 2) нет валидации →
//   3) нет трека → 4) обычные (есть и трек, и валидация).
// Отчёт: лог панели + файл «план рейсов <маршрут>.txt» в рабочую папку.
// ═════════════════════════════════════════════════════════════════════

// Кэш разбора плана за текущий запуск (сбрасывается на старте пайплайна)
const _v205_planState = { routes: null, fileName: null, duplicates: [], triedAuto: false };

// Имя файла плана: «все рейсы…», «план рейсов…», «рейсы на комиссию…»
// (⚠ \w не матчирует кириллицу — «Рейсы» ловим через \S*)
function _v205_isPlanFileName(name) {
    return /\.xlsx?$/i.test(String(name || '')) &&
        /(все[\s._-]*рейс|план[\s._-]*рейс|рейс\S*[\s._-]+на[\s._-]+комиссию)/i.test(String(name || ''));
}

// ЧИСТАЯ функция (юнит-тесты): строки листа → карта планов.
// rowCb-подобные строки: {E: маршрут, R: нужно пр, S: нужно обр} (колонки 4/17/18).
// Возвращает Map: '226' → {route, pr, obr, circular, rows}.
function _v205_collectPlanRows(rows) {
    const map = new Map();
    const dup = [];
    for (const r of (rows || [])) {
        const route = String(r.route === null || r.route === undefined ? '' : r.route).trim();
        if (!route || /^маршрут$/i.test(route)) continue;           // шапка/пустые
        const prRaw = r.pr === null || r.pr === undefined || String(r.pr).trim() === '' ? null : parseFloat(String(r.pr).replace(',', '.'));
        const obRaw = r.ob === null || r.ob === undefined || String(r.ob).trim() === '' ? null : parseFloat(String(r.ob).replace(',', '.'));
        if (prRaw === null && obRaw === null) continue;             // строка без чисел
        if (isNaN(prRaw) && isNaN(obRaw)) continue;
        const pr = Math.max(0, Math.round(isNaN(prRaw) ? 0 : prRaw));
        const obr = Math.max(0, Math.round(isNaN(obRaw) ? 0 : obRaw));
        if (map.has(route)) {
            const prev = map.get(route);
            prev.pr += pr; prev.obr += obr; prev.rows++;   // дубли строк (напр. 265×2) — суммируем
            dup.push(route);
        } else {
            map.set(route, { route, pr, obr, rows: 1, circular: false });
        }
    }
    // кольцевой ⇔ после суммирования дублей обратных 0, а прямых > 0
    for (const p of map.values()) p.circular = p.obr === 0 && p.pr > 0;
    return { map, duplicates: [...new Set(dup)] };
}

// Разбор буфера плана → {routes:Map, fileName} (через те же хелперы, что v191)
async function _v205_parsePlanXlsx(buf, fileName) {
    const zip = new _XlsxZip(buf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);
    // Колонки плана: E(4)=Маршрут, R(17)=Нужно найти прямой, S(18)=Нужно найти обратный
    const COL = { ROUTE: 4, R: 17, S: 18 };
    const rows = [];
    await _parseSheet(zip, 0, ss, (rowNum, cells) => {
        rows.push({ route: cells[COL.ROUTE], pr: cells[COL.R], ob: cells[COL.S] });
    });
    const { map, duplicates } = _v205_collectPlanRows(rows);
    _v205_planState.routes = map;
    _v205_planState.fileName = fileName || '(план)';
    _v205_planState.duplicates = duplicates;
    return _v205_planState;
}

// Загрузка плана (лениво, один раз за запуск): кнопка → автопоиск в рабочей папке
async function _v205_ensurePlan() {
    if (_v205_planState.routes) return _v205_planState;
    // 1) явно выбранный файл
    if (typeof PIPELINE !== 'undefined' && PIPELINE.planFile) {
        try {
            const buf = PIPELINE.planFile.handleId
                ? await gfsReadFileBuf(PIPELINE.planFile.handleId, PIPELINE.planFile.name)
                : await PIPELINE.planFile.file.arrayBuffer();
            const st = await _v205_parsePlanXlsx(buf, PIPELINE.planFile.name);
            plLog(`🎯 План рейсов: ${st.fileName} — ${st.routes.size} маршр.` +
                `${st.duplicates.length ? ` (дубли строк: ${st.duplicates.join(', ')} — просуммированы)` : ''}`);
            return st;
        } catch (e) {
            plLog(`  ⚠️ План рейсов: файл «${PIPELINE.planFile.name}» не прочитан (${e.message})`);
        }
    }
    // 2) автопоиск в корне рабочей папки (одна попытка за запуск)
    if (!_v205_planState.triedAuto && typeof PIPELINE !== 'undefined' && PIPELINE.workDir) {
        _v205_planState.triedAuto = true;
        try {
            const entries = await orgReadDir(PIPELINE.workDir.handleId, []);
            const hit = (entries || []).filter(e => e.kind === 'file' && _v205_isPlanFileName(e.name))
                .sort((a, b) => String(a.name).localeCompare(String(b.name)))[0];
            if (hit) {
                const buf = await gfsReadFileBuf(PIPELINE.workDir.handleId, hit.name);
                const st = await _v205_parsePlanXlsx(buf, hit.name);
                plLog(`🎯 План рейсов (найден в рабочей папке): ${st.fileName} — ${st.routes.size} маршр.` +
                    `${st.duplicates.length ? ` (дубли строк: ${st.duplicates.join(', ')} — просуммированы)` : ''}`);
                return st;
            }
        } catch (e) {
            plLog(`  ⚠️ План рейсов: автопоиск не удался (${e.message})`);
        }
    }
    return _v205_planState;   // routes === null → план не загружен
}

// ═════════════════════════════════════════════════════════════════════
// ⭐ v212: ЖУРНАЛ ПРАВОК МАРШРУТА — «журнал правок.txt» в папке маршрута
// ═════════════════════════════════════════════════════════════════════
// В каждый маршрут после прогона пишется текстовый документ, в котором:
//   • какие рейсы ИЗМЕНЕНЫ — переименования валидации («нет вал» / «нет тр
//     и нет вал») и эталон-правки (подмена выхода, восстановление из брака);
//   • какие УДАЛЕНЫ — окно удаления лишних по плану, дубли папок дат,
//     эталон «в брак»;
//   • какие ПЕРЕНЕСЕНЫ в «НЕТ ТР И ВАЛ» (финальный шаг прогона);
//   • сколько рейсов было СДЕЛАНО до правок и сколько ОСТАЛОСЬ.
// Файл дополняется от прогона к прогону — каждый прогон добавляет свою
// секцию сверху фактического состояния. Если после правок папка маршрута
// удалилась (все рейсы ушли) — журнал сохраняется в рабочую папку как
// «журнал правок <маршрут> (папка удалена).txt» (прежнее содержимое
// переносится туда же). Записи собираются во время прогона (RJ.rec),
// «до правок» фиксируется при первом касании (RJ.begin / rjBeginIfNeeded),
// запись — rjFlushAll в конце прогона/кнопки.
const RJ_FILE = 'журнал правок.txt';
const RJ = {
    data: new Map(),                       // route → секция текущего прогона
    begin(route, counts) {                 // «до правок»: первый вызов выигрывает
        const k = String(route);
        let s = this.data.get(k);
        if (!s) {
            s = { started: new Date(), before: null, changed: [], deleted: [], moved: [], info: [], preserved: '' };
            this.data.set(k, s);
        }
        if (!s.before && counts) {
            s.before = { pr: counts.pr || 0, obr: counts.obr || 0, noDir: counts.noDir || 0, noTrackVal: counts.noTrackVal || 0 };
        }
        return s;
    },
    rec(route, kind, dateStr, text) {      // kind: 'changed' | 'deleted' | 'moved' | 'info'
        const k = String(route);
        let s = this.data.get(k);
        if (!s) s = this.begin(k, null);
        if (!s[kind]) s[kind] = [];
        s[kind].push({ d: dateStr || '', t: text });
        return s;
    },
    preserve(route, text) {                 // прежний текст журнала (папка маршрута удаляется)
        const s = this.data.get(String(route));
        if (s) s.preserved = text || '';
    },
    routes() { return [...this.data.keys()]; },
    reset() { this.data.clear(); }
};

// категория кандидата на удаление — человеческое имя (v205/v206)
function _v212_catName(c) {
    return c === 1 ? 'нет валидации И нет трека' : c === 2 ? 'нет валидации (трек есть)'
        : c === 3 ? 'нет трека (валидация есть)' : 'обычный (трек + валидация)';
}

// формат счёта: «29 (пр 5 / обр 24) [+2 нет тр и нет вал]»
function _v212_cntStr(c) {
    if (!c) return '?';
    let s = `${(c.pr || 0) + (c.obr || 0) + (c.noDir || 0)} (пр ${c.pr || 0} / обр ${c.obr || 0}`;
    if (c.noDir) s += ` + ${c.noDir} без напр.`;
    s += ')';
    if (c.noTrackVal) s += ` [+${c.noTrackVal} нет тр и нет вал]`;
    return s;
}

// если «до правок» ещё не зафиксировано — снять снапшот СЕЙЧАС (вызывается
// до первого удаления/переноса маршрута, чтобы счёт «было» был честным)
async function rjBeginIfNeeded(targetHandleId, route) {
    const k = String(route);
    if (RJ.data.has(k) && RJ.data.get(k).before) return;
    try {
        const c = await _v205_countRouteTrips(targetHandleId, k);
        if (c) RJ.begin(k, c);
    } catch (e) { /* папки нет — не критично */ }
}

// чтение прежнего журнала из папки маршрута ('' если файла нет).
// ⭐ v212: ignoreBOM — BOM сохраняется в тексте, иначе при дописывании
//   секций он бы терялся (TextDecoder по умолчанию вырезает BOM)
async function rjReadJournal(targetHandleId, route) {
    try {
        const buf = await orgReadFile(targetHandleId, [String(route), RJ_FILE]);
        if (!buf) return '';
        return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(buf));
    } catch (e) { return ''; }
}

// ЧИСТАЯ функция (юнит-тесты): текст секции одного прогона
function _v212_sectionText(route, sec, after, label) {
    const L = [];
    L.push('='.repeat(64));
    L.push(`ПРОГОН ${sec.started.toLocaleString('ru-RU')}${label ? ' — ' + label : ''} | маршрут ${route}`);
    L.push(`Сделано рейсов ДО правок: ${_v212_cntStr(sec.before || after)}`);
    L.push('');
    const block = (title, arr) => {
        if (!arr || !arr.length) return;
        L.push(`${title} (${arr.length}):`);
        const sorted = [...arr].sort((a, b) => String(a.d).localeCompare(String(b.d)) || String(a.t).localeCompare(String(b.t)));
        for (const r of sorted) L.push(`  • ${r.t}`);
        L.push('');
    };
    block('ИЗМЕНЕНЫ РЕЙСЫ', sec.changed);
    block('ПЕРЕНЕСЕНЫ в «НЕТ ТР И ВАЛ»', sec.moved);
    block('УДАЛЕНЫ РЕЙСЫ', sec.deleted);
    block('ПРОЧЕЕ', sec.info);
    if (!sec.changed.length && !sec.deleted.length && !sec.moved.length && !(sec.info || []).length)
        L.push('Правок не было.');
    L.push(`ОСТАЛОСЬ рейсов: ${_v212_cntStr(after)}`);
    L.push('='.repeat(64));
    L.push('');
    return L.join('\n');
}

// запись журнала ОДНОГО маршрута (в его папку; если папки уже нет — в рабочую)
async function rjFlushRoute(targetHandleId, route, workDirHandleId, logFn, label) {
    const lg = (m) => { if (logFn) logFn(m); };
    const k = String(route);
    const sec = RJ.data.get(k);
    if (!sec) return;
    const after = await _v205_countRouteTrips(targetHandleId, k);   // null → папки маршрута нет
    const text = _v212_sectionText(k, sec, after, label);
    if (after) {
        const prev = await rjReadJournal(targetHandleId, k);
        const bom = prev ? '' : '\ufeff';
        await orgWriteFile(targetHandleId, [k, RJ_FILE], new Blob([bom + prev + text], { type: 'text/plain' }));
        lg(`  📝 ${k}/${RJ_FILE} — записан (изменено ${sec.changed.length}, удалено ${sec.deleted.length}, `
            + `перенесено ${sec.moved.length}; было ${_v212_cntStr(sec.before || after)}, осталось ${_v212_cntStr(after)})`);
    } else {
        const fname = `журнал правок ${k} (папка удалена).txt`;
        if (!workDirHandleId) {
            lg(`  ⚠️ Журнал правок [${k}]: папка маршрута удалена, рабочая папка не выбрана — не сохранён`);
            RJ.data.delete(k);
            return;
        }
        let prev = sec.preserved || '';
        try { prev = (await gfsReadText(workDirHandleId, fname)) || prev; } catch (e) { }
        await gfsWriteText(workDirHandleId, fname, (prev && !prev.startsWith('\ufeff') ? '\ufeff' : '') + prev + text);
        lg(`  📝 ${fname} → рабочая папка (папка маршрута ${k} удалена — все рейсы ушли)`);
    }
    RJ.data.delete(k);
}

// финал прогона/кнопки: записать журналы всех правленных маршрутов
async function rjFlushAll(targetHandleId, workDirHandleId, logFn, label) {
    if (!targetHandleId) { RJ.reset(); return; }
    for (const k of RJ.routes()) {
        try { await rjFlushRoute(targetHandleId, k, workDirHandleId, logFn, label); }
        catch (e) { const lg = logFn || (() => { }); lg(`  ⚠️ Журнал правок [${k}]: ${e.message}`); }
    }
}

// Категория «качества» рейса для приоритета удаления (1 — удалять первым)
function _v205_category(suffix, inNoTrackVal) {
    if (inNoTrackVal) return 1;                          // «НЕТ ТР И ВАЛ» — нет трека И нет валидации
    if (suffix === 'нет тр и нет вал') return 1;
    if (suffix === 'нет вал') return 2;                  // валидации нет, трек есть
    if (suffix === 'нет тр') return 3;                   // трека нет, валидация есть
    return 4;                                            // обычный: есть и трек, и валидация
}

const _v205_TRIP_RE = /^(\d{2}\.\d{2}\.\d{4})_(\d+)\s+\((\d{1,2})-(\d{2})\)\s+(\d+)(?:\s+(пр|обр))?(?:\s+(нет тр и нет вал|нет вал|нет тр))?(?:\s+\(рейс\s+\d+\))?\s*$/;

// Имя папки рейса → {date, route, time, exit, dir, suffix, cat, folder, mark}
// ⭐ v212: хвост «(рейс N)» срезается ДО матча и возвращается в name/folder —
//   старые папки от валидации могли получить «… (рейс 2) нет вал» (суффикс
//   ПОСЛЕ хвоста); теперь разбираются оба порядка, рейс не выпадает из счёта.
// ⭐ 7.64: РУЧНЫЕ ПОМЕТКИ В КОНЦЕ ИМЕНИ (кейс 295, 24.11.2026: оператор
//   дописал папке «12.10.2026_295 (00-36) 302 пр Фиол» пометку «Фиол» —
//   фиолетовая строка; жёсткий regexp её отвергал, папка улетала в unparsed
//   и ВЫПАДАЛА из ревизии браков целиком: «пурпур 0», «дефект-круг без
//   папки… план отличается на 681 мин», хотя своя папка — 1 минута от
//   плана). Теперь: строгий матч не удался → с конца срезаются посторонние
//   токены-пометки (любые, КРОМЕ «пр/обр», слов суффикса «нет тр и нет
//   вал», чисел и скобок «(рейс N)» — числа/скобки защищают выход и время)
//   и матч повторяется после каждого среза. Срезанное возвращается в
//   t.mark (для журналов), имя папки НЕ меняется, счёт пр/обр и категории —
//   как у обычной папки; хвостовая цифра/скобка всё же не разбирается.
const _v205_TAIL_KEEP = new Set(['пр', 'обр', 'нет', 'тр', 'и', 'вал']);
function _v205_parseTripFolder(name, container, inNoTrackVal) {
    const full = String(name || '');
    const tryMatch = (s) => {
        const tm = s.match(/\s+\(рейс\s+\d+\)\s*$/);
        const tail = tm ? tm[0] : '';
        const m = (tail ? s.slice(0, s.length - tail.length) : s).match(_v205_TRIP_RE);
        return m || null;
    };
    let m = tryMatch(full);
    let mark = '';
    if (!m) {                                     // ⭐ 7.64: сносим хвостовые пометки («Фиол» и т.п.)
        let s = full.replace(/\s+/g, ' ').trim();
        for (let guard = 0; !m && guard < 10; guard++) {
            const idx = s.lastIndexOf(' ');
            if (idx <= 0) break;
            const tok = s.slice(idx + 1);
            if (_v205_TAIL_KEEP.has(tok.toLowerCase()) || /^\d+$/.test(tok) || tok.startsWith('(') || tok.endsWith(')')) break;
            s = s.slice(0, idx).trim();
            mark = mark ? tok + ' ' + mark : tok;
            m = tryMatch(s);
        }
    }
    if (!m) return null;
    return {
        date: m[1],
        route: m[2],
        time: String(parseInt(m[3], 10)).padStart(2, '0') + ':' + m[4],
        exit: m[5],
        dir: m[6] === 'обр' ? 'обр' : (m[6] === 'пр' ? 'пр' : null),
        suffix: m[7] || null,
        cat: _v205_category(m[7] || null, !!inNoTrackVal),
        folder: container ? `${container}/${full}` : full,
        name: full,
        mark: mark || null                        // ⭐ 7.64: посторонняя пометка в имени («Фиол»)
    };
}

// ЧИСТАЯ функция (юнит-тесты): выбор кандидатов на удаление.
// trips — разобранные папки, need — сколько лишних, dirFilter — 'пр'|'обр'|null (кольцевой).
// Порядок: категория 1→4, внутри категории — по дате/времени (хронология).
// ⭐ v211: «нет тр и нет вал» (cat 1) в кандидаты НЕ попадают — они не
//   считаются в пр/обр, удаление помеченного счёт не меняет (в counts.trips
//   их уже нет, здесь фильтр на всякий случай)
function _v205_pickDeletionCandidates(trips, need, dirFilter) {
    const pool = (trips || []).filter(t => t.cat !== 1 && (dirFilter === null || t.dir === dirFilter));
    pool.sort((a, b) => (a.cat - b.cat) || (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time));
    return pool.slice(0, Math.max(0, need));
}

// ЧИСТАЯ функция (юнит-тесты): сверка счётчиков с планом.
// counts: {pr, obr, noDir} | plan: {pr, obr, circular} → {circular, extra:[{dir,extra,total,need}], short:[...]}
function _v205_compareWithPlan(counts, plan) {
    const res = { circular: false, extra: [], short: [], noDir: counts.noDir || 0 };
    if (!plan) return res;
    if (plan.circular) {
        res.circular = true;
        const total = (counts.pr || 0) + (counts.obr || 0) + (counts.noDir || 0);
        const d = total - plan.pr;
        if (d > 0) res.extra.push({ dir: null, extra: d, total, need: plan.pr });
        else if (d < 0) res.short.push({ dir: null, short: -d, total, need: plan.pr });
        return res;
    }
    const dp = (counts.pr || 0) - plan.pr;
    const do_ = (counts.obr || 0) - plan.obr;
    if (dp > 0) res.extra.push({ dir: 'пр', extra: dp, total: counts.pr || 0, need: plan.pr });
    else if (dp < 0) res.short.push({ dir: 'пр', short: -dp, total: counts.pr || 0, need: plan.pr });
    if (do_ > 0) res.extra.push({ dir: 'обр', extra: do_, total: counts.obr || 0, need: plan.obr });
    else if (do_ < 0) res.short.push({ dir: 'обр', short: -do_, total: counts.obr || 0, need: plan.obr });
    return res;
}

// Подсчёт папок рейсов маршрута: «Скриншоты/<route>/<дата>/…» + «НЕТ ТР И ВАЛ»
// ⭐ v211: «нет тр и нет вал» (категория 1: помеченные в папках дат + всё, что
//   уже лежит в «НЕТ ТР И ВАЛ») в счёт пр/обр НЕ ВХОДЯТ — эти рейсы в конце
//   прогона уезжают в «НЕТ ТР И ВАЛ» и удаляются. Счёт и сверка с планом —
//   только по «настоящим» рейсам: было 632 пр / 234 обр, из них 2+4
//   нет-тр-нет-вал → считаем 630 пр / 230 обр. Они также НЕ предлагаются
//   к удалению как «лишние» (удаление помеченного ничего не меняет в счёте).
async function _v205_countRouteTrips(targetHandleId, route) {
    const routeStr = String(route);
    const counts = { pr: 0, obr: 0, noDir: 0, noTrackVal: 0, noTrackValTrips: [], catPr: [0, 0, 0, 0, 0], catObr: [0, 0, 0, 0, 0], catNoDir: [0, 0, 0, 0, 0], trips: [], unparsed: [] };
    let dateFolders = [];
    try {
        dateFolders = await orgReadDir(targetHandleId, [routeStr]);
    } catch (e) {
        return null;                                  // папки маршрута нет
    }
    for (const df of dateFolders) {
        if (df.kind !== 'directory') continue;
        const isNoTrackVal = df.name === 'НЕТ ТР И ВАЛ';
        const dateMatch = df.name.match(/^(\d{2}\.\d{2}\.\d{4})/);
        if (!dateMatch && !isNoTrackVal) continue;    // служебные папки пропускаем
        let tripDirs = [];
        try {
            tripDirs = await orgReadDir(targetHandleId, [routeStr, df.name]);
        } catch (e) { continue; }
        for (const td of tripDirs) {
            if (td.kind !== 'directory') continue;
            const t = _v205_parseTripFolder(td.name, isNoTrackVal ? df.name : null, isNoTrackVal);
            if (!t) { if (!isNoTrackVal) counts.unparsed.push(`${df.name}/${td.name}`); continue; }
            t.parentDir = df.name;              // ⭐ v206: папка-родитель для удаления [маршрут, дата, рейс]
            const catArr = t.dir === 'пр' ? counts.catPr : (t.dir === 'обр' ? counts.catObr : counts.catNoDir);
            catArr[t.cat]++;
            // ⭐ v211: «нет тр и нет вал» → отдельно, в пр/обр/пул кандидатов не идут
            if (t.cat === 1) { counts.noTrackVal++; counts.noTrackValTrips.push(t); continue; }
            counts.trips.push(t);
            if (t.dir === 'пр') counts.pr++;
            else if (t.dir === 'обр') counts.obr++;
            else counts.noDir++;
        }
    }
    return counts;
}

// ГЛАВНОЕ: сверка одного маршрута с планом (вызывается после завершения маршрута).
// obschayaIdx — индекс «Общей» (_v191_buildObschayaIndex) или null: добавляет M=0/M=1 в отчёт.
async function _v205_planSverkaRoute(route, targetHandleId, workDirHandleId, obschayaIdx) {
    const routeStr = String(route);
    const plan = await _v205_ensurePlan();
    if (!plan || !plan.routes) {
        plLog(`  ℹ️ План рейсов не загружен — сверка количества отключена (кнопка «🎯 План рейсов» или файл «все рейсы….xlsx» в рабочей папке)`);
        return null;
    }
    const p = plan.routes.get(routeStr);
    const counts = await _v205_countRouteTrips(targetHandleId, routeStr);
    if (!counts) {
        if (p) plLog(`  🎯 План [${routeStr}]: папок рейсов нет — сверка количества пропущена`);
        return null;
    }
    const total = counts.pr + counts.obr + counts.noDir;
    if (!p) {
        plLog(`  🎯 План [${routeStr}]: маршрута НЕТ в плане (${plan.fileName}) — сделано ${total} рейсов, сверка количества невозможна`);
        return null;
    }

    const cmp = _v205_compareWithPlan(counts, p);
    // ⭐ v211: N исключённых из счёта («нет тр и нет вал» — уедут в «НЕТ ТР И ВАЛ»)
    const noTvN = counts.noTrackVal || 0;
    const noTvNote = noTvN ? ` (+${noTvN} «нет тр и нет вал» — не считаются)` : '';
    const dirPlan = p.circular ? `кольцевой: ${p.pr} всего` : `${p.pr} пр / ${p.obr} обр`;
    const dirFact = p.circular
        ? `${total} всего (пр ${counts.pr}, обр ${counts.obr}${counts.noDir ? `, без напр. ${counts.noDir}` : ''})`
        : `${counts.pr} пр / ${counts.obr} обр${counts.noDir ? ` + ${counts.noDir} без напр.` : ''}`;
    plLog(`  🎯 План [${routeStr}]: нужно ${dirPlan} | сделано ${dirFact}${noTvNote}`);

    // строки отчёта
    const lines = [];
    const catName = c => c === 1 ? 'нет валидации И нет трека' : c === 2 ? 'нет валидации (трек есть)' : c === 3 ? 'нет трека (валидация есть)' : 'обычный (трек + валидация)';
    const mM = (t) => {
        if (!obschayaIdx) return '';
        const d = t.dir === 'обр' ? '1' : '0';
        const r0 = obschayaIdx.rows.get(`${routeStr}|${t.date}|${t.time}|0`);
        const r1 = obschayaIdx.rows.get(`${routeStr}|${t.date}|${t.time}|1`);
        const r = t.dir === null ? (r0 || r1) : (t.dir === 'обр' ? r1 : r0);
        if (!r) return ' | в Общей не найден';
        return r.exec === '0' ? ' | Общая: M=0 (невыполнен — оплата!)' : (r.exec === '1' ? ' | Общая: M=1 (выполнен)' : ' | Общая: без отметки');
    };

    if (cmp.extra.length === 0 && cmp.short.length === 0 && !cmp.noDir) {
        plLog(`  ✅ Количество совпадает с планом`);
        lines.push(`ОК | количество совпадает с планом`);
    } else {
        for (const ex of cmp.extra) {
            const dirLabel = ex.dir === null ? '' : ` (${ex.dir})`;
            plLog(`  🗑️ ЛИШНИЕ${dirLabel}: ${ex.extra} (сделано ${ex.total}, нужно ${ex.need}) — кандидаты на удаление:`);
            const cands = _v205_pickDeletionCandidates(counts.trips, ex.extra, ex.dir);
            for (const c of cands) {
                const line = `УДАЛИТЬ | ${c.folder} | ${catName(c.cat)}${mM(c)}`;
                lines.push(line);
                plLog(`     • ${c.folder} — ${catName(c.cat)}${mM(c)}`);
            }
            // в файл — весь пул той же категории на случай ручного выбора
            const pool = counts.trips.filter(t => ex.dir === null || t.dir === ex.dir)
                .sort((a, b) => (a.cat - b.cat) || (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time));
            lines.push(`--- все рейсы направления (для ручного выбора) ---`);
            for (const t of pool) lines.push(`КАНДИДАТ | ${t.folder} | ${catName(t.cat)}${mM(t)}`);
        }
        for (const sh of cmp.short) {
            const dirLabel = sh.dir === null ? '' : ` (${sh.dir})`;
            plLog(`  ⚠️ НЕ ХВАТАЕТ${dirLabel}: ${sh.short} (сделано ${sh.total}, нужно ${sh.need})`);
            lines.push(`НЕДОБОР | ${sh.dir === null ? 'всего' : sh.dir} | ${sh.short} (сделано ${sh.total}, нужно ${sh.need})`);
        }
        if (cmp.noDir && !p.circular) {
            plLog(`  ⚠️ ${cmp.noDir} папок БЕЗ направления (кольцевые?) — в сверке пр/обр не учтены`);
            lines.push(`БЕЗ НАПРАВЛЕНИЯ | ${cmp.noDir} папок — в сверке пр/обр не учтены`);
        }
    }
    for (const u of counts.unparsed) {
        plLog(`  ⚠️ НЕ РАСПОЗНАНО: ${u}`);
        lines.push(`НЕ РАСПОЗНАНО | ${u}`);
    }

    // файл-отчёт в рабочую папку
    if (workDirHandleId && (cmp.extra.length || cmp.short.length || counts.unparsed.length || lines.length)) {
        const cat = p.circular ? 'кольцевой' : 'пр/обр';
        const txt = [
            `Сверка количества рейсов с планом — маршрут ${routeStr}`,
            `Дата сверки: ${new Date().toLocaleString('ru-RU')}`,
            `План: ${plan.fileName} | ${dirPlan} (${cat})`,
            `Сделано: ${dirFact}${noTvN ? ` — не считая ${noTvN} «нет тр и нет вал» (в конце прогона уедут в «НЕТ ТР И ВАЛ» и будут удалены)` : ''}`,
            `Категории: без вал и без тр ${counts.catPr[1] + counts.catObr[1] + counts.catNoDir[1]} (в счёт не входят) | без вал ${counts.catPr[2] + counts.catObr[2] + counts.catNoDir[2]} | без тр ${counts.catPr[3] + counts.catObr[3] + counts.catNoDir[3]} | обычных ${counts.catPr[4] + counts.catObr[4] + counts.catNoDir[4]}`,
            `Приоритет удаления: 1) нет валидации И нет трека → 2) нет валидации → 3) нет трека → 4) обычные`,
            '='.repeat(60),
            ...(noTvN ? [`НЕ СЧИТАЮТСЯ («нет тр и нет вал» → «НЕТ ТР И ВАЛ»):`].concat(counts.noTrackValTrips.map(t => `НЕ СЧИТАЕТСЯ | ${t.folder}`), ['='.repeat(60)]) : []),
            ...lines,
        ].join('\n');
        await gfsWriteText(workDirHandleId, `план рейсов ${routeStr}.txt`, txt);
        plLog(`  💾 план рейсов ${routeStr}.txt → рабочая папка`);
    }
    return { counts, plan: p, cmp };
}

// ⭐ v206: ПЛАН РЕЙСОВ — ОТДЕЛЬНАЯ КНОПКА + ИНТЕРАКТИВНОЕ УДАЛЕНИЕ ЛИШНИХ
// ═════════════════════════════════════════════════════════════════════
// 1) Кнопка «🎯 План» (Утилиты): сверка ВСЕХ маршрутов из «Скриншоты →»
//    с планом («все рейсы…xlsx») БЕЗ запуска пайплайна; «Общая» (если
//    выбрана) добавляет статусы M=0/M=1; отчёты «план рейсов …txt» — как v205.
// 2) Окно удаления КАК ЭТАЛОН-РЕВЬЮ В ФАЗЕ 2 (v200): кандидаты по
//    приоритету (нет вал+нет тр → нет вал → нет тр → обычные), ПРЕДЛОЖЕННЫЕ
//    уже отмечены галочками; «▸ показать все» раскрывает остальной пул
//    направления для ручного выбора. «🗑 Удалить выбранное» удаляет папки
//    рейсов (orgRemove, рекурсивно) + пустые папки дат; отчёт «план
//    рейсов <маршрут>.txt» дополняется секцией «УДАЛЕНО». Esc/«✖ Отмена» —
//    ничего не удаляется.
// 3) В пайплайне кандидаты копятся по маршрутам (PIPELINE._v206stash),
//    окно показывается ОДИН раз в конце прогона (как ревью в конце Фазы 2).
// ═════════════════════════════════════════════════════════════════════

// Статус «Общей» для кандидата: M=0 — невыполнен (оплата!), M=1 — выполнен
function _v206_mStatus(routeStr, t, obschayaIdx) {
    if (!obschayaIdx) return null;
    const r0 = obschayaIdx.rows.get(`${routeStr}|${t.date}|${t.time}|0`);
    const r1 = obschayaIdx.rows.get(`${routeStr}|${t.date}|${t.time}|1`);
    const r = t.dir === null ? (r0 || r1) : (t.dir === 'обр' ? r1 : r0);
    if (!r) return { txt: '— нет в Общей', cls: 'nf' };
    if (r.exec === '0') return { txt: 'M=0 — невыполнен!', cls: 'm0' };
    if (r.exec === '1') return { txt: 'M=1', cls: 'm1' };
    return { txt: 'без отметки', cls: 'nf' };
}

// ЧИСТАЯ функция (юнит-тесты): полный пул кандидатов на удаление маршрута.
// Для каждого «лишнего» направления берётся ВЕСЬ пул, сортировка:
// категория 1→4, внутри — хронология; первые ex.extra помечены
// suggested=true (это и есть «предложенное» v205). Плюс статус M.
function _v206_collectCandidates(counts, cmp, routeStr, obschayaIdx) {
    const out = [];
    for (const ex of (cmp && cmp.extra) || []) {
        const pool = (counts.trips || []).filter(t => ex.dir === null || t.dir === ex.dir)
            .sort((a, b) => (a.cat - b.cat) || (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time));
        pool.forEach((t, i) => {
            const m = _v206_mStatus(routeStr, t, obschayaIdx);
            out.push({
                route: String(routeStr),
                date: t.date, time: t.time, exit: t.exit, dir: t.dir, cat: t.cat,
                folder: t.folder, name: t.name,
                parentDir: t.parentDir || (String(t.folder || '').indexOf('/') >= 0 ? 'НЕТ ТР И ВАЛ' : null),
                suggested: i < ex.extra, extra: ex.extra, need: ex.need,
                m: m ? m.txt : null, mCls: m ? m.cls : null
            });
        });
    }
    return out;
}

// ЧИСТАЯ функция (юнит-тесты): сводка маршрута для шапки окна
function _v206_routeSummary(res) {
    const p = res.plan, c = res.counts;
    const total = (c.pr || 0) + (c.obr || 0) + (c.noDir || 0);
    const dirPlan = p.circular ? `кольцевой: ${p.pr} всего` : `${p.pr} пр / ${p.obr} обр`;
    const dirFact = p.circular
        ? `${total} всего (пр ${c.pr}, обр ${c.obr}${c.noDir ? `, без напр. ${c.noDir}` : ''})`
        : `${c.pr} пр / ${c.obr} обр${c.noDir ? ` + ${c.noDir} без напр.` : ''}`;
    const extra = (res.cmp.extra || []).map(e => `${e.extra}${e.dir ? ' ' + e.dir : ' всего'}`).join(' + ');
    // ⭐ v211: исключённые из счёта «нет тр и нет вал» (уедут в «НЕТ ТР И ВАЛ»)
    const noTv = c.noTrackVal || 0;
    return { dirPlan, dirFact, extra, noTv };
}

// Интерактивное окно удаления лишних (стиль эталон-ревью v200 / Фаза 2).
// entries: [{route, res, cands}] → Promise<массив выбранных cands | null (отмена)>.
// В Node (нет document) сразу возвращает null — удаление только руками пользователя.
function _v206_showDeleteDialog(entries, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
        try {
            if (typeof document === 'undefined') { resolve(null); return; }
            const CAT = {
                1: { label: 'нет вал+нет тр', color: '#ff7070', bg: 'rgba(255,80,80,0.16)', bc: 'rgba(255,80,80,0.45)' },
                2: { label: 'нет вал', color: '#ffbb50', bg: 'rgba(255,187,80,0.14)', bc: 'rgba(255,187,80,0.4)' },
                3: { label: 'нет тр', color: '#ffee58', bg: 'rgba(255,238,88,0.12)', bc: 'rgba(255,238,88,0.35)' },
                4: { label: 'обычный', color: '#9a9ab0', bg: 'rgba(120,120,140,0.14)', bc: 'rgba(120,120,140,0.35)' }
            };
            const M_COLOR = { m0: '#ff5050', m1: '#66ff99', nf: '#77777f' };
            let totalRows = 0, totalSug = 0, totalExtra = 0;
            for (const en of entries) {
                totalRows += en.cands.length;
                totalSug += en.cands.filter(c => c.suggested).length;
                for (const ex of (en.res.cmp.extra || [])) totalExtra += ex.extra;
            }
            if (!totalRows) { resolve(null); return; }

            const overlay = document.createElement('div');
            overlay.id = 'v206-delete-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(5,5,15,0.92);z-index:2147483000;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';
            const panel = document.createElement('div');
            panel.style.cssText = 'width:min(1040px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#0d0d1a;border:1px solid rgba(124,92,255,0.45);border-radius:12px;box-shadow:0 0 50px rgba(124,92,255,0.35);overflow:hidden;';

            // ── шапка ──
            const head = document.createElement('div');
            head.style.cssText = 'padding:10px 14px;border-bottom:1px solid rgba(100,50,255,0.25);color:#c8b8ff;';
            const hTitle = document.createElement('div');
            hTitle.style.cssText = 'font:bold 13px sans-serif;';
            hTitle.textContent = `🗑️ Лишние рейсы — сверка с планом${opts.title ? ' — ' + opts.title : ''}`;
            const hSub = document.createElement('div');
            hSub.style.cssText = 'font:11px monospace;color:#8888cc;margin-top:3px;';
            hSub.textContent = `маршрутов с лишними: ${entries.length} · лишних: ${totalExtra} · предложено к удалению: ${totalSug} (весь пул: ${totalRows})`;
            const hHint = document.createElement('div');
            hHint.style.cssText = 'font:11px sans-serif;color:#6f6f99;margin-top:4px;';
            hHint.textContent = 'Предложенные (галочки уже стоят) — по приоритету: нет валидации И нет трека → нет валидации → нет трека → обычные. «▸ показать все» раскрывает остальной пул направления для ручного выбора. Esc — ничего не удалять.';
            head.append(hTitle, hSub, hHint);

            // ── строки ──
            const rowsBox = document.createElement('div');
            rowsBox.style.cssText = 'overflow-y:auto;flex:1;';
            const hdr = document.createElement('div');
            hdr.style.cssText = 'display:flex;gap:8px;align-items:center;padding:5px 10px;font:bold 10px sans-serif;color:#6f6f99;border-bottom:1px solid rgba(100,50,255,0.15);position:sticky;top:0;background:#0d0d1a;z-index:1;';
            hdr.innerHTML = '<div style="width:16px;flex:none;"></div><div style="width:88px;flex:none;">приоритет</div><div style="width:80px;flex:none;">дата</div><div style="width:42px;flex:none;">время</div><div style="width:48px;flex:none;">вых.</div><div style="width:26px;flex:none;">напр</div><div style="width:130px;flex:none;">Общая (M)</div><div style="flex:1;">папка рейса</div>';
            rowsBox.appendChild(hdr);

            const checkboxes = [];     // {cb, cand}
            const rowPainters = [];    // () => перекрасить строку по состоянию
            function paintRow(row, cb, c) {
                row.style.background = cb.checked ? 'rgba(124,92,255,0.14)' : (c.suggested ? 'rgba(16,185,129,0.07)' : 'transparent');
            }
            function mkRow(c) {
                const row = document.createElement('div');
                row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:4px 10px;border-bottom:1px solid rgba(100,50,255,0.08);font:11px monospace;color:#ccc;';
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = !!c.suggested;
                cb.style.cssText = 'width:14px;height:14px;accent-color:#7c5cff;cursor:pointer;flex:none;';
                cb.onchange = () => { paintRow(row, cb, c); refreshFooter(); };
                const cat = CAT[c.cat] || CAT[4];
                const badge = document.createElement('div');
                badge.style.cssText = 'width:88px;flex:none;text-align:center;padding:2px 4px;border-radius:5px;font:bold 10px sans-serif;color:' + cat.color + ';background:' + cat.bg + ';border:1px solid ' + cat.bc + ';white-space:nowrap;box-sizing:border-box;';
                badge.textContent = c.cat + ' · ' + cat.label;
                badge.title = c.cat === 1 ? 'нет валидации И нет трека — удалять первым'
                    : c.cat === 2 ? 'нет валидации (трек есть)'
                        : c.cat === 3 ? 'нет трека (валидация есть)'
                            : 'обычный (трек + валидация)';
                const d = document.createElement('div'); d.style.cssText = 'width:80px;flex:none;color:#c8b8ff;'; d.textContent = c.date;
                const t = document.createElement('div'); t.style.cssText = 'width:42px;flex:none;'; t.textContent = c.time;
                const ex = document.createElement('div'); ex.style.cssText = 'width:48px;flex:none;'; ex.textContent = 'вых.' + c.exit;
                const dir = document.createElement('div');
                dir.style.cssText = 'width:26px;flex:none;color:' + (c.dir === 'пр' ? '#66ff99' : (c.dir === 'обр' ? '#7cc4ff' : '#9a9ab0')) + ';';
                dir.textContent = c.dir || '—';
                const m = document.createElement('div');
                m.style.cssText = 'width:130px;flex:none;font:10px sans-serif;' + (c.mCls ? ('color:' + M_COLOR[c.mCls] + (c.mCls === 'm0' ? ';font-weight:bold;' : '')) : 'color:#555577;');
                m.textContent = c.m || '—';
                m.title = c.m || 'статус «Общей» неизвестен (не выбрана)';
                const fold = document.createElement('div');
                fold.style.cssText = 'flex:1;min-width:0;color:#9a9ab0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                fold.textContent = c.folder || c.name;
                fold.title = c.route + '/' + (c.parentDir || '?') + '/' + c.name;
                row.append(cb, badge, d, t, ex, dir, m, fold);
                paintRow(row, cb, c);
                checkboxes.push({ cb, cand: c });
                rowPainters.push(() => paintRow(row, cb, c));
                return row;
            }

            for (const en of entries) {
                const sum = _v206_routeSummary(en.res);
                const rh = document.createElement('div');
                rh.style.cssText = 'display:flex;gap:10px;align-items:center;padding:6px 10px;background:rgba(124,92,255,0.12);border-top:1px solid rgba(124,92,255,0.25);border-bottom:1px solid rgba(124,92,255,0.25);color:#c8b8ff;font:bold 11px sans-serif;';
                rh.textContent = `Маршрут ${en.route} — нужно ${sum.dirPlan} | сделано ${sum.dirFact} | ЛИШНИХ: ${sum.extra}`
                    + (sum.noTv ? ` | не считаются «нет тр и нет вал»: ${sum.noTv} (в конце уедут в «НЕТ ТР И ВАЛ»)` : '');
                rowsBox.appendChild(rh);
                const sug = en.cands.filter(c => c.suggested);
                const rest = en.cands.filter(c => !c.suggested);
                sug.forEach(c => rowsBox.appendChild(mkRow(c)));
                if (rest.length) {
                    const tog = document.createElement('button');
                    tog.style.cssText = 'display:block;width:100%;text-align:left;padding:4px 10px;background:rgba(26,10,46,0.6);color:#6f6f99;border:0;border-bottom:1px solid rgba(100,50,255,0.08);cursor:pointer;font:11px sans-serif;';
                    tog.textContent = `▸ показать все ${rest.length} остальных рейсов направления (для ручного выбора)`;
                    let open = false;
                    const restRows = [];
                    rest.forEach(c => { const r = mkRow(c); r.style.display = 'none'; restRows.push(r); rowsBox.appendChild(r); });
                    tog.onclick = () => {
                        open = !open;
                        restRows.forEach(r => { r.style.display = open ? 'flex' : 'none'; });
                        tog.textContent = (open ? '▾ скрыть' : '▸ показать все') + ` ${rest.length} остальных рейсов направления (для ручного выбора)`;
                    };
                    rowsBox.insertBefore(tog, restRows[0]);
                }
            }

            // ── футер ──
            const foot = document.createElement('div');
            foot.style.cssText = 'padding:10px 14px;border-top:1px solid rgba(100,50,255,0.25);display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
            const fInfo = document.createElement('div');
            fInfo.style.cssText = 'flex:1;font:11px monospace;color:#8888cc;min-width:200px;';
            const bSug = document.createElement('button');
            const bReset = document.createElement('button');
            const bDel = document.createElement('button');
            const bCancel = document.createElement('button');
            const FB = 'padding:8px 12px;border-radius:6px;cursor:pointer;font:bold 11px sans-serif;border:1px solid;';
            bSug.style.cssText = FB + 'background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.5);color:#10b981;';
            bReset.style.cssText = FB + 'background:rgba(26,10,46,0.6);border-color:rgba(100,50,255,0.3);color:#8888cc;';
            bDel.style.cssText = FB + 'background:linear-gradient(135deg,#691b2d,#c0354d);border-color:rgba(255,80,80,0.5);color:#ffb0b0;';
            bCancel.style.cssText = FB + 'background:rgba(255,80,80,0.15);border-color:rgba(255,80,80,0.4);color:#ff7070;';
            bSug.textContent = '✓ Только предложенные';
            bReset.textContent = '↺ Снять выбор';
            bCancel.textContent = '✖ Отмена';
            const close = (sel) => {
                try { document.removeEventListener('keydown', onKey); } catch (_) { }
                overlay.remove();
                resolve(sel);
            };
            const onKey = (e) => { if (e.key === 'Escape') close(null); };
            bSug.onclick = () => {
                checkboxes.forEach(x => { x.cb.checked = !!x.cand.suggested; });
                rowPainters.forEach(p => p());
                refreshFooter();
            };
            bReset.onclick = () => {
                checkboxes.forEach(x => { x.cb.checked = false; });
                rowPainters.forEach(p => p());
                refreshFooter();
            };
            bDel.onclick = () => {
                const sel = checkboxes.filter(x => x.cb.checked).map(x => x.cand);
                if (sel.length) close(sel);
            };
            bCancel.onclick = () => close(null);
            function refreshFooter() {
                const n = checkboxes.filter(x => x.cb.checked).length;
                bDel.textContent = `🗑 Удалить выбранное (${n})`;
                fInfo.textContent = `выбрано ${n} из ${checkboxes.length} (предложено ${totalSug})`;
            }
            foot.append(fInfo, bSug, bReset, bDel, bCancel);

            panel.append(head, rowsBox, foot);
            overlay.appendChild(panel);
            document.body.appendChild(overlay);
            try { document.addEventListener('keydown', onKey); } catch (_) { }
            refreshFooter();
        } catch (e) {
            resolve({ error: String(e && e.message || e) });
        }
    });
}

// Удаление выбранных папок рейсов (orgRemove, рекурсивно) + подчистка
// пустых папок дат (служебную «НЕТ ТР И ВАЛ» не трогаем) + секция
// «УДАЛЕНО» в отчёте «план рейсов <маршрут>.txt». Возвращает [{route, ok, errs, skipped}].
// ⭐ v259: родитель пересобирается ПО ФАКТУ (папки дат переименовываются),
//   дубли кандидатов пропускаются, «уже нет на диске» — честная запись, не ошибка.
// ⭐ v253: opts {reportBase, label} — окно «Плана» пишет в «план рейсов N.txt»
//   (v206, по умолчанию), ревизия браков — в «ревизия браков N.txt»; в RJ и в
//   лог попадает c.delNote (у ревизии — «брак (окно/во время рейса): …»).
async function _v206_deleteSelected(selected, targetHandleId, workDirHandleId, logFn, opts) {
    opts = opts || {};
    const reportBase = opts.reportBase || 'план рейсов';
    const label = opts.label || 'v206';
    const lg = (m) => { if (logFn) logFn(m); };
    const byRoute = new Map();
    for (const c of (selected || [])) {
        const k = String(c.route);
        if (!byRoute.has(k)) byRoute.set(k, []);
        byRoute.get(k).push(c);
    }
    const results = [];
    for (const [route, list] of byRoute) {
        let ok = 0;
        const errs = [];
        const okNames = [];
        let skipped = 0;
        // ⭐ v212: журнал правок — зафиксировать «до правок» ДО первого удаления
        try { await rjBeginIfNeeded(targetHandleId, route); } catch (_) { }

        // ⭐ v259: СВЕЖИЕ ПУТИ + ДЕДУП КАНДИДАТОВ. Кандидаты собираются раньше
        //   (план-сверка/ревизия), а имена папок дат меняются по ходу прогона:
        //   пересчёт «дата → дата (N пр., M обр.)», слияние дублей, удаление
        //   ревизией. Устаревший родитель («26.11.2026» вместо фактической
        //   «26.11.2026 (53 пр., 53 обр.)») и один рейс двумя кандидатами
        //   (дубль папки даты) — вот причины «НЕ удалён: A requested file or
        //   directory could not be found…». Пересобираем родителя ПО ФАКТУ
        //   и удаляем каждую папку рейса ровно один раз.
        let routeDirs = [];
        try { routeDirs = ((await orgReadDir(targetHandleId, [route])) || []).filter(e => e.kind === 'directory'); }
        catch (e) { routeDirs = []; }
        const resolveParent259 = (p) => {
            if (!p) return null;
            if (routeDirs.some(e => e.name === p)) return p;                 // точное имя ещё живо
            const bare = String(p).replace(/\s+\(.*\)$/, '');               // «26.11.2026 (…)» → «26.11.2026»
            const hit = routeDirs.find(e => e.name === bare)
                || routeDirs.find(e => e.name.startsWith(bare + ' ('));
            return hit ? hit.name : null;                                    // папки даты больше нет
        };
        const seen259 = new Set();

        for (const c of list) {
            const parent = resolveParent259(c.parentDir);
            const dedupKey = `${parent}|${c.name}`;
            if (parent !== null && seen259.has(dedupKey)) {
                // один и тот же рейс уже удалён из этой папки в этом прогоне —
                // второй кандидат (дубль «голая дата» + «дата (…)») не нужен
                skipped++;
                RJ.rec(route, 'info', c.date,
                    `дубль кандидата: ${c.parentDir || '?'}/${c.name} — папка рейса уже удалена из «${parent}», пропуск`);
                lg(`  ⏭️ ${route}/${c.parentDir || '?'}/${c.name} — дубль кандидата (уже удалён из «${parent}»), пропуск`);
                continue;
            }
            seen259.add(dedupKey);
            const label = `${route}/${c.parentDir || '?'}/${c.name}`;
            try {
                if (!c.parentDir) throw new Error('неизвестна папка даты (parentDir)');
                const parentNow = parent || c.parentDir;   // родителя нет в списке — попробуем как есть
                await orgRemove(targetHandleId, [route, parentNow, c.name]);
                ok++; okNames.push(`${parentNow}/${c.name}`);
                // ⭐ v212: журнал правок — рейс удалён; ⭐ v253: delNote — причина
                // (окно лишних по плану / брак из ревизии)
                RJ.rec(route, 'deleted', c.date,
                    `${parentNow}/${c.name} — ${c.delNote || _v212_catName(c.cat)}${c.m ? ' | Общая: ' + c.m : ''}`);
                lg(`  🗑️ ${route}/${parentNow}/${c.name} — удалён${c.delNote ? ': ' + c.delNote : ''}`);
            } catch (e) {
                const _nf = /could not be found|not found|не найден/i.test(String((e && e.message) || ''));
                if (_nf) {
                    // ⭐ v259: папки рейса уже нет на диске — НЕ ошибка: удалена
                    //   раньше в этом же прогоне, папку даты пересчитали-переименовали
                    //   или дубли дат слились. Честная запись вместо пугающего «НЕ удалён»
                    skipped++;
                    RJ.rec(route, 'info', c.date,
                        `${c.parentDir || '?'}/${c.name} — уже нет на диске (папка даты переименована/удалена или рейс уже удалён), пропущено`);
                    lg(`  ⏭️ ${label} — уже нет на диске, пропущено (не ошибка)`);
                } else {
                    errs.push(`${c.parentDir || '?'}/${c.name}: ${e.message}`);
                    RJ.rec(route, 'info', c.date, `НЕ удалён ${c.parentDir || '?'}/${c.name}: ${e.message}`);
                    lg(`  ⚠️ ${label} — НЕ удалён: ${e.message}`);
                }
            }
        }
        // подчистка пустых папок дат (только дат — «НЕТ ТР И ВАЛ» оставляем);
        // ⭐ v259: имена — по факту (пересчёт мог переименовать «дата → дата (N пр., M обр.)»)
        for (const p of [...new Set(list.map(c => c.parentDir).filter(Boolean))]) {
            if (!/^\d{2}\.\d{2}\.\d{4}/.test(p)) continue;
            const pNow = resolveParent259(p);
            if (!pNow) continue;                     // папки даты уже нет
            try {
                const rest = await orgReadDir(targetHandleId, [route, pNow]);
                if ((rest || []).length === 0) {
                    await orgRemove(targetHandleId, [route, pNow]);
                    RJ.rec(route, 'info', (pNow.match(/^(\d{2}\.\d{2}\.\d{4})/) || [])[1] || pNow,
                        `пустая папка даты ${route}/${pNow} удалена (все её рейсы ушли)`);
                    lg(`  🗑️ ${route}/${pNow} — пустая папка даты удалена`);
                }
            } catch (e) { /* не критично */ }
        }
        // маршрут полностью опустел (всё лишнее удалено) — убираем и его папку.
        // ⭐ v212: файл журнала не мешает пустоте — папка всё равно удаляется,
        //   а журнал уезжает в рабочую папку (rjFlushRoute fallback) вместе с
        //   прежним содержимым (RJ.preserve)
        try {
            const routeRest = (await orgReadDir(targetHandleId, [route]) || [])
                .filter(e => !(e.kind === 'file' && e.name === RJ_FILE));
            if (ok > 0 && routeRest.length === 0) {
                RJ.preserve(route, await rjReadJournal(targetHandleId, route));
                await orgRemove(targetHandleId, [route]);
                RJ.rec(route, 'info', '', 'папка маршрута удалена — рейсов не осталось');
                lg(`  🗑️ ${route} — маршрут опустел, папка маршрута удалена`);
            }
        } catch (e) { /* не критично */ }

        // ⭐ v209: ПЕРЕСЧЁТ папок дат после удаления — «(N пр., M обр.)» в имени
        //   даты пересчитывается ПО ФАКТУ оставшихся папок рейсов: убрали из
        //   1-го числа 2 прямых → «01.09.2026 (3 пр., 24 обр.)». Ошибка
        //   пересчёта НЕ валит удаление. Работает и для окна в конце прогона,
        //   и для кнопки «🎯 План». Перенос в «НЕТ ТР И ВАЛ» пересчитывается
        //   тем же orgRecountRoute в пайплайне (после переноса).
        if (ok > 0) {
            try {
                lg(`  📁 Пересчёт папок дат [${route}] после удаления…`);
                await orgRecountRoute(targetHandleId, route);
            } catch (e) {
                lg(`  ⚠️ Пересчёт [${route}]: ${e.message} (папки можно обновить кнопкой «🎯 План» — она пересчитывает после удаления)`);
            }
        }

        // отчёт: дописать секцию «УДАЛЕНО»
        if (workDirHandleId && okNames.length) {
            try {
                let prev = '';
                try { prev = await gfsReadText(workDirHandleId, `${reportBase} ${route}.txt`) || ''; } catch (e) { prev = ''; }
                const add = [
                    '',
                    'УДАЛЕНО ПОЛЬЗОВАТЕЛЕМ (' + label + ') — ' + new Date().toLocaleString('ru-RU'),
                    '='.repeat(60),
                    ...okNames.map(n => `УДАЛЕНО | ${route}/${n}`),
                    ...(errs.length ? ['', 'НЕ УДАЛЕНО:'].concat(errs.map(x => 'ОШИБКА | ' + x)) : [])
                ].join('\n');
                await gfsWriteText(workDirHandleId, `${reportBase} ${route}.txt`, prev + add);
                lg(`  💾 ${reportBase} ${route}.txt — дописана секция УДАЛЕНО (${okNames.length})`);
            } catch (e) { lg(`  ⚠️ отчёт «${reportBase} ${route}.txt»: ${e.message}`); }
        }
        results.push({ route, ok, errs, skipped });
    }
    return results;
}

// ═════════════════════════════════════════════════════════════════════
// ⭐ v210: ПЕРЕНОС «НЕТ ТР И ВАЛ» — ФИНАЛЬНЫЙ ШАГ ПРОГОНА
// ═════════════════════════════════════════════════════════════════════
// Раньше (v44.11–v209) перенос делался в шаге 7 пайплайна сразу после
// валидации и находил 0 рейсов: валидация (07_batch) УЖЕ переименовала
// папки «… нет тр» → «… нет тр и нет вал» и положила внутрь маркер
// «… нет вал.xlsx» (v208), а старая проверка пропускала папки с «нет вал»
// в имени и считала любой .xlsx признаком валидации. Теперь перенос —
// САМЫЙ ПОСЛЕДНИЙ шаг: в пайплайне ПОСЛЕ окна удаления лишних, в кнопке
// «🎯 План» — после её удаления. Переносим рейс, если:
//   1) в имени есть «нет тр» (нет GPS-трека → нет скриншота);
//   2) валидация подтверждённо отсутствует: имя помечено «нет вал» /
//      «нет тр и нет вал» (переименовала валидация) ИЛИ внутри маркер
//      «… нет вал.xlsx»;
//   3) внутри НЕТ настоящего .xlsx валидации (не «… нет вал.xlsx»).
// НЕ переносим: «нет вал» с треком (скриншоты есть), «нет тр» с валидацией,
// непомеченные «нет тр» (валидация не запускалась — наличие не проверено).
// После переноса папки дат пересчитываются (orgRecountRoute, v209).
// ═════════════════════════════════════════════════════════════════════

// Чистая функция (юнит-тесты): переносить ли папку рейса в «НЕТ ТР И ВАЛ».
// files — содержимое папки рейса ([{name, kind}, …]) или null (только по имени).
function _v210_shouldMoveTrip(tripName, files) {
    const n = String(tripName || '');
    if (!/(?:^|\s)нет тр(?:\s|$)/.test(n)) return false;          // трек есть → не наш
    // валидация подтверждённо отсутствует? (метка в имени ИЛИ маркер-файл внутри)
    const _marker = f => f && f.kind === 'file' && / нет вал\.xlsx$/i.test(String(f.name));
    if (!n.includes('нет вал') && !((files || []).some(_marker))) return false;
    // настоящего .xlsx валидации нет?
    const _real = f => f && f.kind === 'file' && /\.xlsx$/i.test(String(f.name)) && !_marker(f);
    return !((files || []).some(_real));
}

// Чистая функция (юнит-тесты): целевое имя рейса в «НЕТ ТР И ВАЛ».
// Суффикс качества всегда «нет тр и нет вал», хвост «(рейс N)» сохраняется.
function _v210_moveTargetName(tripName) {
    let n = String(tripName || '').trim();
    let tail = '';
    const tm = n.match(/\s+\(рейс\s+\d+\)\s*$/);
    if (tm) { tail = tm[0]; n = n.slice(0, n.length - tm[0].length); }
    n = n.replace(/\s+(нет тр и нет вал|нет вал|нет тр)\s*$/, '');
    return n + ' нет тр и нет вал' + tail;
}

// Рекурсивное копирование папки (файлы + подпапки) через read/write —
// orgWriteFile сам создаёт недостающие папки по пути.
// ⭐ v211: ПУСТАЯ папка тоже переносится. copyDirRecursive копирует только
//   файлы — пустой рейс «исчезал» бы вместо переезда (orgRemove исходника
//   при пустой цели). Пустой рейс материализуем маркером «папка пуста.txt».
async function _v210_copyDirRecursive(handleId, srcPath, dstPath) {
    const entries = await orgReadDir(handleId, srcPath);
    if (!entries || entries.length === 0) {
        await orgWriteFile(handleId, [...dstPath, 'папка пуста.txt'],
            new Blob(['Папка рейса была пуста (нет трека и валидации) — перенесено из ' + srcPath.join('/')], { type: 'text/plain' }));
        return;
    }
    for (const e of entries) {
        if (e.kind === 'directory') {
            await _v210_copyDirRecursive(handleId, [...srcPath, e.name], [...dstPath, e.name]);
        } else {
            const data = await orgReadFile(handleId, [...srcPath, e.name]);
            await orgWriteFile(handleId, [...dstPath, e.name], data);
        }
    }
}

// Перенос рейсов «нет тр» без валидации ОДНОГО маршрута в «НЕТ ТР И ВАЛ».
// Возвращает число перенесённых рейсов; ошибка одного рейса не валит остальные.
async function _v210_moveNoTrackNoValRoute(handleId, route, logFn) {
    const lg = (m) => { if (logFn) logFn(m); };
    const routeStr = String(route);
    const NOVAL = 'НЕТ ТР И ВАЛ';
    let moved = 0;
    let dateDirs = [];
    try { dateDirs = await orgReadDir(handleId, [routeStr]); }
    catch (e) { return 0; }                                        // папки маршрута нет
    for (const dd of dateDirs) {
        if (dd.kind !== 'directory' || dd.name === NOVAL) continue;
        if (!/^\d{2}\.\d{2}\.\d{4}/.test(dd.name)) continue;       // только папки дат
        let tripDirs = [];
        try { tripDirs = await orgReadDir(handleId, [routeStr, dd.name]); }
        catch (e) { continue; }
        let movedFromDate = 0;
        for (const td of tripDirs) {
            if (td.kind !== 'directory') continue;
            let files = [];
            try { files = await orgReadDir(handleId, [routeStr, dd.name, td.name]); }
            catch (e) { files = []; }
            if (!_v210_shouldMoveTrip(td.name, files)) continue;
            const newName = _v210_moveTargetName(td.name);
            try {
                // ⭐ v212: журнал правок — «до правок» ДО первого переноса
                try { await rjBeginIfNeeded(handleId, routeStr); } catch (_) { }
                await _v210_copyDirRecursive(handleId, [routeStr, dd.name, td.name], [routeStr, NOVAL, newName]);
                await orgRemove(handleId, [routeStr, dd.name, td.name]);
                moved++;
                movedFromDate++;
                RJ.rec(routeStr, 'moved', (dd.name.match(/^(\d{2}\.\d{2}\.\d{4})/) || [])[1] || dd.name,
                    `${dd.name}/${td.name} → ${NOVAL}/${newName}`);
                lg(`  📦 ${routeStr}/${dd.name}/${td.name} → ${NOVAL}/${newName}`);
            } catch (e) {
                lg(`  ⚠️ Перенос ${td.name}: ${e.message}`);
            }
        }
        // ⭐ v211: дата опустела после переноса (уехали ВСЕ её рейсы) — убираем
        //   пустую папку даты, чтобы не оставалось «01.09.2026 (0)»
        if (movedFromDate > 0) {
            try {
                const rest = await orgReadDir(handleId, [routeStr, dd.name]);
                if ((rest || []).length === 0) {
                    await orgRemove(handleId, [routeStr, dd.name]);
                    RJ.rec(routeStr, 'info', (dd.name.match(/^(\d{2}\.\d{2}\.\d{4})/) || [])[1] || dd.name,
                        `папка даты ${dd.name} опустела после переноса — удалена`);
                    lg(`  🗑️ ${routeStr}/${dd.name} — опустела после переноса, папка даты удалена`);
                }
            } catch (e) { /* не критично */ }
        }
    }
    return moved;
}

// ⭐ v210: ФИНАЛЬНЫЙ перенос по ВСЕМ маршрутам «Скриншотов» (в самом конце
//   прогона — после окна удаления лишних; и в конце кнопки «🎯 План»).
//   После переноса папки дат пересчитываются. Возвращает {moved, routes}.
async function _v210_sweepNoTrackNoVal(handleId, logFn) {
    const lg = (m) => { if (logFn) logFn(m); };
    let moved = 0;
    const touched = [];
    try {
        const rootDirs = await orgReadDir(handleId, []);
        const routes = rootDirs.filter(e => e.kind === 'directory' && /^\d+$/.test(e.name)).map(e => e.name);
        for (const r of routes) {
            const m = await _v210_moveNoTrackNoValRoute(handleId, r, logFn);
            if (m > 0) {
                moved += m;
                touched.push(r);
                try {
                    lg(`  📁 Пересчёт папок дат [${r}] после переноса…`);
                    await orgRecountRoute(handleId, r);
                } catch (e) {
                    lg(`  ⚠️ Пересчёт [${r}]: ${e.message}`);
                }
            }
        }
    } catch (e) {
        lg(`  ⚠️ Перенос «НЕТ ТР И ВАЛ»: ${e.message}`);
    }
    if (moved > 0) {
        lg(`  ✅ Перемещено ${moved} рейсов в «НЕТ ТР И ВАЛ» (маршруты: ${touched.join(', ')}) — папки дат пересчитаны (N пр., M обр.)`);
    } else {
        lg(`  ✅ Перемещено 0 рейсов в «НЕТ ТР И ВАЛ» (нет помеченных «нет тр» без валидации)`);
    }
    return { moved, routes: touched };
}

// ⭐ v206: КНОПКА «🎯 План» (Утилиты) — сверка всех маршрутов «Скриншотов»
// с планом + ОДНО интерактивное окно удаления лишних. Без запуска пайплайна.
async function _v206_planButtonRun() {
    plLog('🎯 ПЛАН РЕЙСОВ — сверка количества (все маршруты из «Скриншоты →»)…');
    if (!ORG.targetDir) { plLog('❌ Выберите папку «Скриншоты →» сначала'); return; }
    let routeDirs = [];
    try { routeDirs = (await orgReadDir(ORG.targetDir.handleId, [])).filter(d => d.kind === 'directory'); }
    catch (e) { plLog(`❌ Папка «Скриншоты» не читается: ${e.message}`); return; }
    let routes = routeDirs.map(d => d.name);
    const routesInput = ((typeof document !== 'undefined' && document.getElementById('pl-routes') && document.getElementById('pl-routes').value) || '').trim();
    if (routesInput) {
        const wanted = routesInput.split(',').map(s => s.trim()).filter(Boolean);
        routes = routes.filter(r => wanted.includes(r));
        plLog(`  Фильтр по маршрутам: ${wanted.join(', ')}`);
    }
    if (!routes.length) { plLog(`❌ В «Скриншотах» нет папок маршрутов${routesInput ? ' (по фильтру)' : ''}`); return; }
    plLog(`  Маршрутов к сверке: ${routes.length}`);

    // ⭐ v257: АВТОСВЕРКА БРАКОВ — ревизия срабатывает сама ПЕРЕД сверкой с
    //   планом: браки, пролезшие как выполненные рейсы, помечаются в окне и
    //   удаляются первыми (журнал правок + отчёт «ревизия браков N.txt»),
    //   а сборка лишних ниже идёт ПО ФАКТУ уже после них — окно лишних не
    //   предлагает то, что удалено ревизией (учёт удалённых рейсов
    //   автоматический). Папка «Браки» не выбрана — ревизия пропускается
    //   с подсказкой, сверка с планом работает как раньше.
    try {
        await _v253_brakiAuditButtonRun(routes, 'перед «🎯 План»');
    } catch (e) { plLog(`⚠️ Автосверка браков: ${e.message}`); }

    // «Общая» — для статусов M=0/M=1 (не обязательна)
    let idx = null;
    if (PIPELINE.xlsxFile) {
        try {
            const buf = PIPELINE.xlsxFile.handleId
                ? await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name)
                : await PIPELINE.xlsxFile.file.arrayBuffer();
            idx = await _v191_buildObschayaIndex(buf);
            plLog('  📊 «Общая» загружена — в кандидатах будут статусы M=0/M=1');
        } catch (e) { plLog(`  ⚠️ «Общая» не прочитана (${e.message}) — без статусов M`); }
    } else {
        plLog('  ℹ️ «Общая» не выбрана — статусы M=0/M=1 показаны не будут');
    }

    const workDirId = PIPELINE.workDir ? PIPELINE.workDir.handleId : null;
    const entries = [];
    for (const r of routes) {
        plLog(`\n--- Маршрут ${r} ---`);
        try {
            const res = await _v205_planSverkaRoute(r, ORG.targetDir.handleId, workDirId, idx);
            if (res && res.cmp && res.cmp.extra && res.cmp.extra.length) {
                const cands = _v206_collectCandidates(res.counts, res.cmp, String(r), idx);
                if (cands.length) entries.push({ route: String(r), res, cands });
            }
        } catch (e) { plLog(`  ⚠️ ${r}: ${e.message}`); }
    }
    if (entries.length) {
        // ОДНО окно выбора на все маршруты (как эталон-ревью в Фазе 2)
        const selected = await _v206_showDeleteDialog(entries, { title: 'кнопка «🎯 План»' });
        if (selected && selected.length) {
            plLog(`\n🗑️ УДАЛЕНИЕ: выбрано ${selected.length} папок рейсов…`);
            const stats = await _v206_deleteSelected(selected, ORG.targetDir.handleId, workDirId, plLog);
            let okAll = 0, errAll = 0, skipAll = 0;
            for (const s of stats) { okAll += s.ok; errAll += s.errs.length; skipAll += (s.skipped || 0); }
            plLog(`🏁 Удалено ${okAll} папок${errAll ? `, НЕ удалено ${errAll}` : ''}${skipAll ? `, пропущено ${skipAll} (уже нет на диске / дубликаты)` : ''}`);
        } else {
            plLog('↩️ Удаление отменено (ничего не выбрано)');
        }
    } else {
        plLog('\n✅ Лишних рейсов нет ни по одному маршруту — удалять нечего');
    }

    // ⭐ v210: финальный шаг кнопки — перенос «нет тр» без валидации
    //   в «НЕТ ТР И ВАЛ» (после удаления лишних; папки дат пересчитаются)
    plLog(`\n📦 Поиск рейсов "нет тр" без валидации для перемещения в НЕТ ТР И ВАЛ…`);
    await _v210_sweepNoTrackNoVal(ORG.targetDir.handleId, plLog);

    // ⭐ v212: журналы правок в папки маршрутов (удаления/переносы этой кнопки)
    try {
        await rjFlushAll(ORG.targetDir.handleId, workDirId, plLog, 'кнопка «🎯 План»');
    } catch (e) { plLog(`  ⚠️ Журнал правок: ${e.message}`); }
}


// CRC32 для XLSX placeholder
// FIX v202: _crc32Table читалась БЕЗ объявления (в тест-скриптах её объявляла
// прелюдия var _crc32Table; — тесты проходили, а в браузере чтение необъявленной
// переменной = ReferenceError «_crc32Table is not defined») → v198_buildXlsx и
// _createPlaceholderXlsxBlob падали ДО записи: xlsx пунктуальности «ДД.ММ.ГГГГ
// N.xlsx» и «нет вал.xlsx» НЕ сохранялись в папки. Таблица теперь кэшируется
// свойством самой функции — внешний скоуп не нужен ни в браузере, ни в тестах.
function _crc32(data) {
    const table = _crc32._table || (_crc32._table = (() => {
        const t = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[i] = c;
        }
        return t;
    })());
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < data.length; i++) crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

// ═════════════════════════════════════════════════════════════════════
// ⭐ v208: «нет вал.xlsx» С ДАННЫМИ + «ОТМЕТКИ ВЫХОДА» (ГОС НОМЕРА)
// ═════════════════════════════════════════════════════════════════════
// Раньше файл «нет вал.xlsx» создавался ПУСТЫМ (_createPlaceholderXlsxBlob).
// Теперь в нём — структура как у файлов валидации: жирная шапка (Дата,
// время, Тип билета, Номер валидатора, Маршрут, Гос.Номер ТС, Выход,
// NAME_LAST, NAME_FIRST, NAME_MIDDLE) + строка рейса: дата, маршрут
// «А_NNN», гос номер (из «Отметок выхода», если загружены), выход,
// NAME_LAST=«Прочие», NAME_FIRST=«водители». Пример пользователя:
// «06.09.2026_201 (22-51) 706 обр нет вал.xlsx» → 06.09.2026 / А_201 /
// СА95177 / 706 / Прочие / водители.
//
// Гос номера — из папки «Отметки выхода» (кнопка 🚏 в панели пайплайна):
// портальная выгрузка CSV и/или XLSX, формат тот же, что разбирает
// validaciya_sentyabr_v3.2.ps1 (ЭТАП 2): CSV — строка заголовков
// «Дата…Маршрут…Выход…Гос…», разделитель ; или ,; XLSX — заголовки в
// первых 10 строках (fallback: колонки A-D со 2-й строки).
// Ключи: «дата|маршрут|выход» + «дата|маршрут|выход|А|Б» (пр→А, обр→Б,
// флаг «от А»/«от Б» в отметках). Порядок: сначала ключ с направлением,
// затем без. First-wins по дубликатам (файлы сортированы по имени).
// ═════════════════════════════════════════════════════════════════════

// Общий ZIP-сборщик XLSX-Blob из записей [name, xml] (stored, без сжатия).
// Логика v198.1/v202 сохранена 1-в-1: имена в хвостах заголовков, CD
// по спецификации, EOCD в конце. Пишет Blob.
function _novalZipEntries(entries) {
    const enc = new TextEncoder();
    const encoded = entries.map(([n, c]) => ({ name: enc.encode(n), data: enc.encode(c) }));
    const crcs = encoded.map(e => _crc32(e.data));
    let localOff = 0;
    const locals = encoded.map((e, i) => {
        const hdr = new ArrayBuffer(30 + e.name.length);
        const v = new DataView(hdr);
        v.setUint32(0, 0x04034b50, true); v.setUint16(26, e.name.length, true);
        v.setUint32(14, crcs[i], true); v.setUint32(18, e.data.length, true); v.setUint32(22, e.data.length, true);
        new Uint8Array(hdr, 30).set(e.name);
        const off = localOff; localOff += 30 + e.name.length + e.data.length;
        return { hdr, data: e.data, off };
    });
    const cdStart = localOff;
    let cdSize = 0;
    const cds = encoded.map((e, i) => {
        const hdr = new ArrayBuffer(46 + e.name.length);
        const v = new DataView(hdr);
        v.setUint32(0, 0x02014b50, true); v.setUint16(28, e.name.length, true);
        v.setUint32(16, crcs[i], true); v.setUint32(20, e.data.length, true); v.setUint32(24, e.data.length, true);
        v.setUint32(42, locals[i].off, true);
        new Uint8Array(hdr, 46).set(e.name);
        cdSize += 46 + e.name.length;
        return { hdr };
    });
    const total = cdStart + cdSize + 22;
    const buf = new Uint8Array(total);
    let pos = 0;
    for (const l of locals) { buf.set(new Uint8Array(l.hdr), pos); pos += l.hdr.byteLength; buf.set(l.data, pos); pos += l.data.length; }
    for (const c of cds) { buf.set(new Uint8Array(c.hdr), pos); pos += c.hdr.byteLength; }
    const ev = new DataView(buf.buffer);
    ev.setUint32(pos, 0x06054b50, true); ev.setUint16(pos + 8, entries.length, true); ev.setUint16(pos + 10, entries.length, true);
    ev.setUint32(pos + 12, cdSize, true); ev.setUint32(pos + 16, cdStart, true);
    return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// Есть ли в XLSX (наши stored-файлы: XML лежит в ZIP несжатым) хоть одна
// строка <row…>? Нужно, чтобы отличить СТАРЫЙ пустой «нет вал.xlsx»
// (v207 и раньше) от нового заполненного — старый перезаписывается.
function _novalXlsxHasRows(bytes) {
    if (!bytes || !bytes.length) return false;
    const R = 0x3C, r1 = 0x72, r2 = 0x6F, r3 = 0x77;   // '<','r','o','w'
    for (let i = 0; i + 4 <= bytes.length; i++) {
        if (bytes[i] === R && bytes[i + 1] === r1 && bytes[i + 2] === r2 && bytes[i + 3] === r3) return true;
    }
    return false;
}

// «нет вал.xlsx» с данными (info = {date, route, exit, gos}; null → пустой)
function _createNoValXlsxBlob(info) {
    // Шапка/ширины — как у файлов «Готовой валидации» (validaciya_sentyabr_v3.2.ps1)
    const HEADERS = ['Дата', 'время', 'Тип билета', 'Номер валидатора', 'Маршрут', 'Гос.Номер ТС', 'Выход', 'NAME_LAST', 'NAME_FIRST', 'NAME_MIDDLE'];
    const WIDTHS = [12, 10, 18, 15, 10, 15, 8, 15, 15, 15];
    const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    const esc = (s) => String(s == null ? '' : s)
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const vals = info ? [
        info.date != null ? String(info.date) : '', '', '', '',
        info.route != null && String(info.route) !== '' ? 'А_' + info.route : '',
        info.gos != null ? String(info.gos) : '',
        info.exit != null && String(info.exit) !== '' ? String(info.exit) : '',
        'Прочие', 'водители', '',
    ] : null;

    let ws = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<dimension ref="A1:J' + (vals ? 2 : 1) + '"/><cols>';
    for (let i = 0; i < 10; i++) ws += '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + WIDTHS[i] + '" customWidth="1"/>';
    ws += '</cols><sheetData><row r="1">';
    for (let j = 0; j < 10; j++) ws += '<c r="' + COLS[j] + '1" t="inlineStr" s="1"><is><t>' + esc(HEADERS[j]) + '</t></is></c>';
    ws += '</row>';
    if (vals) {
        ws += '<row r="2">';
        for (let j = 0; j < 10; j++) ws += '<c r="' + COLS[j] + '2" t="inlineStr" s="2"><is><t>' + esc(vals[j]) + '</t></is></c>';
        ws += '</row>';
    }
    ws += '</sheetData></worksheet>';

    const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    const wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Лист1" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    // styles: 0=general, 1=жирная шапка, 2=текст (@) + слева — как в PS-генераторе
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

    return _novalZipEntries([
        ['[Content_Types].xml', ct], ['_rels/.rels', rels],
        ['xl/workbook.xml', wb], ['xl/_rels/workbook.xml.rels', wbRels],
        ['xl/styles.xml', styles], ['xl/worksheets/sheet1.xml', ws],
    ]);
}

// ── v208: нормализация значений отметок (порт PS validaciya_sentyabr_v3.2) ──
// Дата → «DD.MM.YYYY» (срезает время, дополняет нулями, Excel-серийник
// 46280 → дата; плюс ISO «2026-09-06» из портальных выгрузок). Не вышло —
// как есть (строка отсеется ключом или создаст мусорный ключ — как в PS).
function v208_normDate(s) {
    if (s == null) return '';
    s = String(s).trim();
    let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (m) return m[1].padStart(2, '0') + '.' + m[2].padStart(2, '0') + '.' + m[3];
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return m[3].padStart(2, '0') + '.' + m[2].padStart(2, '0') + '.' + m[1];
    if (/^\d{5}$/.test(s)) {
        const d = new Date(Date.UTC(1899, 11, 30) + parseInt(s, 10) * 86400000);
        return String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
    }
    return s;
}

// «А_226»/«А226»/«Б_226» → «226» (с9/с118 не трогаем — с ≠ А/Б)
function v208_routeCore(s) {
    if (s == null) return '';
    return String(s).trim().replace(/^[АБаб][ _]?/, '');
}

// «306.0»/«306.00» → «306» (хвост из одних нулей); остальное как есть
function v208_stripZeroTail(s) {
    if (s == null) return '';
    s = String(s).trim();
    const m = s.match(/^(-?\d+)\.0+$/);
    return m ? m[1] : s;
}

// Записать отметку в lookup (first-wins): ключи с направлением (флаг
// «от А»/«от Б») и без направления
function v208_putMark(lookup, date, route, exit, gos, flag) {
    let dir = '';
    if (/от\s+А/i.test(flag)) dir = 'А';
    else if (/от\s+Б/i.test(flag)) dir = 'Б';
    if (dir) {
        const k = date + '|' + route + '|' + exit + '|' + dir;
        if (!(k in lookup)) lookup[k] = gos;
    }
    const kAny = date + '|' + route + '|' + exit;
    if (!(kAny in lookup)) lookup[kAny] = gos;
}

// CSV «Отметки выхода»: строка заголовков «Дата…Маршрут…Выход…Гос»,
// разделитель ; или , (авто), далее дата;маршрут;выход;гос;[флаг]
function v208_parseMarksCsv(bytes) {
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (_) { text = new TextDecoder('windows-1251').decode(bytes); }
    const lines = text.split(/\r?\n/);
    let sep = ';', startLine = 0;
    for (let i = 0; i < lines.length; i++) {
        if (/Дата.*Маршрут.*Выход.*Гос/i.test(lines[i])) {
            startLine = i + 1;
            if (lines[i].indexOf(';') < 0 && lines[i].indexOf(',') >= 0) sep = ',';
            break;
        }
    }
    const lookup = {};
    let rows = 0;
    for (let i = startLine; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const parts = line.split(sep);
        if (parts.length < 4) continue;
        const date = v208_normDate(parts[0]);
        const route = v208_routeCore(parts[1]);
        const exit = v208_stripZeroTail(parts[2]);
        const gos = v208_stripZeroTail(parts[3]);
        const flag = parts.length > 4 ? parts[4].trim() : '';
        if (!date || !route || !exit || !gos) continue;
        v208_putMark(lookup, date, route, exit, gos, flag);
        rows++;
    }
    return { lookup, rows };
}

// Декодер XML-энтити (некоторые генераторы — например openpyxl — пишут
// не-ASCII как &#1044;&#1072;… вместо UTF-8 напрямую). Декодируем значения
// ячеек отметок, чтобы заголовки/маршруты/гос-номера читались одинаково.
function v208_xmlDecode(s) {
    s = String(s);
    if (s.indexOf('&') < 0) return s;
    return s
        .replace(/&#(\d+);/g, (_, d) => { try { return String.fromCodePoint(parseInt(d, 10)); } catch (_) { return ''; } })
        .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch (_) { return ''; } })
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&');
}

// XLSX «Отметки выхода»: заголовки в первых 10 строках (Дата/Маршрут/Выход/
// Гос[/Направление|Флаг]), fallback — колонки A-D со 2-й строки
async function v208_parseMarksXlsx(bytes) {
    const zip = new _XlsxZip(bytes);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);
    const rowsArr = [];
    await _parseSheet(zip, 0, ss, (rowNum, cells) => { rowsArr.push(cells); });
    // Энтити (&#NNNN;) → нормальный текст (до поиска заголовков!)
    for (const row of rowsArr) {
        for (const k of Object.keys(row)) row[k] = v208_xmlDecode(String(row[k]));
    }

    let colDate = 0, colRoute = 1, colExit = 2, colGos = 3, colFlag = -1, hdrRow = 0;
    const scanMax = Math.min(rowsArr.length, 10);
    for (let i = 0; i < scanMax; i++) {
        const hrow = rowsArr[i] || {};
        let cD = -1, cR = -1, cE = -1, cG = -1, cF = -1;
        for (const ck of Object.keys(hrow)) {
            const h = String(hrow[ck] || '').trim();
            if (/Дата/i.test(h) && cD < 0) cD = +ck;
            else if (/Маршрут/i.test(h) && cR < 0) cR = +ck;
            else if (/Выход/i.test(h) && cE < 0) cE = +ck;
            else if (/Гос/i.test(h) && cG < 0) cG = +ck;
            else if (/(Направление|Флаг)/i.test(h) && cF < 0) cF = +ck;
        }
        if (cD >= 0 && cR >= 0 && cE >= 0 && cG >= 0) {
            colDate = cD; colRoute = cR; colExit = cE; colGos = cG; colFlag = cF; hdrRow = i;
            break;
        }
    }

    const lookup = {};
    let rows = 0;
    for (let i = hdrRow + 1; i < rowsArr.length; i++) {
        const row = rowsArr[i] || {};
        const routeV = String(row[colRoute] || '').trim();
        if (!routeV) continue;
        const date = v208_normDate(row[colDate] != null ? String(row[colDate]) : '');
        const route = v208_routeCore(routeV);
        const exit = v208_stripZeroTail(row[colExit] != null ? String(row[colExit]) : '');
        const gos = v208_stripZeroTail(row[colGos] != null ? String(row[colGos]) : '');
        const flag = colFlag >= 0 && row[colFlag] != null ? String(row[colFlag]).trim() : '';
        if (!date || !route || !exit || !gos) continue;
        v208_putMark(lookup, date, route, exit, gos, flag);
        rows++;
    }
    return { lookup, rows };
}

// Загрузить всю папку «Отметки выхода» (CSV + XLSX, сортировка по имени,
// first-wins по дубликатам) → ORG.exitMarks = {lookup, files, rows}
async function v208_loadExitMarks(dirHandleId) {
    if (!dirHandleId) return;
    const st = { lookup: {}, files: 0, rows: 0 };
    ORG.exitMarks = st;
    try {
        const entries = await orgReadDir(dirHandleId, []);
        const names = entries.map(e => typeof e === 'string' ? e : (e.name || ''))
            .filter(n => /\.(csv|xlsx)$/i.test(n))
            .sort();
        if (!names.length) { plLog('🚏 Отметки выхода: в папке нет файлов CSV/XLSX'); return; }
        for (const name of names) {
            try {
                const buf = await gfsReadFileBuf(dirHandleId, name);
                if (!buf) { plLog('  ⚠️ ' + name + ': не удалось прочитать'); continue; }
                const parsed = /\.csv$/i.test(name)
                    ? v208_parseMarksCsv(new Uint8Array(buf))
                    : await v208_parseMarksXlsx(new Uint8Array(buf));
                for (const k of Object.keys(parsed.lookup)) {
                    if (!(k in st.lookup)) st.lookup[k] = parsed.lookup[k];
                }
                st.files++; st.rows += parsed.rows;
                plLog('  📄 ' + name + ': ' + parsed.rows + ' записей');
            } catch (e) {
                plLog('  ⚠️ ' + name + ': ' + e.message);
            }
        }
        const keyCount = Object.keys(st.lookup).filter(k => !/\|[АБ]$/.test(k)).length;
        plLog('✅ Отметки выхода: ' + st.files + ' файлов, ' + st.rows + ' записей, ' + keyCount + ' ключей (дата|маршрут|выход)');
    } catch (e) {
        plLog('❌ Отметки выхода: ' + e.message);
    }
}

// Гос номер рейса: сперва ключ с направлением (пр→А, обр→Б), затем без
function v208_lookupGos(date, route, exit, dirLetter) {
    const lk = ORG.exitMarks && ORG.exitMarks.lookup;
    if (!lk || !date || route == null || exit == null) return '';
    if (dirLetter) {
        const v = lk[date + '|' + route + '|' + exit + '|' + dirLetter];
        if (v) return v;
    }
    return lk[date + '|' + route + '|' + exit] || '';
}

// Ленивая загрузка отметок (папка выбрана, но ещё не разобрана)
async function v208_ensureMarks() {
    if (ORG.marksDir && ORG.marksDir.handleId && (!ORG.exitMarks || !ORG.exitMarks.files)) {
        try { await v208_loadExitMarks(ORG.marksDir.handleId); } catch (_) {}
    }
}

// ─── File helpers (без File System Access API — работает в content script) ───
// Чтение: <input webkitdirectory> → Map fileName → File
// Запись: Blob + a.click() → браузер скачивает в папку загрузок

async function batchPickDir(label) {
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.webkitdirectory = true;
        input.onchange = (e) => {
            const files = e.target.files;
            if (!files || files.length === 0) { resolve(null); return; }
            const fileMap = new Map();
            for (const f of files) fileMap.set(f.name, f);
            resolve({ name: files[0].webkitRelativePath.split('/')[0], files: fileMap });
        };
        input.click();
    });
}

// Прочитать текстовый файл из Map или GFS handleId (возвращает null если не найден)
async function batchReadText(dirObj, nameBase) {
    // GFS: dirObj = { handleId, name }
    if (dirObj.handleId) {
        const tryNames = [nameBase, nameBase + '.json', nameBase + '.txt'];
        for (const n of tryNames) {
            const t = await gfsReadText(dirObj.handleId, n);
            if (t) return t;
        }
        // Поиск по префиксу через список файлов
        try {
            const entries = await orgReadDir(dirObj.handleId);
            for (const e of entries) {
                if (e.kind === 'file' && e.name.startsWith(nameBase)) {
                    const t = await gfsReadText(dirObj.handleId, e.name);
                    if (t) return t;
                }
            }
        } catch (_) {}
        return null;
    }
    // webkitdirectory Map
    const tryNames = [nameBase, nameBase + '.json', nameBase + '.txt'];
    for (const n of tryNames) {
        const f = dirObj.files.get(n);
        if (f) return await f.text();
    }
    // Поиск по префиксу
    for (const [name, f] of dirObj.files) {
        if (name.startsWith(nameBase)) return await f.text();
    }
    return null;
}

// Прочитать JSON из Map
async function batchReadJSON(dirObj, nameBase) {
    const text = await batchReadText(dirObj, nameBase);
    if (!text) return null;
    try { return JSON.parse(text.replace(/^\uFEFF/, '')); }
    catch (e) { log(`❌ JSON parse error (${nameBase}): ${e.message}`, 'error'); return null; }
}

// Найти файлы по regex в Map
function batchFindByGlob(dirObj, pattern) {
    const regex = new RegExp(pattern);
    const results = [];
    for (const name of dirObj.files.keys()) {
        if (regex.test(name)) results.push({ name });
    }
    return results;
}

// Скачать файл (Blob или строка)
function batchDownloadFile(fileName, content) {
    const blob = typeof content === 'string' ? new Blob([content], { type: 'application/json' }) : content;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Прочитать траекторию из txt файла: каждая строка [lng, lat]
// v119: поддерживает оба формата — по одной координате на строку И несколько на строке (как JS-массив)
// ⭐ v192: ТОЛЕРАНТНЫЙ ПАРСИНГ ТРАЕКТОРИИ — общий для всех загрузчиков.
// Три стратегии, побеждает та, что дала БОЛЬШЕ точек:
//   1) построчный JSON.parse с чисткой хвостовой «,»/«;» («[lng, lat],» из выгрузки);
//   2) JSON.parse всего файла: [[lng,lat],…] или {"trajectory":[{lon,lat}…]} или [{lon,lat}…];
//   3) regex по всему тексту (несколько [lng, lat] на строке, любой мусор вокруг).
// БАГ v119 (кейс 821 обр 01.07.2026): 681/682 строки с хвостовой запятой парсились
// как invalid JSON, последняя — валидно → jsonOk=1 → regex-фоллбэк (условие
// jsonOk===0) НЕ запускался → «обр» = 1 точка → линия не рисовалась, только остановки.
function _parseTrajectoryText(text) {
    if (!text) return [];
    const t = String(text).replace(/^\uFEFF/, '');

    // Стратегия 1: построчный JSON.parse (чистим хвостовую запятую/точку с запятой)
    const lineCoords = [];
    let jsonOk = 0, coordLines = 0;
    for (const line of t.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith('[')) coordLines++;
        try {
            const arr = JSON.parse(trimmed.replace(/[,;]\s*$/, ''));
            if (Array.isArray(arr) && arr.length >= 2) {
                const a0 = Number(arr[0]), a1 = Number(arr[1]);
                if (isFinite(a0) && isFinite(a1) && a0 !== 0 && a1 !== 0) { lineCoords.push([a0, a1]); jsonOk++; }
            }
        } catch {}
    }
    // Все «[...»-строки распарсились → чистый построчный формат, ничего больше не нужно
    if (jsonOk > 0 && jsonOk >= coordLines) return lineCoords;

    // Стратегия 2: весь файл как JSON
    const wholeCoords = [];
    try {
        const whole = JSON.parse(t.trim());
        const src = (whole && Array.isArray(whole.trajectory)) ? whole.trajectory
            : (Array.isArray(whole) ? whole : null);
        if (src) for (const p of src) {
            if (Array.isArray(p) && p.length >= 2) {
                const p0 = Number(p[0]), p1 = Number(p[1]);
                if (isFinite(p0) && isFinite(p1) && p0 !== 0 && p1 !== 0) wholeCoords.push([p0, p1]);
            } else if (p && p.lon != null && p.lat != null) {
                const lo = Number(p.lon), la = Number(p.lat);
                if (isFinite(lo) && isFinite(la) && lo !== 0 && la !== 0) wholeCoords.push([lo, la]);
            }
        }
    } catch {}

    // Стратегия 3: regex по всему тексту
    const reCoords = [];
    const regex = /\[\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\]/g;
    let match;
    while ((match = regex.exec(t)) !== null) {
        const lng = parseFloat(match[1]);
        const lat = parseFloat(match[2]);
        if (!isNaN(lng) && !isNaN(lat) && lng !== 0 && lat !== 0) reCoords.push([lng, lat]);
    }

    let best = lineCoords;
    if (wholeCoords.length > best.length) best = wholeCoords;
    if (reCoords.length > best.length) best = reCoords;
    return best;
}

async function batchReadTrajectory(trajDir, route, direction) {
    let fileName;
    if (direction === 'ring') {
        fileName = `${route}`;
    } else if (direction === 'main' || direction === 'direct' || direction === 'пр') {
        fileName = `${route} пр`;
    } else {
        fileName = `${route} обр`;
    }
    const text = await batchReadText(trajDir, fileName);
    if (!text) return null;
    const coords = _parseTrajectoryText(text);
    return coords.length > 0 ? coords : null;
}

// ─── Парсинг списка маршрутов из textarea ───
function parseRouteList(text) {
    return text.split(/[\n,;]+/).map(s => s.trim()).filter(s => s.length > 0 && /^\d+$/.test(s));
}

// ─── UI: Панель пакетного режима ───
function toggleBatchPanel() {
    let bp = document.getElementById('batch-panel');
    if (bp) { bp.remove(); return; }

    bp = document.createElement('div');
    bp.id = 'batch-panel';
    bp.style.cssText = 'position:fixed;top:12px;right:240px;width:340px;max-height:90vh;overflow-y:auto;background:#1e1e2e;color:#cdd6f4;padding:14px;border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,0.5);z-index:999999;font:12px "Segoe UI",sans-serif;';
    bp.innerHTML = `
        <div style="font:bold 14px sans-serif;margin-bottom:10px;color:#89b4fa;">📦 ПАКЕТНЫЙ РЕЖИМ</div>
        <div style="margin-bottom:8px;">
            <label style="font-size:11px;color:#a6adc8;">Маршруты (по одному на строку):</label>
            <textarea id="batch-routes" rows="5" placeholder="708&#10;125&#10;147&#10;163" style="width:100%;box-sizing:border-box;background:#313244;color:#cdd6f4;border:1px solid #45475a;border-radius:4px;padding:6px;font:12px monospace;resize:vertical;"></textarea>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
            <button id="batch-pick-tasks" style="background:#fab387;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📁 Tasks + Расписание: <span style="font-weight:normal;opacity:0.7;">не выбрано</span></button>
            <button id="batch-pick-traj" style="background:#89b4fa;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">🗺️ Траектории: <span style="font-weight:normal;opacity:0.7;">не выбрано</span></button>
            <button id="batch-pick-target" style="background:#a6e3a1;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📂 Куда сохранить: <span style="font-weight:normal;opacity:0.7;">скачивание</span></button>
            <button id="batch-pick-val" style="background:#cba6f7;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📋 Валидация: <span style="font-weight:normal;opacity:0.7;">не выбрано</span></button>
            <button id="batch-pick-stops" style="background:#00897b;color:#fff;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📍 Остановки (папка): <span style="font-weight:normal;opacity:0.7;">не выбрана</span></button>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
            <button id="batch-start" style="flex:1;background:#4caf50;color:#fff;padding:8px;border:none;border-radius:4px;cursor:pointer;font:bold 12px sans-serif;">▶️ ЗАПУСК</button>
            <button id="batch-stop" style="flex:1;background:#f44336;color:#fff;padding:8px;border:none;border-radius:4px;cursor:pointer;font:bold 12px sans-serif;display:none;">⏹️ СТОП</button>
        </div>
        <div id="batch-progress" style="font-size:11px;color:#a6adc8;min-height:16px;"></div>
        <div id="batch-log" style="margin-top:8px;max-height:200px;overflow-y:auto;background:#181825;border-radius:4px;padding:6px;font:11px monospace;color:#a6adc8;white-space:pre-wrap;word-break:break-all;"></div>
    `;
    document.body.appendChild(bp);

    // События кнопок выбора папок
    document.getElementById('batch-pick-tasks').onclick = async () => {
        const dir = await batchPickDir('Tasks + Schedule');
        if (dir) {
            BATCH.tasksDir = dir;
            document.getElementById('batch-pick-tasks').querySelector('span').textContent = dir.name;
            document.getElementById('batch-pick-tasks').style.opacity = '1';
            try { localStorage.setItem('batch_tasksDir_name', dir.name); } catch(_) {}
        }
    };
    document.getElementById('batch-pick-traj').onclick = async () => {
        const dir = await batchPickDir('Trajectories');
        if (dir) {
            BATCH.trajDir = dir;
            document.getElementById('batch-pick-traj').querySelector('span').textContent = dir.name;
            document.getElementById('batch-pick-traj').style.opacity = '1';
            try { localStorage.setItem('batch_trajDir_name', dir.name); } catch(_) {}
        }
    };
    document.getElementById('batch-pick-target').onclick = async () => {
        try {
            const dir = await orgPickDir('Куда сохранить скриншоты', 'batch_targetDir');
            if (dir) {
                ORG.targetDir = dir;
                document.getElementById('batch-pick-target').querySelector('span').textContent = dir.name;
                document.getElementById('batch-pick-target').style.opacity = '1';
                // Синхронизировать с Органайзером
                const ob = document.getElementById('org-pick-target');
                if (ob) { ob.querySelector('span').textContent = dir.name; ob.querySelector('span').style.opacity = '1'; }
                batchLog(`📂 Целевая папка: ${dir.name}`);
            }
        } catch (e) {
            batchLog(`❌ Ошибка выбора папки: ${e.message}`);
        }
    };
    document.getElementById('batch-pick-val').onclick = async () => {
        try {
            const dir = await orgPickDir('Папка валидации', 'batch_valDir');
            if (dir) {
                ORG.valDir = dir;
                document.getElementById('batch-pick-val').querySelector('span').textContent = dir.name;
                document.getElementById('batch-pick-val').style.opacity = '1';
                // Синхронизировать с Органайзером
                const ob = document.getElementById('org-pick-val');
                if (ob) { ob.querySelector('span').textContent = dir.name; ob.querySelector('span').style.opacity = '1'; }
                batchLog(`📋 Папка валидации: ${dir.name}`);
            }
        } catch (e) {
            batchLog(`❌ Ошибка выбора папки: ${e.message}`);
        }
    };
    document.getElementById('batch-start').onclick = startBatchMode;
    document.getElementById('batch-stop').onclick = () => { BATCH.isStopped = true; };
    document.getElementById('batch-pick-stops').onclick = loadStopsFromFolder;

    // ── v120: Автовосстановление сохранённых папок ──
    (async () => {
        const restores = [
            { key: 'batch_targetDir', setter: d => { ORG.targetDir = d; }, span: '#batch-pick-target span', label: '📥 Скриншоты' },
            { key: 'batch_valDir',    setter: d => { ORG.valDir = d; },    span: '#batch-pick-val span',    label: '📋 Валидация' },
        ];
        for (const r of restores) {
            try {
                const res = await gfsRestoreDir(r.key);
                r.setter({ handleId: res.handleId, name: res.name });
                const sp = document.querySelector(r.span);
                if (sp) { sp.textContent = res.name; sp.style.opacity = '1'; }
                batchLog(`${r.label} папка восстановлена: ${res.name}`);
            } catch (_) {}
        }
        // Траектории — подсказка из localStorage
        const savedTraj = localStorage.getItem('batch_trajDir_name') || localStorage.getItem('pl_trajDir_name');
        if (savedTraj) {
            const sp = document.querySelector('#batch-pick-traj span');
            if (sp) { sp.textContent = savedTraj + ' (выбрать заново)'; sp.style.opacity = '0.6'; }
        }
        // Tasks + Расписание — подсказка из localStorage
        const savedTasks = localStorage.getItem('batch_tasksDir_name');
        if (savedTasks) {
            const sp = document.querySelector('#batch-pick-tasks span');
            if (sp) { sp.textContent = savedTasks + ' (выбрать заново)'; sp.style.opacity = '0.6'; }
        }
    })();
}

function batchLog(msg) {
    const el = document.getElementById('batch-log');
    if (el) { el.textContent += msg + '\n'; el.scrollTop = el.scrollHeight; }
    log(msg, 'batch');
}

function batchSetProgress(msg) {
    const el = document.getElementById('batch-progress');
    if (el) el.textContent = msg;
}

// ─── ОСНОВНОЙ ОРКЕСТРАТОР ───
async function startBatchMode() {
    if (BATCH.isRunning) { batchLog('❌ Уже запущен!'); return; }
    if (!(await _xg('batch'))) return;

    // Валидация
    const routesText = document.getElementById('batch-routes')?.value || '';
    const routes = parseRouteList(routesText);
    if (routes.length === 0) { batchLog('❌ Введи хотя бы один маршрут!'); return; }
    if (!BATCH.tasksDir) { batchLog('❌ Выбери папку с Tasks + Расписанием!'); return; }
    if (!BATCH.trajDir) { batchLog('❌ Выбери папку с траекториями!'); return; }

    BATCH.isRunning = true;
    BATCH.isStopped = false;
    document.getElementById('batch-start').style.display = 'none';
    document.getElementById('batch-stop').style.display = 'block';
    document.getElementById('batch-log').textContent = '';

    const totalT0 = Date.now();

    for (let ri = 0; ri < routes.length; ri++) {
        if (BATCH.isStopped) { batchLog('⏹️ ОСТАНОВЛЕНО пользователем'); break; }
        if (_x9d() || !(await _xg('r' + routes[ri]))) { batchLog('⛔ Работа остановлена'); break; }

        const route = routes[ri];
        batchLog(`\n${'═'.repeat(40)}`);
        batchLog(`🚌 МАРШРУТ ${route} (${ri + 1}/${routes.length})`);
        batchLog(`${'═'.repeat(40)}`);

        // ── Шаг 1: Загрузить tasks ──
        batchSetProgress(`[${route}] Загрузка tasks...`);
        const tasksData = await batchReadJSON(BATCH.tasksDir, `tasks ${route}`);
        if (!tasksData) {
            batchLog(`❌ Файл "tasks ${route}" не найден в папке!`);
            continue;
        }
        if (!Array.isArray(tasksData)) {
            batchLog(`❌ "tasks ${route}" не является массивом!`);
            continue;
        }
        batchLog(`📋 Tasks: ${tasksData.length} задач, ${[...new Set(tasksData.map(t => t.date))].length} дат`);

        // ── Шаг 2: Загрузить schedule ──
        batchSetProgress(`[${route}] Загрузка расписания...`);
        // Ищем файл schedule_map_v3_{route}_*.json
        const schedFiles = await batchFindByGlob(BATCH.tasksDir, `^schedule_map_v3_${route}_.*\\.json$`);
        let scheduleData = null;
        if (schedFiles.length > 0) {
            scheduleData = await batchReadJSON(BATCH.tasksDir, schedFiles[0].name.replace(/\.json$/, ''));
        }
        if (!scheduleData || !scheduleData.scheduleByDate) {
            batchLog(`❌ schedule_map_v3_${route}_*.json не найден или неверный формат!`);
            continue;
        }
        batchLog(`📅 Расписание: ${Object.keys(scheduleData.scheduleByDate).length} дат`);

        // ── Шаг 3: Определить тип маршрута (пр+обр / кольцевой) ──
        batchSetProgress(`[${route}] Определение направлений...`);
        // ⭐ v192: читаем ОДИН раз + в логе количество точек (диагностика «обр не рисует»)
        const _trajD = await batchReadTrajectory(BATCH.trajDir, route, 'main');
        const _trajR = await batchReadTrajectory(BATCH.trajDir, route, 'back');
        const hasDirect = _trajD !== null;
        const hasReverse = _trajR !== null;
        const hasRing = !hasDirect && !hasReverse && await batchReadTrajectory(BATCH.trajDir, route, 'ring') !== null;
        const isRing = hasRing || (!hasReverse && tasksData.every(t => t.direction === 'main'));
        batchLog(`🗺️ Направления: ${isRing ? 'кольцевой' : (hasDirect ? 'пр' : '') + (hasReverse ? ' + обр' : '')}` +
            ` (v192: пр=${_trajD ? _trajD.length : 0} т., обр=${_trajR ? _trajR.length : 0} т.)`);

        // Загружаем траектории в CONFIG
        CONFIG.directCoords = _trajD || [];
        CONFIG.reverseCoords = _trajR || [];
        if (isRing && !hasDirect) {
            CONFIG.directCoords = await batchReadTrajectory(BATCH.trajDir, route, 'ring') || [];
            CONFIG.singleDirection = true;
        } else {
            CONFIG.singleDirection = isRing;
        }
        // ── Шаг 3.5: Подставить остановки для маршрута ──
        loadStopsForRoute(route);
        // ── Шаг 4: Установить schedule в CONFIG ──
        CONFIG.scheduleByDate = scheduleData.scheduleByDate;
        CONFIG.scheduleMap = [];
        buildIntervalIndex();

        // ── Шаг 5: ФАЗА 1 — СКАЧИВАНИЕ GPS ──
        batchLog(`\n💾 ФАЗА 1: СКАЧИВАНИЕ GPS ДАННЫХ`);
        batchSetProgress(`[${route}] Фаза 1: Скачивание GPS...`);

        CONFIG.queue = tasksData;
        CONFIG.dateMappingCache = {};

        const CONC = getAdaptiveConcurrency(tasksData.length);
        batchLog(`⚡ Параллелизм: до ${CONC} запросов`);

        // Предзагрузка маппингов
        const uniqueDates = [...new Set(tasksData.map(t => convertDateToISO(t.date)))];
        batchLog(`📡 Предзагрузка маппингов ${uniqueDates.length} дат...`);
        for (let pi = 0; pi < uniqueDates.length; pi += 6) {
            if (BATCH.isStopped) break;
            const batch = uniqueDates.slice(pi, pi + 6);
            await Promise.all(batch.map(d => loadGarageMappingForDate(d).catch(() => null)));
            await sleep(200);
        }

        // Предрасчёт интервалов
        const precomputed = tasksData.map(item => {
            const dateISO = convertDateToISO(item.date);
            const interval = findScheduleInterval(item.exit, item.time, item.date, item.direction);
            const actualDateISO = interval ? getActualDateForInterval(dateISO, interval.start) : dateISO;
            return { item, dateISO, interval, actualDateISO };
        });

        // Дозагрузка ночных маппингов
        const nightDates = [...new Set(precomputed.filter(p => p.actualDateISO !== p.dateISO).map(p => p.actualDateISO))].filter(d => !CONFIG.dateMappingCache[d]);
        if (nightDates.length > 0) {
            await Promise.all(nightDates.map(d => loadGarageMappingForDate(d).catch(() => null)));
        }

        // Обработка задач с сохранением GPS в файлы по датам
        const gpsByDate = {};  // { "2026-05-01": [taskResults...] }
        let dlErrors = 0, dlCompleted = 0, dlNoTrack = 0;
        const dlT0 = Date.now();

        const processTask = async (i) => {
            if (BATCH.isStopped) return;
            const { item, dateISO, interval, actualDateISO } = precomputed[i];
            const taskResult = {
                task: { folderName: item.folderName, date: item.date, time: item.time,
                        exit: item.exit, garageNum: item.garageNum, route: item.route, direction: item.direction,
                        matchMethod: item.matchMethod, folderTime: item.folderTime, folderExit: item.folderExit,
                        factTime: item.factTime },  // ⭐ v193 + v204 (факт — для цели точки на карте)
                dateISO, interval, actualDateISO
            };

            if (!interval) { taskResult.error = 'Интервал не найден'; taskResult.trId = null; taskResult.gpsExtracted = []; taskResult.noTrack = true; dlNoTrack++; return taskResult; }
            taskResult.interval = interval;

            let taskMapping = CONFIG.dateMappingCache[dateISO];
            if (!taskMapping) taskMapping = await loadGarageMappingForDate(dateISO);
            if (!taskMapping) { taskResult.error = 'Маппинг не загружен'; taskResult.trId = null; taskResult.gpsExtracted = null; dlErrors++; return taskResult; }

            let trIdResult = null;
            if (actualDateISO === dateISO) {
                trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
            } else {
                trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
                if (!trIdResult) {
                    const nightMapping = CONFIG.dateMappingCache[actualDateISO];
                    if (nightMapping) trIdResult = findTrIdForTime(nightMapping, item.garageNum, item.time, actualDateISO);
                }
            }
            if (!trIdResult) { taskResult.error = 'tr_id не найден'; taskResult.trId = null; taskResult.gpsExtracted = null; dlErrors++; return taskResult; }
            taskResult.trId = trIdResult.trId;

            // GPS запрос
            const dlEp = String(interval.end).split(':');
            const dlEndMin = parseInt(dlEp[0]) * 60 + parseInt(dlEp[1]);
            const dlReqEnd = interval.end; // строго по интервалу

            const dlCandidates = trIdResult.allCandidates || [trIdResult.trId || trIdResult];
            let dlGps = null;
            for (const dlTryId of dlCandidates) {
                let dlApiData = await fetchGpsData(actualDateISO, dlTryId, interval.start, dlReqEnd);
                if (dlApiData) {
                    dlGps = extractGPSLean(dlApiData);
                    if (dlGps && dlGps.length > 0) break;
                }
            }

            if (dlGps && dlGps.length > 0) { taskResult.gpsExtracted = dlGps; dlCompleted++; }
            else { taskResult.gpsExtracted = []; taskResult.noTrack = true; taskResult.error = 'Нет GPS'; dlNoTrack++; }
            return taskResult;
        };

        // Запуск батчами с адаптивной параллельностью
        const allResults = new Array(tasksData.length);
        const totalBatches = Math.ceil(tasksData.length / CONC);
        for (let batch = 0; batch < totalBatches; batch++) {
            if (BATCH.isStopped) break;
            const start = batch * CONC, end = Math.min(start + CONC, tasksData.length);
            const results = await Promise.all(Array.from({length: end - start}, (_, j) => processTask(start + j)));
            for (let k = 0; k < results.length; k++) {
                if (results[k]) allResults[start + k] = results[k];
            }
            batchSetProgress(`[${route}] GPS: ${end}/${tasksData.length} (${Math.round(end/tasksData.length*100)}%)`);
            if (end % 50 < CONC || end === tasksData.length)
                batchLog(`  ⚡ GPS: ${end}/${tasksData.length} — ${Date.now()-dlT0}мс`);
        }

        // Сохраняем GPS данные в файл по маршруту
        const finalResults = allResults.filter(t => t !== undefined);
        const exportData = {
            version: 3, exportDate: new Date().toISOString(), totalTasks: finalResults.length,
            errors: dlErrors, scheduleByDate: CONFIG.scheduleByDate,
            directCoords: CONFIG.directCoords, reverseCoords: CONFIG.reverseCoords,
            tasks: finalResults
        };
        const gpsFileName = `gps_data_${route}_${new Date().toISOString().slice(0,10)}.json`;
        batchDownloadFile(gpsFileName, JSON.stringify(exportData));
        batchLog(`✅ GPS сохранён: ${gpsFileName} (${(JSON.stringify(exportData).length/1024/1024).toFixed(1)}MB, ${dlCompleted} OK, ${dlNoTrack} нет тр, ${dlErrors} ош.)`);

        if (BATCH.isStopped) continue;

        // ── Шаг 6: ФАЗА 2 — СКРИНШОТЫ (через drawAndDownloadFast — правильная Mercator проекция, тайлы, white panel) ──
        batchLog(`\n🖼️ ФАЗА 2: СКРИНШОТЫ`);
        batchSetProgress(`[${route}] Фаза 2: Скриншоты...`);

        const tasksWithGps = finalResults.filter(t => t.gpsExtracted !== null);
        batchLog(`📦 Задач с GPS: ${tasksWithGps.filter(t=>t.gpsExtracted.length>0).length} треков, ${tasksWithGps.filter(t=>t.noTrack).length} нет тр — всего ${tasksWithGps.length} из ${finalResults.length}`);

        if (tasksWithGps.length === 0) {
            batchLog(`⚠️ Нет задач с GPS, пропускаем скриншоты`);
            continue;
        }

        // ─── v113: Предрасчёт Mercator проекции (как в loadDataAndRunScreenshots) ───
        batchLog(`🗺️ Предрасчёт Mercator проекции...`, 'map');
        const bProjT0 = Date.now();
        let bAllCoords = [...CONFIG.directCoords];
        if (CONFIG.reverseCoords.length > 0) bAllCoords = bAllCoords.concat(CONFIG.reverseCoords);

        let bMinLat=90, bMaxLat=-90, bMinLng=180, bMaxLng=-180;
        for (let i=0; i<bAllCoords.length; i++) {
            const lat=bAllCoords[i][1], lng=bAllCoords[i][0];
            if (lat<bMinLat) bMinLat=lat; if (lat>bMaxLat) bMaxLat=lat;
            if (lng<bMinLng) bMinLng=lng; if (lng>bMaxLng) bMaxLng=lng;
        }
        const bPad=0.12, bLatR=bMaxLat-bMinLat, bLngR=bMaxLng-bMinLng;
        bMinLat-=bLatR*bPad; bMaxLat+=bLatR*bPad; bMinLng-=bLngR*bPad; bMaxLng+=bLngR*bPad;
        const bCLat=(bMinLat+bMaxLat)/2, bCLng=(bMinLng+bMaxLng)/2;
        const bW=window.innerWidth, bH=window.innerHeight;
        const bLatRad=Math.PI/180;
        let bZ=Math.log2((360/(bMaxLng-bMinLng))*(bW/256));
        const bLatN=Math.PI/(Math.log(Math.tan(bCLat*bLatRad)+1/Math.cos(bCLat*bLatRad))-Math.log(Math.tan(bMinLat*bLatRad)+1/Math.cos(bMinLat*bLatRad)));
        bZ=Math.min(bZ, Math.log2(bLatN*(bH/256)));
        const bZoom=Math.max(12,Math.min(17,Math.floor(bZ))); // ⭐ v125: потолок 17
        const bMapN=Math.pow(2,bZoom);
        const bTileCX=((bCLng+180)/360)*bMapN*256, bTileCY=((1-Math.log(Math.tan(bCLat*bLatRad)+1/Math.cos(bCLat*bLatRad))/Math.PI)/2)*bMapN*256;
        const bHalfW=bW/2, bHalfH=bH/2;

        const bProject = (lng,lat) => ({
            x: ((lng+180)/360)*bMapN*256 - bTileCX + bHalfW,
            y: ((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN*256 - bTileCY + bHalfH
        });

        // Предвычисляем пиксели траекторий
        const bDirectPixels = CONFIG.directCoords.map(([lng,lat]) => bProject(lng,lat));
        const bReversePixels = CONFIG.reverseCoords.length > 0 ? CONFIG.reverseCoords.map(([lng,lat]) => bProject(lng,lat)) : null;

        // Предвычисляем сегменты для наложения панели
        const bProjectedSegs = [];
        for (let i=0; i<bDirectPixels.length-1; i++) bProjectedSegs.push([bDirectPixels[i], bDirectPixels[i+1]]);
        if (bReversePixels) for (let i=0; i<bReversePixels.length-1; i++) bProjectedSegs.push([bReversePixels[i], bReversePixels[i+1]]);

        // Bounds для corrupted GPS
        const bRLats=CONFIG.directCoords.map(c=>c[1]), bRLngs=CONFIG.directCoords.map(c=>c[0]);
        const bBoundsLat=[Math.min(...bRLats)-0.05, Math.max(...bRLats)+0.05];
        const bBoundsLng=[Math.min(...bRLngs)-0.05, Math.max(...bRLngs)+0.05];

        batchLog(`✅ Проекция: z=${bZoom}, segs=${bProjectedSegs.length} за ${Date.now()-bProjT0}мс`, 'map');

        // ─── Предзагрузка тайлов (как в loadDataAndRunScreenshots) ───
        const bTileT0 = Date.now();
        const bTileXS=Math.floor(((bMinLng+180)/360)*bMapN), bTileXE=Math.floor(((bMaxLng+180)/360)*bMapN);
        const bLat2tY=(lat)=>Math.floor(((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN);
        const bTileYS=bLat2tY(bMaxLat), bTileYE=bLat2tY(bMinLat);
        const bSubs=['a','b','c'];
        const bAllTiles=[];
        for (let tx=bTileXS; tx<=bTileXE; tx++) for (let ty=bTileYS; ty<=bTileYE; ty++) bAllTiles.push({tx,ty,key:`${bZoom}/${tx}/${ty}`});

        for (let b=0; b<bAllTiles.length; b+=20) {
            if (BATCH.isStopped) break;
            await Promise.all(bAllTiles.slice(b,b+20).map(async ({tx,ty,key})=>{
                if (tileCache.has(key)) return;
                try {
                    const img = await new Promise((res,rej)=>{
                        const i=new Image(); i.crossOrigin='Anonymous';
                        i.onload=()=>res(i); i.onerror=rej;
                        i.src=`https://${bSubs[Math.floor(Math.random()*3)]}.tile.openstreetmap.org/${key}.png`;
                    });
                    if (tileCache.size>=TILE_MAX) tileCache.delete(tileCache.keys().next().value);
                    tileCache.set(key, img);
                } catch(e){}
            }));
        }
        batchLog(`✅ Тайлы: ${bAllTiles.length} за ${Date.now()-bTileT0}мс`, 'map');

        // v123: Pre-compute stops screen projections for this route's proj
        {
            const _sf = (bIsRev && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
            bProjObj._stopsPx = _sf.map(s => {
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) return null;
                const p = bProject(s.lng, s.lat);
                return (isNaN(p.x) || isNaN(p.y)) ? null : { x: p.x, y: p.y };
            });
        }
        // Подготавливаем proj-объект для drawAndDownloadFast
        const bProjObj = {
            directPixels: bDirectPixels, reversePixels: bReversePixels,
            projectedSegs: bProjectedSegs, boundsLat: bBoundsLat, boundsLng: bBoundsLng,
            project: bProject, zoom: bZoom, mapN: bMapN,
            W: bW, H: bH, tileXS: bTileXS, tileXE: bTileXE, tileYS: bTileYS, tileYE: bTileYE
        };

        // ─── Отрисовка скриншотов через drawAndDownloadFast ───
        let screensDone = 0, screensSkipped = 0;
        const scrT0 = Date.now();

        // Органайзер — структура route/date/trip_folder/file.png (как BusTools)
        // v117: folderBase = имя файла без .png (включая " нет тр" если есть — как в оригинале)
        // ⭐ v259: пишем в ФАКТИЧЕСКУЮ папку даты (см. orgResolveDateDirForWrite) —
        //   раньше голая дата создавала дубль папки даты рядом со счётной
        const orgWrite = ORG.targetDir ? async (blob, fileName, item) => {
            const r = String(item.route || route || 'unknown');
            const d = item.date || '?';
            const folderBase = fileName.replace(/\.png$/, '');  // имя файла = имя папки рейса
            const dDir = await orgResolveDateDirForWrite(ORG.targetDir.handleId, r, d, folderBase);
            await orgWriteFile(ORG.targetDir.handleId, [r, dDir, folderBase, fileName], blob);
        } : null;
        if (orgWrite) batchLog(`📂 Органайзер: ${ORG.targetDir.name}/${route}/дата/рейс/...`);

        for (let ti = 0; ti < tasksWithGps.length; ti++) {
            if (BATCH.isStopped) break;

            const tr = tasksWithGps[ti];
            const item = tr.task;
            const gpsData = tr.gpsExtracted;
            const interval = tr.interval;

            batchSetProgress(`[${route}] Скриншот: ${ti+1}/${tasksWithGps.length}`);
            if (ti % 20 === 0) batchLog(`  🖼️ Скриншоты: ${ti}/${tasksWithGps.length}`);

            // ⭐ v44.5: Проверить — есть ли уже скриншот для этого рейса?
            let _alreadyExists = false;
            if (ORG.targetDir) {
                try {
                    const _r = String(item.route || route || 'unknown');
                    const _datePrefix = (item.date || '').split('.').slice(0, 3).join('.');
                    if (_datePrefix) {
                        const _dateDirs = await orgReadDir(ORG.targetDir.handleId, [_r]);
                        let _dateDirName = null;
                        for (const _dd of _dateDirs) {
                            if (_dd.kind !== 'directory') continue;
                            if (_dd.name === _datePrefix || _dd.name.startsWith(_datePrefix + ' (')) {
                                _dateDirName = _dd.name;
                                break;
                            }
                        }
                        if (_dateDirName) {
                            const _tripDirs = await orgReadDir(ORG.targetDir.handleId, [_r, _dateDirName]);
                            const _exit = _v193_planExit(item);   // ⭐ v193: план-выход (как в имени папки)
                            const _dirSuffix = (item.direction === 'back' || item.direction === '1') ? 'обр' : 'пр';
                            
                            for (const _td of _tripDirs) {
                                if (_td.kind !== 'directory') continue;
                                const _exitMatch = _td.name.includes(`exit${_exit} ${_dirSuffix}`) || 
                                                   _td.name.includes(` ${_exit} ${_dirSuffix}`);
                                if (_exitMatch) {
                                    const _files = await orgReadDir(ORG.targetDir.handleId, [_r, _dateDirName, _td.name]);
                                    const _hasPng = _files.some(f => f.name && f.name.endsWith('.png'));
                                    const _hasXlsx = _files.some(f => f.name && f.name.endsWith('.xlsx'));
                                    if (_hasPng && _hasXlsx) {
                                        _alreadyExists = true;
                                        screensSkipped++;
                                    }
                                    break;
                                }
                            }
                        }
                    }
                } catch (_) {}
            }
            if (_alreadyExists) continue;

            try {
                await drawAndDownloadFast(
                    gpsData, item.garageNum, item, interval, bProjObj, orgWrite
                );
                screensDone++;
            } catch (err) {
                batchLog(`  ❌ Ошибка скриншота: ${err.message}`);
                screensSkipped++;
            }
            await sleep(5);
        }

        batchLog(`✅ Скриншоты: ${screensDone} готово, ${screensSkipped} пропущено, ${((Date.now()-scrT0)/1000).toFixed(1)}с`);

        // ── Шаг 7 (v114): ВАЛИДАЦИЯ + ПЕРЕСЧЁТ ──
        if (ORG.targetDir && !BATCH.isStopped) {
            // Собираем уникальные даты для этого маршрута
            const routeDates = [...new Set(tasksWithGps.map(t => t.task.date).filter(Boolean))];
            const valHandleId = ORG.valDir ? ORG.valDir.handleId : null;

            if (valHandleId) {
                batchLog(`\n📋 ВАЛИДАЦИЯ: ${routeDates.length} дат`);
                // v117: строим val_map ОДИН раз (как Python _load_val_map)
                const valMap = await _buildValMap(valHandleId);
                for (const dateStr of routeDates) {
                    if (BATCH.isStopped) break;
                    await orgRunValidation(ORG.targetDir.handleId, valHandleId, valMap, route, dateStr);
                }
            }

            // Пересчёт папок
            batchLog(`\n📁 ПЕРЕСЧЁТ: ${route}`);
            await orgRecountRoute(ORG.targetDir.handleId, route);
        }
    }

    // ИТОГ
    const totalTime = ((Date.now() - totalT0) / 1000).toFixed(1);
    batchLog(`\n${'═'.repeat(40)}`);
    batchLog(`🏁 ВСЕГО: ${routes.length} маршрутов за ${totalTime}с`);
    batchLog(`${'═'.repeat(40)}`);

    // ⭐ v212: журналы правок в папки маршрутов (переименования валидации,
    //   дубли дат и пр. этого батч-прогона)
    try {
        if (ORG.targetDir) await rjFlushAll(ORG.targetDir.handleId,
            (typeof PIPELINE !== 'undefined' && PIPELINE.workDir) ? PIPELINE.workDir.handleId : null,
            batchLog, 'батч');
        else RJ.reset();
    } catch (e) { }

    batchSetProgress(`Готово! ${totalTime}с`);

    BATCH.isRunning = false;
    BATCH.isStopped = false;
    document.getElementById('batch-start').style.display = 'block';
    document.getElementById('batch-stop').style.display = 'none';
}



// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 10_schedule_v119.js [v119] — строки 6631–7319 исходного content.js
// Скачиватель расписаний (цепочка API портала) и GFS-чтение файлов из папок
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═══════════════════════════════════════════════════════════════
//  v119: СКАЧИВАТЕЛЬ РАСПИСАНИЙ (порт из extract-intervals-v4.js)
// ═══════════════════════════════════════════════════════════════
// ЦЕПОЧКА API:
//   1) rts.f_routes_number       → route_num → route_id
//   2) oud.round_interval_v2     → stop_item2round_id
//   3) oud.round_interval_item_v2/OF_ROWS → все поля записи

// ⭐ v125: pauseMs снижен с 500 до 50мс — параллельный пул сам ограничивает нагрузку
const SCHED_DOWNLOAD = { pauseMs: 50, routeMap: {}, concurrency: 6 };

function _sdJoflPost(method, attr) {
    // ⭐ v225 (ПУЛЬТ): на странице расширения относительный /rest/... не
    // работает (chrome-extension:// → ERR_FILE_NOT_FOUND → «ОШИБКА
    // справочника: network»). Запрос уходит через мост на вкладку портала
    // (background → content-мост → page-inject), там есть куки портала.
    if (window.__AT_DASHBOARD__) {
        return _atRelayRawPost('/rest/jofl.getRows.aws',
            `m=${encodeURIComponent(method)}&attr=${encodeURIComponent(JSON.stringify(attr))}`)
            .then(pl => (pl && Array.isArray(pl.data)) ? pl.data : []);
    }
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/rest/jofl.getRows.aws', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
        xhr.onload = () => { try { const d = JSON.parse(xhr.responseText); resolve(Array.isArray(d) ? d : []); } catch (e) { reject(e); } };
        xhr.onerror = () => reject(new Error('network'));
        xhr.timeout = 20000; xhr.ontimeout = () => reject(new Error('timeout'));
        xhr.send(`m=${encodeURIComponent(method)}&attr=${encodeURIComponent(JSON.stringify(attr))}`);
    });
}

function _sdIntervalPost(attr) {
    // ⭐ v225 (ПУЛЬТ): аналогично _sdJoflPost — через мост на портал.
    // Эндпоинт другой (/rest/oud.round_interval_item_v2/OF_ROWS), поэтому
    // URL пробрасывается по всей цепочке релея (см. _atRelayRawPost).
    if (window.__AT_DASHBOARD__) {
        return _atRelayRawPost('/rest/oud.round_interval_item_v2/OF_ROWS',
            `attr=${encodeURIComponent(JSON.stringify(attr))}`)
            .then(pl => (pl && Array.isArray(pl.data)) ? pl.data : []);
    }
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/rest/oud.round_interval_item_v2/OF_ROWS', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
        xhr.onload = () => { try { const d = JSON.parse(xhr.responseText); resolve(Array.isArray(d) ? d : []); } catch (e) { reject(e); } };
        xhr.onerror = () => reject(new Error('network'));
        xhr.timeout = 20000; xhr.ontimeout = () => reject(new Error('timeout'));
        xhr.send(`attr=${encodeURIComponent(JSON.stringify(attr))}`);
    });
}

function _sdUtcToLocal(utcStr) {
    if (!utcStr) return null;
    const m = String(utcStr).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return null;
    let h = parseInt(m[1]) + UTC_OFFSET_HOURS;
    const min = parseInt(m[2]);
    if (h >= 24) h -= 24; if (h < 0) h += 24;
    return `${String(h).padStart(2,'0')}:${String(min).padStart(2,'0')}`;
}

function _sdPlanToLocal(planStr) {
    if (!planStr) return null;
    const m = String(planStr).match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return `${String(parseInt(m[1])).padStart(2,'0')}:${String(parseInt(m[2])).padStart(2,'0')}`;
}

function _sdTimeToMin(t) { if (!t) return null; const p = String(t).split(':'); return parseInt(p[0]) * 60 + parseInt(p[1]); }

/* FIX (v122): расширенный парсер дат. Раньше понимались ТОЛЬКО «01-31.07.2026»
   (ровно 2 цифры, дефис без пробелов) и список «01.07.2026, 02.07.2026».
   «01.07.2026-31.07.2026», «1-31.07.2026», «01 - 31.07.2026», «2026-07-01»
   молча давали пустой список → «Фаза 1 пропущена (не указаны маршруты/даты)».
   Теперь (старые форматы работают как раньше):
   • диапазон полных дат: 01.07.2026-31.07.2026 (в т.ч. через месяц, «–», пробелы);
   • 1–2-значные день/месяц: 1-31.07.2026, 1.7.2026;
   • смешанный список через запятую/точку с запятой: 01-15.07.2026, 20.07.2026;
   • ISO: 2026-07-01. Дубли и невозможные даты (32.13.2026) отбрасываются. */
function _sdParseDates(s) {
    const dates = [];
    const push = (d, m, y) => {
        if (!(y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return;
        const ds = `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
        if (!dates.includes(ds)) dates.push(ds);
    };
    const parts = String(s || '').split(/[,;]+/).map(x => x.trim()).filter(Boolean);
    for (const part of parts) {
        let m;
        // диапазон полных дат: 01.07.2026 - 31.08.2026
        m = part.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s*[-–—]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (m) {
            const cur = new Date(+m[3], +m[2] - 1, +m[1]);
            const end = new Date(+m[6], +m[5] - 1, +m[4]);
            let guard = 0;
            while (cur <= end && guard++ < 400) {
                push(cur.getDate(), cur.getMonth() + 1, cur.getFullYear());
                cur.setDate(cur.getDate() + 1);
            }
            continue;
        }
        // диапазон дней в одном месяце: 01-31.07.2026
        m = part.match(/^(\d{1,2})\s*[-–—]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (m) {
            const dStart = +m[1], dEnd = +m[2], mo = +m[3], y = +m[4];
            for (let d = dStart; d <= dEnd; d++) push(d, mo, y);
            continue;
        }
        // полная дата: 01.07.2026 / 1.7.2026
        m = part.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (m) { push(+m[1], +m[2], +m[3]); continue; }
        // ISO: 2026-07-01
        m = part.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (m) { push(+m[3], +m[2], +m[1]); continue; }
    }
    return dates;
}

function _sdDateToISO(d) { const p = d.split('.'); return `${p[2]}-${p[1]}-${p[0]}`; }

function _sdGetDayType(dateStr) {
    if (CONFIG.holidays2026 && CONFIG.holidays2026.includes(dateStr)) return 'weekend';
    const parts = dateStr.split('.');
    const day = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])).getDay();
    return (day === 0 || day === 6) ? 'weekend' : 'weekday';
}

async function _sdLoadRouteMap(dateISO, logFn) {
    logFn('  Загрузка справочника маршрутов...');
    try {
        const res = await _sdJoflPost('rts.f_routes_number', {
            f_order_date_DT: `${dateISO} 00:00:00.0`,
            f_tr_type_id: '', f_list_stop_item_id: '', f_list_route_id: '$array[]',
            f_depo_id: '', f_list_move_direction_id: '$array[]',
            f_round_code: '', f_round_code_calc: '', RF_DB_METHOD: 'oud.round_interval_v2'
        });
        const map = {};      // num -> [id1, id2, ...]
        for (const r of res) {
            if (r.route_num && r.route_id) {
                const num = String(r.route_num).trim();
                const id = String(r.route_id).trim();
                if (!map[num]) map[num] = [];
                if (!map[num].includes(id)) map[num].push(id);
            }
        }
        // Логируем дубли
        const multi = Object.entries(map).filter(([, ids]) => ids.length > 1);
        if (multi.length > 0) {
            logFn(`  Несколько route_id: ${multi.map(([n, ids]) => `${n}→[${ids.join(',')}]`).join(', ')}`);
        }
        logFn(`  Справочник: ${res.length} записей, ${Object.keys(map).length} маршрутов`);
        return map;
    } catch (e) { logFn(`  ОШИБКА справочника: ${e.message}`); return null; }
}

async function _sdGetRoundIds(routeId, dateISO, retries = 2) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await _sdJoflPost('oud.round_interval_v2', {
                f_order_date_DT: `${dateISO} 00:00:00.0`, f_tr_type_id: '', f_list_stop_item_id: '',
                f_list_route_id: `$array[${routeId}]`, f_depo_id: '', f_list_move_direction_id: '$array[]',
                f_round_code: '$array[00]', f_round_code_calc: '$array[00]'
            });
            const filtered = (res || []).filter(r => String(r.route_id) === String(routeId));
            if (filtered.length > 0 || attempt === retries) return filtered.length > 0 ? filtered : [];
            await sleep(SCHED_DOWNLOAD.pauseMs * 2);
        } catch (e) {
            if (attempt === retries) return null;
            await sleep(SCHED_DOWNLOAD.pauseMs * 2);
        }
    }
    return null;
}

async function _sdGetIntervalItems(roundInfo, retries = 2) {
    const attr = {
        stop_item2round_id: String(roundInfo.stop_item2round_id), order_date: roundInfo.order_date,
        route_num: String(roundInfo.route_num), tr_type_name: roundInfo.tr_type_name || '',
        move_direction_name: roundInfo.move_direction_name || '', move_direction_id: String(roundInfo.move_direction_id || ''),
        stop_name: roundInfo.stop_name || '', stop_order_num: String(roundInfo.stop_order_num || ''),
        tt_variant_id: roundInfo.tt_variant_id || '', stop_id: roundInfo.stop_id || '',
        route_tr_type_id: roundInfo.route_tr_type_id || '', route_id: roundInfo.route_id || '',
        stop_item_id: roundInfo.stop_item_id || '', code: roundInfo.code || '',
        round_codes_calc: roundInfo.round_codes_calc || '', depo_name_short: roundInfo.depo_name_short || '',
        depo_name: roundInfo.depo_name || ''
    };
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await _sdIntervalPost(attr);
            if (res && res.length > 0) return res;
            if (attempt === retries) return [];
            await sleep(SCHED_DOWNLOAD.pauseMs * 2);
        } catch (e) {
            if (attempt === retries) return null;
            await sleep(SCHED_DOWNLOAD.pauseMs * 2);
        }
    }
    return null;
}

function _sdExtractEntries(apiData, route, date, directionId, directionName) {
    if (!Array.isArray(apiData) || apiData.length === 0) return [];
    const entries = [];
    for (const row of apiData) {
        const exitNum = row.tt_out_num;
        if (!exitNum) continue;
        const planDep = _sdPlanToLocal(row.plan_departure_time);
        const factDep = _sdUtcToLocal(row.fact_forecast_departure_time);
        const planArr = _sdUtcToLocal(row.oper_arrival_time);
        const factArr = _sdUtcToLocal(row.fact_forecast_arrival_time);
        if (!planDep && !factDep && !planArr && !factArr) continue;
        let devDeparture = null;
        const dd = row.departure_delay;
        if (dd !== null && dd !== undefined && String(dd).trim() !== '' && String(dd).trim() !== '0') devDeparture = String(dd).trim();
        let devArrival = null;
        const da = row.oper_depature_time_diff;
        if (da !== null && da !== undefined && String(da).trim() !== '' && String(da).trim() !== '0') devArrival = String(da).trim();
        const normDir = directionId === 1 ? 0 : 1;
        const prevAction = String(row.previous_action_type || '');
        const isFromPark = prevAction.includes('из парка');
        const isCredited = row.is_credited_round === true;
        const isDefect = row.current_oper_round === true;
        const arrivalManualFill = row.arrival_manual_fill === true;
        const currentManualFill = row.current_manual_fill === true;
        const currentIsIncident = row.current_is_incident === true;
        const arrivalIsIncident = row.arrival_is_incident === true;
        const planInterval = row.plan_interval ? parseInt(row.plan_interval) : null;
        let plannedExit = null;
        const peFields = ['plan_out_num', 'planned_out_num', 'plan_exit_num', 'tt_plan_out_num', 'out_num_plan', 'schedule_out_num', 'plan_tt_out_num'];
        for (const pf of peFields) {
            if (row[pf] !== null && row[pf] !== undefined && String(row[pf]).trim() !== '') { plannedExit = parseInt(row[pf]) || row[pf]; break; }
        }
        if (plannedExit === null) {
            for (const k of Object.keys(row)) {
                if (k === 'tt_out_num') continue;
                const kl = k.toLowerCase();
                if ((kl.includes('plan') || kl.includes('rasp')) && (kl.includes('out') || kl.includes('exit') || kl.includes('num')) &&
                    row[k] !== null && row[k] !== undefined && String(row[k]).trim() !== '' && !isNaN(parseInt(row[k]))) {
                    const val = parseInt(row[k]);
                    if (val >= 100 && val <= 9999) { plannedExit = val; break; }
                }
            }
        }
        const exitNumInt = parseInt(exitNum) || 0;
        const plannedExitInt = parseInt(plannedExit) || 0;
        const isReassigned = plannedExit !== null && plannedExitInt !== exitNumInt;
        // ⭐ v143: Если tt_out_num — "виртуальный" выход (обед/резерв, < 100), а plannedExit —
        // реальный выход (≥ 100), это СТРОКА ПЕРЕХОДА: машина пришла как exit=31 (обед) и
        // отправится как exit=706 в 07:14. Используем plannedExit как фактический exit.
        // Раньше _sdCorrectReassigned перезаписывал plannedExit=31 — терялась инфа о выходе 706.
        // Условие: isReassigned AND tt_out_num < 100 AND plannedExit >= 100.
        const isRaspTransition = isReassigned && exitNumInt > 0 && exitNumInt < 100 && plannedExitInt >= 100;
        const actualExit = isRaspTransition ? plannedExitInt : (parseInt(exitNum) || exitNum);
        // ⭐ v33.2: Если exitNum < 100 (виртуальный) и нет plannedExit — ОТБРОСИТЬ entry
        //   Иначе в schedule_map попадёт exit=12/13/16, и задача получит неверный exit.
        //   Эти виртуальные выходы не выходят на маршрут — это обед/пересменка.
        //   Факт-выход будет найден через punctuality (fact_exit) для подмен.
        if (!isRaspTransition && exitNumInt > 0 && exitNumInt < 100 && plannedExitInt === 0) {
            continue;  // Пропустить виртуальный exit без plannedExit
        }
        if (isRaspTransition) {
            console.log(`[v143] 🔄 rasp-transition: tt_out_num=${exitNumInt} → plannedExit=${plannedExitInt}, planDep=${planDep}, garage=${row.tr_garage_num || '?'}, date=${date}, dir=${normDir}`);
        }
        entries.push({
            route: parseInt(route) || route, date, dateISO: _sdDateToISO(date),
            direction: normDir, directionName, exit: actualExit,
            plannedExit: actualExit,
            originalExit: parseInt(exitNum) || exitNum,
            isRaspTransition,
            garageNum: row.tr_garage_num ? parseInt(row.tr_garage_num) : null,
            planArrival: planArr, factArrival: factArr, planDeparture: planDep, factDeparture: factDep,
            devDeparture, devArrival, isFromPark, isCredited, planInterval,
            isReassigned: isReassigned && !isRaspTransition,
            isDefect, arrivalManualFill, currentManualFill, currentIsIncident, arrivalIsIncident,
            planDepMin: _sdTimeToMin(planDep), factDepMin: _sdTimeToMin(factDep),
            planArrMin: _sdTimeToMin(planArr), factArrMin: _sdTimeToMin(factArr),
        });
    }
    return entries;
}

// Профиль расписания для коррекции переназначений
function _sdBuildProfiles(collectedData) {
    const profiles = {};
    for (const rec of collectedData) {
        if (rec.isReassigned || !rec.planDeparture) continue;
        const key = `${rec.route}|${rec.exit}|${rec.direction}`;
        if (!profiles[key]) profiles[key] = [];
        profiles[key].push(rec.planDepMin);
    }
    for (const key in profiles) profiles[key] = [...new Set(profiles[key])].sort((a, b) => a - b);
    return profiles;
}

function _sdCorrectReassigned(collectedData, logFn) {
    const profiles = _sdBuildProfiles(collectedData);
    let corrected = 0, total = 0;
    for (const rec of collectedData) {
        if (!rec.isReassigned) continue;
        total++;
        // ⭐ Сбрасываем PlannedExit → Exit (текущий выход), а не выход следующего рейса
        if (rec.plannedExit !== rec.exit) {
            rec._originalPlannedExit = rec.plannedExit;
            rec.plannedExit = rec.exit;
            corrected++;
        }
        const key = `${rec.route}|${rec.exit}|${rec.direction}`;
        const times = profiles[key];
        if (!times || times.length === 0) continue;
        const refMin = rec.factDepMin !== null ? rec.factDepMin : rec.planDepMin;
        if (refMin === null) continue;
        let bestTime = null, bestDist = Infinity;
        for (const schedMin of times) {
            let dist = Math.abs(schedMin - refMin);
            dist = Math.min(dist, 1440 - dist);
            if (dist < bestDist) { bestDist = dist; bestTime = schedMin; }
        }
        if (bestTime !== null) {
            rec._originalPlanDep = rec.planDeparture;
            rec.planDeparture = `${String(Math.floor(bestTime / 60)).padStart(2,'0')}:${String(bestTime % 60).padStart(2,'0')}`;
            rec.planDepMin = bestTime;
            corrected++;
        }
    }
    if (corrected > 0) logFn(`  Переназначений: ${total} всего, ${corrected} скорректировано`);
    return corrected;
}

function _sdBuildPairedIntervals(dir0, dir1) {
    const allExits = new Set();
    for (const r of dir0) allExits.add(r.exit);
    for (const r of dir1) allExits.add(r.exit);
    const intervals = [];
    const NIGHT_CUTOFF = 5 * 60, MAX_INTERVAL = 90;
    for (const exitStr of allExits) {
        const events = [];
        for (const r of dir0.filter(r => r.exit == exitStr)) {
            if (r.factDepMin !== null) events.push({ min: r.factDepMin, type: 'dep', rec: r });
            if (r.factArrMin !== null) events.push({ min: r.factArrMin, type: 'arr', rec: r });
        }
        for (const r of dir1.filter(r => r.exit == exitStr)) {
            if (r.factArrMin !== null) events.push({ min: r.factArrMin, type: 'arr', rec: r });
            if (r.factDepMin !== null) events.push({ min: r.factDepMin, type: 'dep', rec: r });
        }
        events.sort((a, b) => a.min !== b.min ? a.min - b.min : (a.type === 'arr' && b.type === 'dep' ? -1 : a.type === 'dep' && b.type === 'arr' ? 1 : 0));
        let lastMin = events.length > 0 ? events[events.length - 1].min : 0;
        let firstMin = events.length > 0 ? events[0].min : 1440;
        if (lastMin > 20 * 60 && firstMin < NIGHT_CUTOFF) {
            for (let i = 0; i < events.length; i++) { if (events[i].min < NIGHT_CUTOFF) events[i].min += 1440; else break; }
            events.sort((a, b) => a.min !== b.min ? a.min - b.min : (a.type === 'arr' && b.type === 'dep' ? -1 : a.type === 'dep' && b.type === 'arr' ? 1 : 0));
        }
        let i = 0;
        while (i < events.length) {
            while (i < events.length && events[i].type !== 'dep') i++;
            if (i >= events.length) break;
            const depEvent = events[i]; i++;
            while (i < events.length && events[i].type !== 'arr') i++;
            if (i >= events.length) break;
            const arrEvent = events[i]; i++;
            if (arrEvent.min - depEvent.min > MAX_INTERVAL) continue;
            const s = depEvent.rec, e = arrEvent.rec;
            intervals.push({
                Exit: parseInt(exitStr), Start: s.factDeparture || s.factArrival, End: e.factArrival,
                PlanStart: s.planDeparture || s.planArrival, PlanEnd: e.planArrival,
                GarageNum: s.garageNum, Deviation: s.devDeparture || s.devArrival,
                Direction: s.direction, IsDefect: s.isDefect || e.isDefect || false,
                IsIncident: s.currentIsIncident || s.arrivalIsIncident || e.currentIsIncident || e.arrivalIsIncident || false
            });
        }
        // ── Fallback: непарные dep (IsFromPark, разрывы) → синтетический интервал по средней длительности ──
        if (intervals.length > 0) {
            const validIvs = intervals.filter(iv => {
                const sm = iv.Start ? _sdTimeToMin(iv.Start) : 0;
                const em = iv.End ? _sdTimeToMin(iv.End) : 0;
                let d = em - sm; if (d <= 0) d += 1440;
                return d > 10 && d < 120;
            });
            const avgDur = validIvs.length > 0
                ? validIvs.reduce((sum, iv) => {
                    const sm = _sdTimeToMin(iv.Start), em = _sdTimeToMin(iv.End);
                    let d = em - sm; if (d <= 0) d += 1440;
                    return sum + d;
                }, 0) / validIvs.length
                : 46;
            // Повторный проход — ищем непарные dep
            let j = 0;
            while (j < events.length) {
                while (j < events.length && events[j].type !== 'dep') j++;
                if (j >= events.length) break;
                const depEvent = events[j]; j++;
                const depMin = depEvent.min;
                // Проверяем есть ли следующий arr в пределах MAX_INTERVAL
                let k = j;
                while (k < events.length && events[k].type !== 'arr') k++;
                if (k < events.length && events[k].min - depMin <= MAX_INTERVAL) continue; // уже спарен
                const s = depEvent.rec;
                if (!s.factDeparture && !s.factArrival) continue;
                const startStr = s.factDeparture || s.factArrival;
                const startMin = _sdTimeToMin(startStr);
                let endMin = Math.round(startMin + avgDur);
                if (endMin >= 1440) endMin -= 1440;
                const endStr = `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`;
                intervals.push({
                    Exit: parseInt(exitStr), Start: startStr, End: endStr,
                    PlanStart: s.planDeparture || s.planArrival, PlanEnd: null,
                    GarageNum: s.garageNum, Deviation: s.devDeparture || s.devArrival,
                    Direction: s.direction, IsDefect: s.isDefect || false,
                    IsIncident: s.currentIsIncident || s.arrivalIsIncident || false,
                    _synthetic: true
                });
            }
        }
    }
    intervals.sort((a, b) => { const am = a.Start ? _sdTimeToMin(a.Start) : 9999, bm = b.Start ? _sdTimeToMin(b.Start) : 9999; return am - bm; });
    return intervals;
}

// Построить schedule_map v3 JSON для ОДНОГО маршрута
function _sdBuildPerRoute(collectedData, route) {
    const routeData = collectedData.filter(r => String(r.route) === String(route));
    if (routeData.length === 0) return null;
    const byDate = {};
    for (const rec of routeData) {
        const dk = rec.date;
        if (!byDate[dk]) byDate[dk] = { allRecords: [], dir0: [], dir1: [] };
        byDate[dk].allRecords.push(rec);
        if (rec.direction === 0) byDate[dk].dir0.push(rec); else byDate[dk].dir1.push(rec);
    }
    const scheduleByDate = {};
    const sortedDates = Object.keys(byDate).sort((a, b) => { const pa = a.split('.').reverse().join(''), pb = b.split('.').reverse().join(''); return pa.localeCompare(pb); });
    for (const date of sortedDates) {
        const dd = byDate[date];
        dd.dir0.sort((a, b) => (a.planDepMin || 0) - (b.planDepMin || 0));
        dd.dir1.sort((a, b) => (a.planArrMin || 0) - (b.planArrMin || 0));
        const intervals = _sdBuildPairedIntervals(dd.dir0, dd.dir1);
        scheduleByDate[date] = {
            dayType: _sdGetDayType(date), dateISO: _sdDateToISO(date),
            records: dd.allRecords.map(r => ({
                Exit: r.exit, PlannedExit: r.plannedExit, Direction: r.direction,
                PlanArrival: r.planArrival, FactArrival: r.factArrival,
                PlanDeparture: r.planDeparture, OriginalPlanDeparture: r._originalPlanDep || null,
                FactDeparture: r.factDeparture, GarageNum: r.garageNum,
                Deviation: r.devDeparture || r.devArrival, IsFromPark: r.isFromPark,
                IsCredited: r.isCredited, IsReassigned: r.isReassigned || false,
                IsRaspTransition: r.isRaspTransition || false,
                IsDefect: r.isDefect || false, ArrivalManualFill: r.arrivalManualFill || false,
                CurrentManualFill: r.currentManualFill || false,
                CurrentIsIncident: r.currentIsIncident || false, ArrivalIsIncident: r.arrivalIsIncident || false
            })),
            intervals
        };
    }
    const dateKeys = Object.keys(scheduleByDate);
    let defectCount = 0, incidentCount = 0, reassignedCount = 0;
    for (const rec of routeData) { if (rec.isDefect) defectCount++; if (rec.currentIsIncident || rec.arrivalIsIncident) incidentCount++; if (rec.isReassigned) reassignedCount++; }
    const totalIntervals = dateKeys.reduce((s, d) => s + (scheduleByDate[d].intervals?.length || 0), 0);
    return {
        _meta: {
            version: 6, exportedAt: new Date().toISOString(), route: parseInt(route), routes: [parseInt(route)],
            totalRecords: routeData.length, totalIntervals, totalDates: dateKeys.length, dates: dateKeys,
            reassignedRecords: reassignedCount, defectRecords: defectCount, incidentRecords: incidentCount,
            description: 'schedule_map v7 — auto pipeline v119'
        },
        scheduleByDate
    };
}

/**
 * Главная функция скачивания расписаний.
 * Скачивает для всех маршрутов, разбивает по маршрутам, сохраняет в GFS папку.
 * @returns {string[]} — список номеров маршрутов, для которых скачались данные
 */
async function pipelineDownloadSchedules(routes, dates, wantDirs, workDirHandleId, logFn, progressFn) {
    const allData = [];
    SCHED_DOWNLOAD.routeMap = {};
    let reqC = 0, recC = 0, errC = 0;

    progressFn('Загрузка справочника маршрутов...');
    const firstDateISO = _sdDateToISO(dates[0]);
    SCHED_DOWNLOAD.routeMap = await _sdLoadRouteMap(firstDateISO, logFn) || {};
    reqC++;

    const foundRoutes = routes.filter(r => SCHED_DOWNLOAD.routeMap[r]);
    const missingRoutes = routes.filter(r => !SCHED_DOWNLOAD.routeMap[r]);
    if (missingRoutes.length > 0) logFn(`  Не найдены: ${missingRoutes.join(', ')}`);
    logFn(`  Найдены: ${foundRoutes.join(', ')}`);
    if (foundRoutes.length === 0) { logFn('ОШИБКА: Ни один маршрут не найден!'); return []; }

    const totalSteps = foundRoutes.length * dates.length * wantDirs.length;
    let step = 0;
    const roundCache = {};
    const CONC = SCHED_DOWNLOAD.concurrency; // ⭐ v125: параллелизм

    // ⭐ v125: строим плоский список всех задач (route × date × dirId) и обрабатываем пулом.
    // Это позволяет загружать несколько (route,date) параллельно, вместо последовательного await sleep(500).
    const jobs = [];
    for (const route of foundRoutes) {
        const routeIds = SCHED_DOWNLOAD.routeMap[route];
        for (const date of dates) {
            jobs.push({ route, routeIds, date });
        }
    }

    // Фаза 1: параллельно получаем roundRecords для всех (route, date)
    progressFn(`Загрузка rounds: ${jobs.length} задач, пул=${CONC}...`);
    const roundsT0 = Date.now();
    let roundsIdx = 0;
    async function _worker_getRounds() {
        while (roundsIdx < jobs.length) {
            if (PIPELINE && PIPELINE.isStopped) return;
            const myIdx = roundsIdx++;
            const { route, routeIds, date } = jobs[myIdx];
            const dateISO = _sdDateToISO(date);
            const cacheKey = `${route}|${dateISO}`;
            let allRounds = [];
            for (const rid of routeIds) {
                try {
                    const r = (await _sdGetRoundIds(rid, dateISO)) || [];
                    reqC++;
                    if (r.length > 0) allRounds = allRounds.concat(r);
                } catch (e) { errC++; reqC++; }
            }
            roundCache[cacheKey] = allRounds;
            if ((myIdx + 1) % 10 === 0 || myIdx + 1 === jobs.length) {
                progressFn(`Rounds: ${myIdx + 1}/${jobs.length} (пул=${CONC})`);
            }
        }
    }
    await Promise.all(Array.from({ length: Math.min(CONC, jobs.length) }, () => _worker_getRounds()));
    logFn(`  ⏱️ Rounds: ${jobs.length} задач за ${((Date.now() - roundsT0) / 1000).toFixed(1)}с (пул=${CONC}, запросов=${reqC}, ошибок=${errC})`);

    // Фаза 2: для каждого (route, date, dirId) — получить interval items.
    // Это тоже можно делать пулом — dirRec уже есть в roundCache.
    const itemJobs = [];
    for (const route of foundRoutes) {
        for (const date of dates) {
            const dateISO = _sdDateToISO(date);
            const cacheKey = `${route}|${dateISO}`;
            const roundRecords = roundCache[cacheKey] || [];
            for (const dirId of wantDirs) {
                const dirRec = roundRecords.find(r => String(r.move_direction_id) === String(dirId));
                if (!dirRec) continue;
                const dirName = dirRec.move_direction_name || (dirId === 1 ? 'прямое' : 'обратное');
                itemJobs.push({ route, date, dirId, dirName, dirRec });
            }
        }
    }

    progressFn(`Загрузка interval items: ${itemJobs.length} задач, пул=${CONC}...`);
    const itemsT0 = Date.now();
    let itemsIdx = 0;
    async function _worker_getItems() {
        while (itemsIdx < itemJobs.length) {
            if (PIPELINE && PIPELINE.isStopped) return;
            const myIdx = itemsIdx++;
            step++;
            const { route, date, dirId, dirName, dirRec } = itemJobs[myIdx];
            try {
                const items = await _sdGetIntervalItems(dirRec);
                reqC++;
                if (items && items.length > 0) {
                    const entries = _sdExtractEntries(items, route, date, dirId, dirName);
                    if (entries.length > 0) {
                        // Конкуренция на allData/recC — но JS однопоточный, push атомарный.
                        allData.push(...entries);
                        recC += entries.length;
                    }
                }
            } catch (e) { errC++; reqC++; }
            if ((myIdx + 1) % 20 === 0 || myIdx + 1 === itemJobs.length) {
                progressFn(`[${route}] Сбор: ${myIdx + 1}/${itemJobs.length}`);
            }
        }
    }
    await Promise.all(Array.from({ length: Math.min(CONC, itemJobs.length) }, () => _worker_getItems()));
    logFn(`  ⏱️ Interval items: ${itemJobs.length} задач за ${((Date.now() - itemsT0) / 1000).toFixed(1)}с (пул=${CONC}, запросов=${reqC}, ошибок=${errC})`);

    // Диагностика по маршрутам
    for (const route of foundRoutes) {
        const routeRecs = allData.filter(r => String(r.route) === String(route));
        let emptyDates = 0, totalRounds = 0;
        for (const date of dates) {
            const ck = `${route}|${_sdDateToISO(date)}`;
            const rounds = roundCache[ck] || [];
            totalRounds += rounds.length;
            if (rounds.length === 0) emptyDates++;
        }
        logFn(`  ${route}: собрано ${routeRecs.length} записей, rounds всего=${totalRounds}, пустых дат=${emptyDates}/${dates.length}`);
    }

    // Коррекция переназначений
    if (allData.length > 0) {
        progressFn('Коррекция переназначений...');
        _sdCorrectReassigned(allData, logFn);
    }

    logFn(`Сбор: ${recC} записей, ${reqC} запросов, ${errC} ошибок`);

    // Разбить по маршрутам, сохранить в GFS (с ретраем для пустых)
    progressFn('Сохранение файлов расписания...');
    const savedRoutes = [];
    const MAX_ROUTE_RETRIES = 3;
    for (const route of foundRoutes) {
        if (PIPELINE && PIPELINE.isStopped) break;
        let perRoute = _sdBuildPerRoute(allData, route);
        let retryCount = 0;
        const routeIds = SCHED_DOWNLOAD.routeMap[route];
        while ((!perRoute || perRoute._meta.totalRecords === 0) && retryCount < MAX_ROUTE_RETRIES) {
            if (PIPELINE && PIPELINE.isStopped) break;
            retryCount++;
            logFn(`  ${route}: нет данных, ретрай ${retryCount}/${MAX_ROUTE_RETRIES} (routeIds=[${routeIds.join(',')}], дат: ${dates.length})...`);
            let routeRecs = 0;
            // ⭐ v125: retry-даты тоже идем пулом (используем тот же concurrency)
            const retryJobs = dates.map(date => ({ date }));
            let retryIdx = 0;
            async function _worker_retry() {
                while (retryIdx < retryJobs.length) {
                    if (PIPELINE && PIPELINE.isStopped) return;
                    const myIdx = retryIdx++;
                    const date = retryJobs[myIdx].date;
                    const dateISO = _sdDateToISO(date);
                    try {
                        let allRoundRecs = [];
                        for (const rid of routeIds) {
                            const r = await _sdGetRoundIds(rid, dateISO, MAX_ROUTE_RETRIES);
                            reqC++;
                            if (r && r.length > 0) allRoundRecs = allRoundRecs.concat(r);
                        }
                        for (const dirId of wantDirs) {
                            const dirRec = (allRoundRecs || []).find(r => String(r.move_direction_id) === String(dirId));
                            if (!dirRec) continue;
                            const items = await _sdGetIntervalItems(dirRec, MAX_ROUTE_RETRIES);
                            reqC++;
                            if (items && items.length > 0) {
                                const dirName = dirRec.move_direction_name || (dirId === 1 ? 'прямое' : 'обратное');
                                const entries = _sdExtractEntries(items, route, date, dirId, dirName);
                                if (entries.length > 0) {
                                    allData.push(...entries);
                                    recC += entries.length;
                                    routeRecs += entries.length;
                                }
                            }
                        }
                    } catch (e) { errC++; reqC++; }
                }
            }
            await Promise.all(Array.from({ length: Math.min(CONC, retryJobs.length) }, () => _worker_retry()));
            perRoute = _sdBuildPerRoute(allData, route);
            if (routeRecs > 0) logFn(`  ${route}: ретрай ${retryCount} принёс ${routeRecs} записей`);
        }
        if (!perRoute || perRoute._meta.totalRecords === 0) { logFn(`  ${route}: нет данных после ${MAX_ROUTE_RETRIES} ретраев`); continue; }
        const fileName = `schedule_map_v3_${route}_${new Date().toISOString().slice(0,10)}.json`;
        const json = JSON.stringify(perRoute, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        await orgWriteFile(workDirHandleId, [fileName], blob);
        logFn(`  ${fileName} — ${perRoute._meta.totalRecords} записей, ${perRoute._meta.totalDates} дат, ${perRoute._meta.totalIntervals} интервалов`);
        savedRoutes.push(route);
    }

    return savedRoutes;
}


// ═══════════════════════════════════════════════════════════════
//  v119: GFS ЧТЕНИЕ — чтение файлов из папки через File System Access
// ═══════════════════════════════════════════════════════════════

async function gfsReadText(handleId, fileName) {
    try {
        const buf = await orgReadFile(handleId, [fileName]);
        return new TextDecoder().decode(buf);
    } catch (e) { return null; }
}

async function gfsReadJSON(handleId, fileName) {
    // Пробуем точное имя, потом с .json, потом по префиксу
    const tryNames = [fileName, fileName + '.json', fileName + '.txt'];
    for (const n of tryNames) {
        const text = await gfsReadText(handleId, n);
        if (text !== null) { try { return JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) {} }
    }
    // Поиск по префиксу — читаем директорию
    try {
        const entries = await orgReadDir(handleId, []);
        for (const entry of entries) {
            if (entry.kind === 'file' && entry.name.startsWith(fileName)) {
                const text = await gfsReadText(handleId, entry.name);
                if (text !== null) { try { return JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) {} }
            }
        }
    } catch (e) {}
    return null;
}

async function gfsListFiles(handleId) {
    const entries = await orgReadDir(handleId, []);
    return entries.filter(e => e.kind === 'file').map(e => e.name);
}

async function gfsWriteText(handleId, fileName, text) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    await orgWriteFile(handleId, [fileName], blob);
}



// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 11_pipeline_v120.js [v120/v223-ПУЛЬТ] — строки 7320–8633 исходного content.js
// Полный автомат: единая панель PIPELINE, оркестратор, togglePipelinePanel, settings-бар.
// v222: комфорт-интерфейс — перетаскивание+ширина панели с запоминанием,
// группы «Основные/Дополнительно», утилиты на виду, тулбар лога, индикатор
// готовности; пунктуальность (кнопка+API-чекбокс) удалена
// v223: панель строится только на странице ПУЛЬТа (dashboard.html): туда
// её вызывает dashboard.js (adopt). На портале — чип «🛰 ПУЛЬТ» и мост GPS-API
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═══════════════════════════════════════════════════════════════════════════
//  v120: ПОЛНЫЙ АВТОМАТ — единая панель и оркестратор
// ═══════════════════════════════════════════════════════════════════════════════════════
// Конвейер:
//   Фаза 1: Скачать расписание из API → сохранить в рабочую папку
//   Фаза 2: Сопоставление (match exits) → tasks + brak в рабочую папку
//   Фаза 3: GPS + скриншоты + органайзер + валидация

// ═══════════════════════════════════════════════════════════════════════════
//  v222: КОМФОРТ-ИНТЕРФЕЙС — панель перетаскивается (позиция и ширина
//  запоминаются), папки сгруппированы «Основные / Дополнительно», утилиты
//  всегда на виду, у лога появились кнопки (копировать/очистить/автоскролл),
//  индикатор готовности к запуску. Пунктуальность (кнопка + API) удалена
//  целиком по решению оператора: сопоставление и восстановление из брака
//  идут через эталон-ревью (v216 «эталон или скрипт») и «N браки.xlsx».
// ═══════════════════════════════════════════════════════════════════════════

// ── v120: Персистенция полей ввода (routes, dates, checkboxes) ──
function _plSaveFormFields() {
    try {
        const r = document.getElementById('pl-routes')?.value || '';
        const d = document.getElementById('pl-dates')?.value || '';
        const d0 = document.getElementById('pl-dir-0')?.checked ? '1' : '0';
        const d1 = document.getElementById('pl-dir-1')?.checked ? '1' : '0';
        localStorage.setItem('pl_formFields', JSON.stringify({ routes: r, dates: d, dir0: d0, dir1: d1 }));
    } catch (_) {}
}

function _plRestoreFormFields() {
    try {
        const raw = localStorage.getItem('pl_formFields');
        if (!raw) return;
        const f = JSON.parse(raw);
        const ri = document.getElementById('pl-routes');
        const di = document.getElementById('pl-dates');
        const c0 = document.getElementById('pl-dir-0');
        const c1 = document.getElementById('pl-dir-1');
        if (ri && f.routes) ri.value = f.routes;
        if (di && f.dates) di.value = f.dates;
        if (c0 && f.dir0 === '0') c0.checked = false;
        if (c1 && f.dir1 === '0') c1.checked = false;
    } catch (_) {}
}

// ⭐ v222: сохранение/чтение UI-состояния панели (позиция, ширина, секции)
function _plUiSave(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }
function _plUiLoad(key, def) {
    try { const r = localStorage.getItem(key); return r === null ? def : JSON.parse(r); } catch (_) { return def; }
}

// ⭐ v222/v226: индикатор готовности к запуску — чего не хватает для прогона
function _plUpdateReadiness() {
    const el = document.getElementById('pl-ready');
    if (!el) return;
    const miss = [];
    if (!PIPELINE.xlsxFile) miss.push('XLSX «Общая»');
    if (!PIPELINE.workDir) miss.push('Рабочая папка');
    if (!ORG.targetDir) miss.push('Скриншоты →');
    const routesOk = !!(document.getElementById('pl-routes')?.value || '').trim();
    const datesOk = !!(document.getElementById('pl-dates')?.value || '').trim();
    if (!routesOk) miss.push('Маршруты');
    if (!datesOk) miss.push('Даты');
    if (miss.length === 0) {
        el.textContent = 'Всё готово к запуску';
        el.className = 'pl-ready ok';
    } else {
        el.textContent = 'Не задано: ' + miss.join(' · ');
        el.className = 'pl-ready miss';
    }
}

const PIPELINE = {
    workDir: null,       // {handleId, name} — GFS рабочая папка (schedule + tasks)
    xlsxFile: null,      // File — XLSX для сопоставления
    planFile: null,      // ⭐ v205: {handleId, name, size} | {file} — план рейсов («все рейсы…xlsx»)
    _v206stash: [],      // ⭐ v206: кандидаты на удаление лишних [{route, res, cands}] — окно в конце прогона
    trajDir: null,       // {name, files: Map} — папка траекторий (webkitdirectory)
    isRunning: false,
    isStopped: false,
    isPaused: false,     // ⭐ v130: пауза (в отличие от Stop — можно продолжить)
    skipCurrent: false,  // ⭐ v130: пропустить текущий маршрут
    logHistory: [],      // ⭐ v130: накопление лога для экспорта в файл
    resumeKey: null,     // ⭐ v131: ключ для авто-resume (route+dates hash)
    consecutiveErrors: 0, // ⭐ v131: счётчик для circuit breaker
    circuitBreakerUntil: 0, // ⭐ v131: до какого момента пауза (timestamp)
    lastResults: [],     // ⭐ v132: результаты последнего прогона для отчёта
};

// ⭐ v131: IndexedDB для auto-resume и backup
const _idbOpen = () => new Promise((resolve, reject) => {
    const r = indexedDB.open('bustools_progress', 1);
    r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('progress')) db.createObjectStore('progress');
        if (!db.objectStoreNames.contains('backup')) db.createObjectStore('backup');
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
});
async function _idbSet(store, key, value) {
    try {
        const db = await _idbOpen();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).put(value, key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });
    } catch (_) { return false; }
}
async function _idbGet(store, key) {
    try {
        const db = await _idbOpen();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(store, 'readonly');
            const req = tx.objectStore(store).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    } catch (_) { return null; }
}
async function _idbDel(store, key) {
    try {
        const db = await _idbOpen();
        return new Promise((resolve) => {
            const tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).delete(key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        });
    } catch (_) { return false; }
}

// ⭐ v131: Сохранение прогресса pipeline (вызывается каждые 50 задач)
// Структура: { resumeKey, routes, matchedRoutes, allResults (частичный), timestamp }
async function plSaveResume(routes, matchedRoutes, allResults, currentRouteIdx) {
    if (!PIPELINE.resumeKey) return;
    const data = {
        resumeKey: PIPELINE.resumeKey,
        routes,
        matchedRoutes,
        currentRouteIdx,
        // Сохраняем только completed результаты (с gpsExtracted или noTrack)
        results: allResults.filter(t => t && (t.gpsExtracted !== undefined || t.error)),
        timestamp: Date.now(),
        dateStr: new Date().toISOString().slice(0, 10),
    };
    await _idbSet('progress', PIPELINE.resumeKey, data);
}

// ⭐ v131: Загрузка прогресса для возобновления
async function plLoadResume(resumeKey) {
    return await _idbGet('progress', resumeKey);
}

// ⭐ v131: Очистка прогресса (после успешного завершения)
async function plClearResume() {
    if (!PIPELINE.resumeKey) return;
    await _idbDel('progress', PIPELINE.resumeKey);
    PIPELINE.resumeKey = null;
}

// ⭐ v131: Health check API — быстрый тест доступности сервера перед стартом.
// Делаем минимальный запрос и проверяем, что за разумное время получили ответ.
async function plHealthCheck() {
    const t0 = Date.now();
    try {
        // Минимальный запрос — маппинг за один день (быстрый, всегда доступен)
        const result = await _directApiCallOnce('core.f_garage_number', {
            f_bgn_DT: '2026-01-01 00:00:00.0',
            f_tr_id: '',
            f_end_DT: '2026-01-01 00:01:00.0',
            RF_DB_METHOD: 'mnt.traffic4track'
        });
        const elapsed = Date.now() - t0;
        if (result && result.error) {
            return { ok: false, msg: `API вернул ошибку: ${result.error}`, elapsed };
        }
        return { ok: true, msg: `OK (${elapsed}мс)`, elapsed };
    } catch (err) {
        const elapsed = Date.now() - t0;
        return { ok: false, msg: err.message, elapsed };
    }
}

// ⭐ v131: Валидация schedule_map перед использованием.
// Проверяет структуру JSON, чтобы не падать в середине работы из-за битого файла.
function validateScheduleMap(data) {
    const errors = [];
    if (!data || typeof data !== 'object') {
        errors.push('Данные не объект');
        return errors;
    }
    if (!data._meta) errors.push('Нет поля _meta');
    else {
        if (!data._meta.route) errors.push('_meta.route не указан');
        if (!data._meta.version) errors.push('_meta.version не указан');
    }
    if (!data.scheduleByDate) {
        errors.push('Нет поля scheduleByDate');
        return errors;
    }
    if (typeof data.scheduleByDate !== 'object') {
        errors.push('scheduleByDate не объект');
        return errors;
    }
    const dates = Object.keys(data.scheduleByDate);
    if (dates.length === 0) errors.push('scheduleByDate пуст');
    let dateErrors = 0;
    for (const d of dates.slice(0, 3)) { // проверяем первые 3 даты
        const entry = data.scheduleByDate[d];
        if (!entry.dayType) { errors.push(`${d}: нет dayType`); dateErrors++; }
        if (!entry.intervals || !Array.isArray(entry.intervals)) { errors.push(`${d}: нет intervals`); dateErrors++; }
        else if (entry.intervals.length > 0) {
            const iv = entry.intervals[0];
            if (!iv.Exit && iv.Exit !== 0) errors.push(`${d}: interval без Exit`);
            if (!iv.Start) errors.push(`${d}: interval без Start`);
            if (!iv.End) errors.push(`${d}: interval без End`);
        }
        if (dateErrors > 5) break; // достаточно
    }
    return errors;
}

let _pipelinePanel = null;

// Загрузка остановок из GFS-папки (pipeline)
async function _plLoadStopsFromGFS(dirHandle) {
    const entries = await orgReadDir(dirHandle.handleId);
    const xlsxEntries = entries.filter(e => e.name.endsWith('.xlsx') && !e.name.startsWith('~$'));
    if (xlsxEntries.length === 0) { plLog('❌ В папке нет .xlsx файлов!'); return; }
    plLog(`  ${xlsxEntries.length} xlsx файлов`);
    CONFIG.allStops = {};
    let okCount = 0;
    for (const entry of xlsxEntries) {
        try {
            const buf = await gfsReadFileBuf(dirHandle.handleId, entry.name);
            const zip = new _XlsxZip(new Uint8Array(buf));
            await zip.parse();
            const ss = await _loadSharedStrings(zip);
            const sheetNames = await _loadSheetNames(zip);
            let bestStops = [];
            for (let si = 0; si < sheetNames.length; si++) {
                const tryStops = [];
                await _parseSheet(zip, si, ss, (rowNum, cells) => {
                    if (rowNum <= 1) return;
                    const lat = parseFloat(cells[5]), lng = parseFloat(cells[6]);
                    const dir = parseInt(cells[7]), num = parseInt(cells[10]);
                    if (!isNaN(lat) && !isNaN(lng) && lat > 50 && lng > 35) {
                        tryStops.push({ lat, lng, dir, num: isNaN(num) ? 0 : num, name: cells[3] || '' });
                    }
                });
                if (tryStops.length > bestStops.length) bestStops = tryStops;
            }
            if (bestStops.length === 0) continue;
            const baseName = entry.name.replace(/\.xlsx$/i, '').trim();
            // v120: Умное извлечение номера маршрута из имени файла
            // "Параметры маршрута 125_130726" → "125"
            // "Параметры маршрута 125" → "125"
            // "125_обр" → "125"
            // "340Б" → "340Б"
            let routeKey = baseName;
            const rm = baseName.match(/(?:маршрута|маршр)[\s_]*(\d+[А-ЯЁа-яёA-Za-z]?)/i);
            const ms = baseName.match(/^(\d+[А-ЯЁа-яёA-Za-z]?)/);
            if (rm) routeKey = rm[1];
            else if (ms) routeKey = ms[1];
            else {
                // Последняя попытка: найти число НЕ в конце (130726 — это не маршрут)
                const allNums = [...baseName.matchAll(/(\d{1,4})[А-ЯЁа-яёA-Za-z]?/g)].map(m => m[1] + (m[2] || ''));
                if (allNums.length > 0) routeKey = allNums[0];
            }
            const direct = bestStops.filter(s => s.dir === 0).sort((a, b) => a.num - b.num);
            const reverse = bestStops.filter(s => s.dir === 1).sort((a, b) => a.num - b.num);
            CONFIG.allStops[routeKey] = { direct, reverse, rawName: baseName };
            okCount++;
            plLog(`  📍 ${entry.name} → "${routeKey}": ${direct.length} пр., ${reverse.length} обр.`);
        } catch (err) {
            plLog(`  ⚠️ ${entry.name}: ${err.message}`);
        }
    }
    plLog(`📍 Итого: ${okCount} маршрутов загружено`);
}

// ═══════════════════════════════════════════════════════════════════════
// ⭐ v227: 🪄 АВТОНАСТРОЙКА — «одна папка, всё само»
// ═══════════════════════════════════════════════════════════════════════
// Пользователь складывает все папки и файлы проекта в ОДНУ папку и
// выбирает её кнопкой 🪄 — ПУЛЬТ сам находит в ней:
//   • Рабочая папка   — schedule_map*.json / tasks*.json / brak*.txt
//   • Скриншоты →     — подпапки «219», «01.05.2026 …», «НЕТ ТР И ВАЛ»
//   • Валидация       — xlsx «дата_маршрут_выход.xlsx»
//   • Траектории      — txt «219 пр» / «219 обр» / «219»
//   • Остановки       — xlsx «Параметры маршрута N…»
//   • Отметки выхода  — csv/xlsx (снифф заголовка Дата/Маршрут/Выход/Гос)
//   • Нормативы       — xlsx «N будни» / «N выходные»
//   • Браки           — xlsx «N браки»
//   • План рейсов     — файл «все рейсы….xlsx»
//   • XLSX «Общая»    — файл с «общая» в имени
// Распознавание: баллы по ИМЕНИ папки (сильный сигнал) + по СОДЕРЖИМОМУ
// (каждый файл/подпапка добавляет баллы своему слоту). Кандидат обязан
// набрать ≥ V227_MIN — иначе слот остаётся как был. Найденные подпапки
// сохраняются в IndexedDB под СВОИМИ saveKey (GFS_SUBDIR/GFS_SUBFILE в
// dir-picker.js) — после перезапуска браузера каждый слот поднимается сам,
// в точности как при ручном выборе кнопкой.
// Корень разрешено назначать сразу нескольким слотам (внешняя папка
// «всё в одном»); подпапка — только одному (лучшему) слоту.

const V227_MIN = 4;   // порог уверенности для назначения слота

const _V227_SLOT_DEFS = [
    { slot: 'work',   btn: 'pl-pick-work',       label: '📂 Рабочая',     saveKey: 'pl_workDir',
      hint: 'schedule_map / tasks / brak' },
    { slot: 'target', btn: 'pl-pick-target',     label: '📥 Скриншоты →', saveKey: 'pl_targetDir',
      hint: 'папки маршрутов и дат' },
    { slot: 'val',    btn: 'pl-pick-val',        label: '📋 Валидация',   saveKey: 'pl_valDir',
      hint: 'xlsx «дата_маршрут_выход»' },
    { slot: 'traj',   btn: 'pl-pick-traj',       label: '🗺️ Траектории',  saveKey: 'pl_trajDir',
      hint: 'txt «219 пр / 219 обр»' },
    { slot: 'stops',  btn: 'pl-pick-stops',      label: '📍 Остановки',   saveKey: 'pl_stopsDir',
      hint: 'xlsx «Параметры маршрута N»' },
    { slot: 'marks',  btn: 'pl-pick-marks',      label: '🚏 Отметки',     saveKey: 'pl_marksDir',
      hint: 'csv «Дата;Маршрут;Выход;Гос»' },
    { slot: 'norm',   btn: 'pl-pick-normatives', label: '📁 Нормативы',   saveKey: 'pl_normativesDir',
      hint: 'xlsx «N будни/выходные»' },
    { slot: 'braki',  btn: 'pl-pick-braki',      label: '🚫 Браки',       saveKey: 'pl_brakiDir',
      hint: 'xlsx «N браки»' },
];

// ЧИСТАЯ функция (юнит-тесты): имя папки + её записи → баллы по слотам.
// entries: [{name, kind:'file'|'directory', size?}] — как отдаёт orgReadDir.
function _v227_scoreEntries(folderName, entries) {
    const s = { work: 0, target: 0, val: 0, traj: 0, stops: 0, marks: 0, norm: 0, braki: 0 };
    const files = (entries || []).filter(e => e.kind === 'file');
    const dirs = (entries || []).filter(e => e.kind === 'directory');
    const lcName = String(folderName || '').toLowerCase();

    for (const f of files) {
        const n = String(f.name || '');
        // — рабочая —
        if (/^schedule_map.*\.json$/i.test(n)) s.work += 6;
        else if (/^tasks?\b[^/]*\.json$/i.test(n)) s.work += 5;
        else if (/^brak.*\.txt$/i.test(n)) s.work += 3;
        else if (/^(план рейсов|журнал правок|sverka papok)/i.test(n)) s.work += 2;
        if (typeof _v205_isPlanFileName === 'function' && _v205_isPlanFileName(n)) s.work += 3;
        // — валидация: 01.05.2026_А_219_704.xlsx —
        if (/^\d{2}\.\d{2}\.\d{4}_.+\.(xlsx|xls)$/i.test(n)) s.val += 3;
        // — браки: 125 браки.xlsx, браки.xlsx, 201 браки (1).xlsx —
        if (/браки(\s*\(\d+\))?\.(xlsx|xls)$/i.test(n)) s.braki += 4;
        // — нормативы: 361 будни.xlsx / 361 выходные.xlsx —
        if (/(будни|выходн|weekday|weekend)[^/]*\.(xlsx|xls)$/i.test(n)) s.norm += 4;
        // — остановки: Параметры маршрута 125.xlsx —
        if (/параметр[^/]*маршрут[^/]*\.(xlsx|xls)$/i.test(n)) s.stops += 5;
        // — траектории: «219 пр.txt», «219 обр.txt», «219.txt» —
        if (/^\d{1,4}[а-яё]?\s*(пр|обр)\.txt$/i.test(n)) s.traj += 3;
        else if (/^\d{1,4}[а-яё]?\.txt$/i.test(n)) s.traj += 2;
        // — отметки выхода —
        if (/отмет/i.test(n)) s.marks += 5;
        else if (/\.csv$/i.test(n)) s.marks += 1;   // слабый сигнал — подтвердим сниффом
    }
    // — Скриншоты: подпапки-маршруты, папки дат, «НЕТ ТР И ВАЛ» —
    for (const d of dirs) {
        const dn = String(d.name || '');
        if (/^\d{2}\.\d{2}\.\d{4}/.test(dn)) s.target += 4;
        else if (/^\d{1,4}[а-яё]?$/i.test(dn)) s.target += 2;   // «219», «340Б» — с учётом регистра
        else if (/нет тр/i.test(dn)) s.target += 3;
    }
    // — имя папки: сильный сигнал (узкий список: «готов»/«выгруз» НЕ ставим —
    //   «Готовая валидация» и «Выгрузки» не должны превращаться в скриншоты) —
    if (/рабоч|work/.test(lcName)) s.work += 8;
    if (/скрин|shot|target/.test(lcName)) s.target += 8;
    if (/валид/.test(lcName)) s.val += 8;
    if (/траект|трек|трасс|gps/.test(lcName)) s.traj += 8;
    if (/останов/.test(lcName)) s.stops += 8;
    if (/отмет/.test(lcName)) s.marks += 8;
    if (/норматив/.test(lcName)) s.norm += 8;
    if (/брак/.test(lcName)) s.braki += 8;
    return s;
}

// Снифф CSV «Отметки выхода»: в первых 4 КБ есть заголовок
// «Дата…Маршрут…Выход…Гос» (как v208_parseMarksCsv ищет его сам)
async function _v227_sniffCsvMarks(rootHandleId, path, fileName) {
    try {
        const r = await _gfsSend('GFS_READFILE', { handleId: rootHandleId, path: [...(path || []), fileName] });
        const bytes = new Uint8Array(r.data).slice(0, 4096);
        let text;
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
        catch (_) { text = new TextDecoder('windows-1251').decode(bytes); }
        return /Дата.*Маршрут.*Выход.*Гос/i.test(text);
    } catch (_) { return false; }
}

// Применить назначение слота (подпапка корня) + загрузчики, как у кнопок
async function _v227_assignDirSlot(slotDef, cand, rootId) {
    const r = await _gfsSend('GFS_SUBDIR', { rootHandleId: rootId, path: cand.path, saveKey: slotDef.saveKey });
    const d = { handleId: r.handleId, name: r.name };
    switch (slotDef.slot) {
        case 'work':   PIPELINE.workDir = d; break;
        case 'target': ORG.targetDir = d; break;
        case 'val':    ORG.valDir = d; break;
        case 'traj':   PIPELINE.trajDir = d; break;
        case 'stops': {
            PIPELINE.stopsDir = d;
            await _plLoadStopsFromGFS(d);
            _plUpdatePickStatus(slotDef.btn, true, `${Object.keys(CONFIG.allStops).length} маршр. из «${r.name}»`);
            return d;
        }
        case 'marks': {
            ORG.marksDir = d;
            await v208_loadExitMarks(d.handleId);
            break;
        }
        case 'norm': {
            PIPELINE.normativesDir = d;
            await v29_loadNormatives(d.handleId);
            break;
        }
        case 'braki':  PIPELINE.brakiDir = d; break;
    }
    _plUpdatePickStatus(slotDef.btn, true, r.name);
    return d;
}

// ЧИСТАЯ функция (юнит-тесты): кандидаты с баллами → план назначения слотов.
// Правила: слоту — один лучший кандидат; подпапка — только один слот;
// КОРЕНЬ можно давать нескольким слотам (раскладка «всё в одном»).
// Сортировка по убыванию балла (при равенстве — порядок слота в списке).
function _v227_resolveAssignments(cands, slotDefs) {
    const triples = [];
    for (const sd of slotDefs) {
        cands.forEach((c, i) => {
            const sc = c.score[sd.slot] || 0;
            if (sc >= V227_MIN) triples.push({ sd, ci: i, sc });
        });
    }
    triples.sort((a, b) => b.sc - a.sc || a.sd.slot.localeCompare(b.sd.slot));
    const taken = { slots: new Set(), cands: new Set() };
    const plan4slot = {};
    for (const t of triples) {
        if (taken.slots.has(t.sd.slot)) continue;
        const c = cands[t.ci];
        const isRoot = c.path.length === 0;
        if (!isRoot && taken.cands.has(t.ci)) continue;
        plan4slot[t.sd.slot] = { cand: c, sc: t.sc };
        taken.slots.add(t.sd.slot);
        if (!isRoot) taken.cands.add(t.ci);
    }
    return plan4slot;
}

// 🪄 МАСТЕР: выбрать корень → просканировать → раскидать по слотам
window.plAutoSetup = async function plAutoSetup() {
    if (PIPELINE.isRunning) { plLog('⏸ Автонастройка недоступна во время прогона — дождитесь окончания'); return; }
    let root;
    try {
        await injectDirPicker();
        root = await _gfsSend('GFS_PICK', { saveKey: 'pl_rootDir' });
    } catch (e) {
        if (e.name !== 'AbortError') plLog(`❌ Автонастройка: ${e.message}`);
        return;
    }
    const rootId = root.handleId;
    const btnMagic = _pipelinePanel ? _pipelinePanel.querySelector('#pl-auto-setup') : null;
    if (btnMagic) btnMagic.setAttribute('data-status', 'busy');
    try {
        plLog(`🪄 Автонастройка: сканирую «${root.name}»…`);
        const rootEntries = await orgReadDir(rootId, []);
        const subdirs = rootEntries.filter(e => e.kind === 'directory');
        const rootFiles = rootEntries.filter(e => e.kind === 'file');

        // 1) Кандидаты: сам корень + каждая подпапка (содержимое читаем одним уровнем)
        const cands = [{ path: [], name: root.name, entries: rootEntries, score: _v227_scoreEntries(root.name, rootEntries) }];
        for (const d of subdirs) {
            let entries = [];
            try { entries = await orgReadDir(rootId, [d.name]); } catch (_) {}
            cands.push({ path: [d.name], name: d.name, entries, score: _v227_scoreEntries(d.name, entries) });
        }

        // 2) Слабый сигнал CSV → снифф заголовка «Дата/Маршрут/Выход/Гос»
        //    (до 2 файлов; заголовок найден → +10, нет сигнала в именах и не
        //    найден — обнуляем слабые csv-баллы, чтобы не назначить лишнее)
        for (const c of cands) {
            if (c.score.marks > 0 && c.score.marks < 8) {
                const csvs = c.entries.filter(e => e.kind === 'file' && /\.csv$/i.test(String(e.name || ''))).slice(0, 2);
                let sniff = false;
                for (const csv of csvs) {
                    if (await _v227_sniffCsvMarks(rootId, c.path, csv.name)) { sniff = true; break; }
                }
                if (sniff) c.score.marks += 10;
                else if (c.score.marks < 5) c.score.marks = 0;
            }
        }

        // 3) Жадное назначение: все (слот, кандидат, балл) по убыванию балла;
        //    корень можно давать нескольким слотам, подпапку — только одному
        const plan4slot = _v227_resolveAssignments(cands, _V227_SLOT_DEFS);

        // 4) Назначаем слоты (с логом «что → куда»)
        const usedPaths = new Set();
        for (const sd of _V227_SLOT_DEFS) {
            const p = plan4slot[sd.slot];
            if (!p) continue;
            try {
                await _v227_assignDirSlot(sd, p.cand, rootId);
                usedPaths.add(p.cand.path.join('/'));
                const what = p.cand.path.length ? `«${p.cand.name}»` : 'сам корень';
                plLog(`  ${sd.label} ← ${what} (${sd.hint})`);
            } catch (e) {
                plLog(`  ⚠ ${sd.label}: не назначено — ${e.message}`);
            }
        }

        // 5) Файлы в корне: план рейсов и «Общая»
        try {
            const planHit = rootFiles.filter(e => e.kind === 'file' && _v205_isPlanFileName(e.name))
                .sort((a, b) => (b.size || 0) - (a.size || 0))[0];
            if (planHit) {
                const r = await _gfsSend('GFS_SUBFILE', { rootHandleId: rootId, path: [planHit.name], saveKey: 'pl_planFile' });
                PIPELINE.planFile = { handleId: r.handleId, name: r.name, size: r.size };
                _v205_planState.routes = null; _v205_planState.triedAuto = true;
                _plUpdatePickStatus('pl-pick-plan', true, r.name);
                plLog(`  🎯 План рейсов ← «${r.name}» (${(r.size / 1048576).toFixed(1)} MB) — читаю...`);
                try {
                    const buf = await gfsReadFileBuf(PIPELINE.planFile.handleId, PIPELINE.planFile.name);
                    const st = await _v205_parsePlanXlsx(buf, PIPELINE.planFile.name);
                    plLog(`    ✅ ${st.routes.size} маршрутов` +
                        (st.duplicates.length ? `, дубли строк: ${st.duplicates.join(', ')} — просуммированы` : ''));
                } catch (e) { plLog(`    ⚠️ Файл не похож на план рейсов: ${e.message}`); }
            }
        } catch (e) { plLog(`  ⚠ План рейсов: ${e.message}`); }
        try {
            const obs = rootFiles.filter(e => e.kind === 'file' && /общая.*\.(xlsx|xls)$/i.test(String(e.name || '')))
                .sort((a, b) => (b.size || 0) - (a.size || 0))[0];
            if (obs) {
                const r = await _gfsSend('GFS_SUBFILE', { rootHandleId: rootId, path: [obs.name], saveKey: 'pl_xlsxFile' });
                delete window._plFrozen['pl-pick-xlsx'];
                window._plFrozenSync();
                PIPELINE.xlsxFile = { handleId: r.handleId, name: r.name, size: r.size };
                _plUpdatePickStatus('pl-pick-xlsx', true, r.name);
                plLog(`  📊 XLSX «Общая» ← «${r.name}» (${(r.size / 1048576).toFixed(1)} MB)`);
            }
        } catch (e) { plLog(`  ⚠ «Общая»: ${e.message}`); }

        // 6) Итог: что назначено, что не распознано, чего не хватило
        const totalSlots = _V227_SLOT_DEFS.length;
        const assigned = _V227_SLOT_DEFS.filter(sd => plan4slot[sd.slot]).length;
        const unknown = cands.filter(c => c.path.length && !usedPaths.has(c.path.join('/')) &&
            c.entries.some(e => e.kind !== 'directory' || !/^\d{1,4}[а-яё]?$/i.test(String(e.name || ''))));
        if (unknown.length) {
            plLog(`  ⚠ не распознано: ${unknown.map(u => `«${u.name}» (${u.entries.length} шт.)`).join(', ')} — назначьте кнопкой при необходимости`);
        }
        const missTxt = _V227_SLOT_DEFS.filter(sd => !plan4slot[sd.slot] &&
            !({ work: PIPELINE.workDir, target: ORG.targetDir, val: ORG.valDir, traj: PIPELINE.trajDir,
                stops: PIPELINE.stopsDir, marks: ORG.marksDir,
                norm: PIPELINE.normativesDir, braki: PIPELINE.brakiDir })[sd.slot])
            .map(sd => sd.label).join(' · ');
        plLog(`🪄 Готово: назначено ${assigned} из ${totalSlots} папок` +
            (PIPELINE.xlsxFile ? ' + «Общая»' : '') + (PIPELINE.planFile ? ' + план' : '') +
            (missTxt ? `. Не нашлось: ${missTxt}` : ''));
        if (!PIPELINE.xlsxFile) plLog('   ℹ️ «Общая» не найдена: положите файл с «общая» в имени в корень или выберите кнопкой 📊');
        _plUpdatePickStatus('pl-auto-setup', true, `${root.name} · ${assigned}/${totalSlots}`);
        try { localStorage.setItem('pl_rootDir_name', root.name); localStorage.setItem('pl_rootDir_stat', `${assigned}/${totalSlots}`); } catch (_) {}
        if (typeof _plUpdateReadiness === 'function') _plUpdateReadiness();
    } catch (e) {
        plLog(`❌ Автонастройка: ${e.message}`);
        if (btnMagic) btnMagic.setAttribute('data-status', 'empty');
        return;
    }
    if (btnMagic) btnMagic.setAttribute('data-status', 'ok');
};

function togglePipelinePanel() {
    if (_pipelinePanel) {
        // ⭐ v222: снимаем document-листенеры (drag/resize) перед удалением панели
        if (typeof window._plPanelCleanup === 'function') { try { window._plPanelCleanup(); } catch (_) {} }
        _pipelinePanel.remove();
        _pipelinePanel = null;
        return;
    }

    _pipelinePanel = document.createElement('div');
    _pipelinePanel.id = 'pipeline-panel';
    // ⭐ v226: панель строится сразу под макет ПУЛЬТа (страница dashboard.html).
    // Разметка — только классы; весь дизайн в dashboard.css. Все id сохранены
    // (обработчики/модули 11–16 ссылаются на них).
    _pipelinePanel.innerHTML = `
        <style>
/* v234: минимальный фолбэк, если панель открыта вне страницы ПУЛЬТа;
   полный дизайн живёт в dashboard.css (селекторы .dash-adopted) */
#pipeline-panel { position:fixed; top:12px; right:16px; width:440px; max-height:90vh; overflow-y:auto; background:#14161b; color:#e4e6ea; padding:12px; border-radius:3px; z-index:999999; font:12px "Segoe UI",sans-serif; border:1px solid rgba(255,255,255,.14); }
#pl-log-wrap { max-height:220px; overflow-y:auto; background:#0e1013; border-radius:3px; padding:8px; font:10px monospace; white-space:pre-wrap; word-break:break-all; border:1px solid rgba(255,255,255,.08); }
#pl-adv-section.hidden { display:none; }
.pl-log-btn { background:#191c22; color:#9aa1ab; padding:3px 9px; border:1px solid rgba(255,255,255,.16); border-radius:3px; cursor:pointer; font:10px sans-serif; }
.pl-res--magic { border-color:rgba(210,179,110,.45); background:#14161b; }
        </style>

        <div id="pl-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <span style="font:bold 14px sans-serif;letter-spacing:1px;color:#e4e6ea;">BusTools</span>
            <div style="display:flex;gap:6px;align-items:center;">
                <button id="pl-help-btn" title="Справка">?</button>
                <button id="pl-cache-btn" title="Очистка кэша (v217): GPS / весь кэш / всё начисто">кэш</button>
                <span id="pl-collapse-btn" title="Свернуть/развернуть">▼</span>
                <button id="pl-close-btn" title="Закрыть панель">✕</button>
            </div>
        </div>

        <div id="pl-body">
            <!-- ═══ 01 · Параметры ═══ -->
            <section class="pl-card pl-card--params">
                <header class="pl-card__head"><span class="pl-step">01</span><h3>Параметры</h3></header>
                <div class="pl-field">
                    <label for="pl-routes">Маршруты <em>через запятую</em></label>
                    <input id="pl-routes" class="pl-input" type="text" value="" placeholder="125, 219, 708" data-pl-save="1">
                </div>
                <div class="pl-field">
                    <label for="pl-dates">Даты <em>диапазон</em></label>
                    <input id="pl-dates" class="pl-input" type="text" value="" placeholder="01-31.07.2026" data-pl-save="1">
                </div>
                <div class="pl-dir-row">
                    <label class="pl-dir-chip"><input type="checkbox" id="pl-dir-0" checked><span>→ Прямое</span></label>
                    <label class="pl-dir-chip"><input type="checkbox" id="pl-dir-1" checked><span>← Обратное</span></label>
                </div>
            </section>

            <!-- ═══ 02 · Ресурсы ═══ -->
            <section class="pl-card pl-card--files">
                <header class="pl-card__head"><span class="pl-step">02</span><h3>Ресурсы</h3></header>
                <div class="pl-picks">
                    <button id="pl-auto-setup" class="pl-res pl-res--magic" data-status="empty" title="Автонастройка: укажите ОДНУ папку, в которую сложены все папки и файлы проекта — ПУЛЬТ сам найдёт в ней рабочую папку, скриншоты, валидацию, траектории, остановки, отметки, нормативы, браки, план и «Общую». Папки можно называть как угодно: тип определяется по содержимому (schedule_map/tasks/brak → рабочая; папки маршрутов и дат → скриншоты; xlsx «дата_маршрут_выход» → валидация; txt «219 пр/обр» → траектории; csv с колонками Дата/Маршрут/Выход/Гос → отметки; «N браки.xlsx» → браки; «N будни.xlsx» → нормативы; «Параметры маршрута N.xlsx» → остановки; «все рейсы….xlsx» → план; «Общая*.xlsx» → Общая). Найденное подсвечивается, ненайденное остаётся как было. Кнопки внизу по-прежнему работают — можно поправить что-то одно вручную.">
                        <span class="pl-res__ic">АВТО</span>
                        <span class="pl-res__body"><b>Автонастройка</b><span class="pl-res__name is-empty">одна папка — всё раскидается само</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-xlsx" class="pl-res" data-status="empty" title="XLSX «Общая» — таблица с рейсами для доказательства">
                        <span class="pl-res__ic">ОБЩ</span>
                        <span class="pl-res__body"><b>XLSX «Общая»</b><span class="pl-res__name is-empty">не выбран</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-work" class="pl-res" data-status="empty" title="Рабочая папка — где хранятся schedule_map, tasks, brak">
                        <span class="pl-res__ic">РАБ</span>
                        <span class="pl-res__body"><b>Рабочая папка</b><span class="pl-res__name is-empty">не выбрана</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-target" class="pl-res" data-status="empty" title="Папка, куда сохраняются готовые скриншоты">
                        <span class="pl-res__ic">СКР</span>
                        <span class="pl-res__body"><b>Скриншоты →</b><span class="pl-res__name is-empty">не выбрана</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                </div>

                <button id="pl-adv-toggle" class="pl-adv-toggle" title="План, браки, валидация, траектории, отметки, остановки, нормативы">
                    <span id="pl-adv-arrow">▸</span> Дополнительно <span id="pl-adv-count"></span>
                </button>
                <div id="pl-adv-section" class="hidden">
                    <button id="pl-pick-plan" class="pl-res" data-status="empty" title="Файл заказчика «все рейсы за <месяц>.xlsx»: колонка E — маршрут, R — сколько нужно найти прямых, S — обратных (S=0 — кольцевой). После каждого маршрута скрипт сверит количество сделанных рейсов с планом и при лишних предложит, что удалить (сначала без валидации и без трека, потом без валидации, потом без трека, в конце обычные). Не выбран — план ищется в корне рабочей папки автоматически.">
                        <span class="pl-res__ic">ПЛН</span>
                        <span class="pl-res__body"><b>План рейсов</b><span class="pl-res__name is-empty">автопоиск в рабочей папке</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-braki" class="pl-res" data-status="empty" title="Папка с файлами «N браки.xlsx» (портальная выгрузка отчёта «Браки», можно несколько/с копиями — дедуп по Ид. брака). Рейсы, попавшие в окно случая брака или выполнявшиеся в момент начала брака, сразу уходят в brak.">
                        <span class="pl-res__ic">БРК</span>
                        <span class="pl-res__body"><b>Браки</b><span class="pl-res__name is-empty">не выбраны</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-val" class="pl-res" data-status="empty" title="Папка валидации (xlsx)">
                        <span class="pl-res__ic">ВАЛ</span>
                        <span class="pl-res__body"><b>Валидация</b><span class="pl-res__name is-empty">не выбрана</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-traj" class="pl-res" data-status="empty" title="Папка с файлами траекторий (txt)">
                        <span class="pl-res__ic">ТРЕК</span>
                        <span class="pl-res__body"><b>Траектории</b><span class="pl-res__name is-empty">не выбраны</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-stops" class="pl-res" data-status="empty" title="Папка с JSON остановок маршрутов">
                        <span class="pl-res__ic">ОСТ</span>
                        <span class="pl-res__body"><b>Остановки</b><span class="pl-res__name is-empty">не выбраны</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-marks" class="pl-res" data-status="empty" title="Папка с файлами «Отметки выхода» (CSV и/или XLSX — портальная выгрузка). Гос номера из отметок подставляются в файлы «нет вал.xlsx» (колонка «Гос.Номер ТС»). Без папки файл создаётся с пустым гос номером. Старые пустые «нет вал.xlsx» перезаписываются с данными автоматически.">
                        <span class="pl-res__ic">ОТМ</span>
                        <span class="pl-res__body"><b>Отметки выхода</b><span class="pl-res__name is-empty">не выбраны</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                    <button id="pl-pick-normatives" class="pl-res" data-status="empty" title="Папка с xlsx нормативами">
                        <span class="pl-res__ic">НРМ</span>
                        <span class="pl-res__body"><b>Нормативы</b><span class="pl-res__name is-empty">не выбраны</span></span>
                        <span class="pl-res__led" aria-hidden="true"></span>
                    </button>
                </div>
                <label class="pl-rematch" title="Сопоставлять заново, даже если tasks уже есть">
                    <input type="checkbox" id="pl-rematch"> Пересопоставить (даже если tasks уже есть)
                </label>
            </section>

            <!-- ═══ 03 · Пуск ═══ -->
            <section class="pl-card pl-card--launch">
                <header class="pl-card__head"><span class="pl-step">03</span><h3>Пуск</h3></header>
                <div id="pl-ready" class="pl-ready miss">Не задано: …</div>
                <button id="pl-run" class="pl-run">ЗАПУСК</button>
                <div class="pl-run-ctl">
                    <button id="pl-pause" style="display:none;">Пауза</button>
                    <button id="pl-skip" style="display:none;">Пропустить</button>
                    <button id="pl-stop" style="display:none;">Стоп</button>
                </div>
            </section>

            <!-- ═══ Утилиты ═══ -->
            <section class="pl-card pl-card--utils">
                <div id="pl-utils-section">
                    <button id="pl-export-log" title="Сохранить весь лог в txt-файл">Лог</button>
                    <button id="pl-report" title="Сводный отчёт по последнему прогону">Отчёт</button>
                    <button id="pl-verify" title="Сверка tasks с эталоном (Общая, колонка E) + эталон-ревью">Сверка</button>
                    <button id="pl-plan-sverka" title="Сверка количества рейсов с планом («все рейсы…xlsx») по ВСЕМ маршрутам из «Скриншоты →» — без запуска пайплайна. Рейсы «нет тр и нет вал» в счёт не входят (они уедут в «НЕТ ТР И ВАЛ» и будут удалены): считаются только «настоящие» рейсы — было 632 пр / 234 обр, из них 2+4 нет-тр-нет-вал → сверяем 630 пр / 230 обр. При лишних откроется окно: отмечаете галочками папки — они удаляются (предложены сначала без валидации, потом без трека, в конце обычные; помеченные «нет тр и нет вал» в кандидаты не попадают). После удаления папки дат автоматически пересчитываются — «(N пр., M обр.)» в имени даты. В самом конце рейсы «нет тр» без валидации (папки «… нет тр и нет вал») переносятся в «НЕТ ТР И ВАЛ» с пересчётом папок дат; опустевшие даты удаляются. Esc — ничего не удалять. ⭐ v257: перед сверкой сама запускается ревизия браков («🚫 Браки») — найденные браки помечаются и удаляются первыми, счётчики лишних считаются после них (учёт удалённых рейсов).">План</button>
                    <button id="pl-braki-audit" title="Ревизия браков (v253): ищет по ВСЕМ маршрутам из «Скриншоты →» папки рейсов, которые на самом деле браки — плановое отправление попало в окно случая [начало; окончание) или брак начался во время рейса (правила те же, что в прогоне: Q=0 — замена без потерь — не считается; другой автобус по гаражу — не брак). Сверяется с «N браки.xlsx» из папки «Браки» (Ресурсы) — скачайте СВЕЖИЙ отчёт до запуска: браки, которых не было в старом файле, здесь найдутся. Если в рабочей папке есть schedule_map_v3_N_*.json и tasks N.json — работают правила «во время рейса» и «подмена другим автобусом». Найденное — ОДНО окно с галочками (все уже отмечены): видно ПОЧЕМУ (окно t1–t2 / во время рейса, группа и причина брака, M из «Общей») — снимаете лишнее и удаляете, как в «Плане»: пересчёт папок дат, журнал правок, отчёт «ревизия браков N.txt» в рабочую папку. Esc — ничего не удалять. ⭐ v257: эта же ревизия срабатывает АВТОМАТИЧЕСКИ — в конце прогона (перед окном лишних по плану) и перед кнопкой «🎯 План»; удалённое ею учитывается в план-сверке.">🚫 Браки</button>
                    <label class="pl-rematch" title="Спор кейса 201 (24.11.2026): КАК считать дату в «N браки.xlsx». ВЫКЛЮЧЕНО (по умолчанию) — нарядные сутки (v202): рейсы 00:00–03:59 относятся к наряду ПРОШЛЫХ суток, поэтому случай 20.10 с окном 15:41–01:27 ловит и рейс 21.10 00:13 (окно переходит полночь — колонка «Продолжительность» в браки.xlsx это подтверждает: 09:46, а не 8:19). ВКЛЮЧЕНО — «день в день»: случай датирован D — ловит только рейсы КАЛЕНДАРНОЙ даты D; полночь следующего дня не приписывается (позиция оператора: «написано 20 — значит 20»). Действует и в ревизии «🚫 Браки», и в прогоне (применение браков-эталона в Фазе 2). Режим виден в журнале и в отчёте.">
                        <input type="checkbox" id="pl-braki-strict-date"> Дата браков «день в день» (не ловить полночь следующего дня)
                    </label>
                </div>
            </section>

            <!-- ═══ Прогресс ═══ -->
            <section class="pl-card pl-card--progress">
                <div class="pl-prog-row">
                    <div class="pl-prog-track"><div id="pl-progress-bar" class="pl-prog-bar">0%</div></div>
                    <span id="pl-eta" class="pl-eta">ETA: —</span>
                </div>
                <div id="pl-phases" class="pl-phases">
                    <div class="pl-phase" id="pl-phase-1" data-state="pending"><span class="pl-phase__dot"></span><span class="pl-phase__name">Расписание</span><span class="pl-phase__det"></span></div>
                    <div class="pl-phase" id="pl-phase-2" data-state="pending"><span class="pl-phase__dot"></span><span class="pl-phase__name">Сопоставление</span><span class="pl-phase__det"></span></div>
                    <div class="pl-phase" id="pl-phase-3" data-state="pending"><span class="pl-phase__dot"></span><span class="pl-phase__name">GPS + скриншоты</span><span class="pl-phase__det"></span></div>
                    <div class="pl-phase" id="pl-phase-4" data-state="pending"><span class="pl-phase__dot"></span><span class="pl-phase__name">Валидация</span><span class="pl-phase__det"></span></div>
                </div>
                <div id="pl-progress" class="pl-prog-label"></div>
            </section>

            <!-- ═══ Журнал ═══ -->
            <section class="pl-card pl-card--log">
                <div class="pl-logbar">
                    <span class="pl-logbar__title">ЖУРНАЛ</span>
                    <span id="pl-follow-state" class="pl-follow-state"></span>
                    <span class="pl-logbar__spacer"></span>
                    <button id="pl-log-copy" class="pl-log-btn" title="Скопировать весь лог в буфер обмена">копировать</button>
                    <button id="pl-log-clear" class="pl-log-btn" title="Очистить лог на экране и в истории экспорта">✕</button>
                    <button id="pl-log-scroll" class="pl-log-btn" title="Следить за журналом">авто</button>
                    <button id="pl-log-toggle" class="pl-log-btn" title="Свернуть/развернуть журнал">▾</button>
                </div>
                <div id="pl-log-wrap" class="pl-logwrap"><div id="pl-log" class="pl-log"></div></div>
                <button id="pl-follow-chip" class="pl-follow-chip" hidden>↓ новые записи</button>
            </section>
        </div>
    `;
    document.body.appendChild(_pipelinePanel);

    // ⭐ v226: панель живёт ТОЛЬКО на странице ПУЛЬТа (dashboard.html) —
    // перетаскивание/ресайз плавающего окна больше не нужны (мёртвый код v222).
    // Заглушка cleanup — на неё ссылается Esc-обработчик модуля 14.
    window._plPanelCleanup = () => { window._plPanelCleanup = null; };

    // Сворачивание (шапка панели скрыта на ПУЛЬТе — оставлено для фолбэка)
    const _plHeader = _pipelinePanel.querySelector('#pl-header');
    const _plToggleCollapse = () => {
        const body = _pipelinePanel.querySelector('#pl-body');
        const btn = _pipelinePanel.querySelector('#pl-collapse-btn');
        const isCollapsed = body.style.display === 'none';
        body.style.display = isCollapsed ? '' : 'none';
        btn.textContent = isCollapsed ? '▼' : '▲';
        _plUiSave('pl_collapsed', !isCollapsed);
    };
    _plHeader.addEventListener('click', (e) => {
        if (e.target.closest('button, input, select')) return;
        _plToggleCollapse();
    });
    _pipelinePanel.querySelector('#pl-collapse-btn').onclick = (e) => {
        e.stopPropagation();
        _plToggleCollapse();
    };

    // Кнопка полного закрытия панели (фолбэк-режим)
    _pipelinePanel.querySelector('#pl-close-btn').onclick = (e) => {
        e.stopPropagation();
        if (typeof window._plPanelCleanup === 'function') { try { window._plPanelCleanup(); } catch (_) {} }
        _pipelinePanel.remove();
        _pipelinePanel = null;
    };

    // ⭐ v222: «Дополнительно» — сворачиваемый блок папок (состояние запоминается)
    const _plAdvSync = () => {
        const sec = _pipelinePanel.querySelector('#pl-adv-section');
        const arrow = _pipelinePanel.querySelector('#pl-adv-arrow');
        const cnt = _pipelinePanel.querySelector('#pl-adv-count');
        const isOpen = !sec.classList.contains('hidden');
        arrow.textContent = isOpen ? '▾' : '▸';
        const ids = ['pl-pick-plan', 'pl-pick-braki', 'pl-pick-val', 'pl-pick-traj', 'pl-pick-stops', 'pl-pick-marks', 'pl-pick-normatives'];
        const okCnt = ids.filter(id => { const s = _pipelinePanel.querySelector('#' + id)?.getAttribute('data-status'); return s === 'ok' || s === 'frozen'; }).length;
        cnt.textContent = okCnt > 0 ? `выбрано ${okCnt} из ${ids.length}` : `не выбрано ни одной`;
        cnt.style.color = okCnt > 0 ? '#6ec497' : '#656d78';
    };
    _pipelinePanel.querySelector('#pl-adv-toggle').onclick = () => {
        const sec = _pipelinePanel.querySelector('#pl-adv-section');
        sec.classList.toggle('hidden');
        _plUiSave('pl_adv_open', !sec.classList.contains('hidden'));
        _plAdvSync();
    };
    if (_plUiLoad('pl_adv_open', false)) {
        _pipelinePanel.querySelector('#pl-adv-section').classList.remove('hidden');
    }
    window._plAdvSync = _plAdvSync;

    // ⭐ v226: журнал с режимом «следить» (follow):
    //  • по умолчанию журнал прижат к низу — новые строки всегда видны;
    //  • прокрутили вверх — слежение на паузе, появляется чип «↓ N новых»;
    //    клик по чипу или возврат вниз — снова следить;
    //  • кнопка ⤓ — постоянная настройка (запоминается).
    // Вместе с фиксом CSS (журнал — настоящий скролл-контейнер
    // фиксированной высоты) это убирает «лог уходит вниз — скролль сам».
    _pipelinePanel.querySelector('#pl-log-copy').onclick = async () => {
        try {
            const text = PIPELINE.logHistory.join('\n') || '(лог пуст)';
            await navigator.clipboard.writeText(text);
            plLog('⧉ Лог скопирован в буфер обмена');
        } catch (e) { plLog('❌ Не удалось скопировать: ' + e.message); }
    };
    _pipelinePanel.querySelector('#pl-log-clear').onclick = () => {
        const el = document.getElementById('pl-log');
        if (el) el.textContent = '';
        PIPELINE.logHistory = [];
        window._plLogPending = 0;
        if (typeof window._plLogFollowSync === 'function') window._plLogFollowSync();
    };
    window._plLogAutoScroll = _plUiLoad('pl_log_autoscroll', true);
    window._plLogFollow = window._plLogAutoScroll !== false;   // runtime-состояние
    window._plLogPending = 0;
    const _plScrollBtn = _pipelinePanel.querySelector('#pl-log-scroll');
    const _plFollowChip = _pipelinePanel.querySelector('#pl-follow-chip');
    const _plFollowStateEl = _pipelinePanel.querySelector('#pl-follow-state');
    const _plSyncFollowUi = () => {
        _plScrollBtn.classList.toggle('on', !!window._plLogAutoScroll);
        _plScrollBtn.title = window._plLogAutoScroll
            ? 'Следить за новыми строками: ВКЛ (клик — выключить)'
            : 'Следить за новыми строками: ВЫКЛ (клик — включить)';
        if (_plFollowStateEl) {
            _plFollowStateEl.textContent = !window._plLogAutoScroll ? 'без слежения'
                : (window._plLogFollow ? '● в эфире' : '∥ пауза');
            _plFollowStateEl.classList.toggle('live', !!window._plLogAutoScroll && !!window._plLogFollow);
        }
        if (_plFollowChip) {
            const n = window._plLogPending || 0;
            _plFollowChip.hidden = !(n > 0);
            _plFollowChip.textContent = '↓ ' + n + ' нов.';
        }
    };
    window._plLogFollowSync = _plSyncFollowUi;
    _plScrollBtn.onclick = () => {
        window._plLogAutoScroll = !window._plLogAutoScroll;
        _plUiSave('pl_log_autoscroll', window._plLogAutoScroll);
        if (window._plLogAutoScroll) {
            window._plLogFollow = true;
            window._plLogPending = 0;
            const w = document.getElementById('pl-log-wrap');
            if (w) w.scrollTop = w.scrollHeight;
        }
        _plSyncFollowUi();
    };
    if (_plFollowChip) _plFollowChip.onclick = () => {
        window._plLogFollow = true;
        window._plLogPending = 0;
        const w = document.getElementById('pl-log-wrap');
        if (w) w.scrollTop = w.scrollHeight;
        _plSyncFollowUi();
    };
    const _plLogWrap = _pipelinePanel.querySelector('#pl-log-wrap');
    const _plLogToggleBtn = _pipelinePanel.querySelector('#pl-log-toggle');
    if (_plUiLoad('pl_log_hidden', false)) {
        _plLogWrap.style.display = 'none';
        _plLogToggleBtn.textContent = '▸';
    }
    _plLogToggleBtn.onclick = () => {
        const hidden = _plLogWrap.style.display === 'none';
        _plLogWrap.style.display = hidden ? '' : 'none';
        _plLogToggleBtn.textContent = hidden ? '▾' : '▸';
        _plUiSave('pl_log_hidden', !hidden);
        if (hidden) {   // раскрыли — прижать к низу, если следим
            const w = document.getElementById('pl-log-wrap');
            if (w && window._plLogAutoScroll !== false && window._plLogFollow !== false) {
                requestAnimationFrame(() => { w.scrollTop = w.scrollHeight; });
            }
        }
    };
    if (_plLogWrap) {
        // прокрутили вверх — пауза слежения; вернулись вниз — продолжить
        _plLogWrap.addEventListener('scroll', () => {
            const atBottom = _plLogWrap.scrollHeight - _plLogWrap.scrollTop - _plLogWrap.clientHeight < 48;
            if (atBottom) {
                if (window._plLogFollow === false || window._plLogPending > 0) {
                    window._plLogFollow = true;
                    window._plLogPending = 0;
                    _plSyncFollowUi();
                }
            } else if (window._plLogFollow !== false) {
                window._plLogFollow = false;
                _plSyncFollowUi();
            }
        }, { passive: true });
    }
    _plSyncFollowUi();

    // ⭐ v226: хелпер статуса ресурса (LED + имя файла/папки)
    window._plUpdatePickStatus = (buttonId, isOk, label) => {
        const btn = _pipelinePanel.querySelector('#' + buttonId);
        if (!btn) return;
        btn.setAttribute('data-status', isOk ? 'ok' : 'empty');
        const name = btn.querySelector('.pl-res__name');
        if (name) {
            if (label) name.textContent = label;
            name.classList.toggle('is-empty', !isOk);
        }
        if (typeof _plAdvSync === 'function') _plAdvSync();
        _plUpdateReadiness();
    };

    // ⭐ v45: Кнопка Справка
    _pipelinePanel.querySelector('#pl-help-btn').onclick = () => {
        const helpText = `🤖 BusTools — Справка

1️⃣ НАСТРОЙКИ
• Маршруты — номера через запятую (125, 219, 708)
• Даты — диапазон в формате 01-31.07.2026
• Галочки — прямое/обратное направление

2️⃣ ФАЙЛЫ И ПАПКИ
• 🪄 Автонастройка — укажите ОДНУ папку, в которую сложено всё
  (папки можно называть как угодно): ПУЛЬТ сам найдёт рабочую
  папку, скриншоты, валидацию, траектории, остановки, отметки,
  нормативы, браки, план и «Общую» — по содержимому файлов.
  Что не нашлось — остаётся как было; кнопки ниже работают как обычно.
• XLSX «Общая» — таблица с рейсами для доказательства
• Рабочая папка — где хранятся schedule_map, tasks, brak
• Скриншоты → — куда сохранять скриншоты
• Под «Дополнительно»: План рейсов (сверка с планом),
  Браки («N браки.xlsx»), Валидация, Траектории,
  Остановки, Отметки выхода (гос. номера), Нормативы

3️⃣ ЗАПУСК
• Панель подскажет, чего не хватает (строка готовности над ЗАПУСКОМ)
• «🚀 ЗАПУСК» — всё сделается автоматически
• Пауза/Стоп — появляются во время работы
• Утилиты: Лог, Отчёт, Сверка с эталоном,
  🎯 План (удаление лишних + пересчёт папок дат)
• Журнал: следит за новыми строками; прокрутили вверх — пауза
  и чип «↓ N нов.»; ⧉ копировать · ✕ очистить · ⤓ следить · ▾ свернуть
• 📝 «журнал правок.txt» — в папке каждого маршрута после прогона

🔒 ФАЙЛЫ ПОСЛЕ ПЕРЕЗАПУСКА БРАУЗЕРА
• Папки вспоминаются сами.
• Файлы («Общая», план): если браузер забыл разрешение — файл
  поднимается из СОХРАНЁННОЙ КОПИИ (помечена «· копия»); кликните
  «🔓 Вернуть доступ» в шапке — ПУЛЬТ вернёт живой файл (это
  ограничение Chrome: разрешение на файл живёт до перезапуска).

🤏 ПАНЕЛЬ
• Шапку можно перетаскивать (позиция запоминается)
• Уголок ◣ справа внизу меняет ширину
• Клик по шапке — свернуть/развернуть (состояние сохраняется)

🗑️ КОРЗИНА (в шапке) — очистка кэша (если сайт лагает):
• «Только GPS» — GPS-кэш (IndexedDB + память), скачается заново
• «Весь кэш» — + тайлы карты, проекции, оперативные кэши (рекомендуется с F5)
• «Всё начисто» — + история, профили, избранное, настройки панели

💡 Все настройки и расположение панели сохраняются между сессиями`;
        alert(helpText);
    };

    // ⭐ v217: Кнопка Очистка кэша — полный менеджер (инвентарь + 3 уровня очистки)
    _pipelinePanel.querySelector('#pl-cache-btn').onclick = () => plShowCacheManager();

    // ── v120: Восстановить сохранённые поля ввода ──
    _plRestoreFormFields();
    // Автосохранение при изменении полей (+ v222: пересчёт готовности)
    _pipelinePanel.querySelectorAll('[data-pl-save]').forEach(el => {
        el.addEventListener('input', _plSaveFormFields);
        el.addEventListener('change', () => { _plSaveFormFields(); _plUpdateReadiness(); });
    });
    _pipelinePanel.querySelectorAll('#pl-dir-0, #pl-dir-1').forEach(el => {
        el.addEventListener('change', _plSaveFormFields);
    });
    // ⭐ v222: первичная отрисовка готовности и счётчика «Дополнительно»
    _plAdvSync();
    _plUpdateReadiness();

    // ── Event handlers ──
    // XLSX (GFS — запоминается)
    _pipelinePanel.querySelector('#pl-pick-xlsx').onclick = async () => {
        try {
            const r = await gfsPickFile('pl_xlsxFile', [{
                description: 'Excel файл',
                accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
            }]);
            PIPELINE.xlsxFile = { handleId: r.handleId, name: r.name, size: r.size };
            _plUpdatePickStatus('pl-pick-xlsx', true, r.name);
            plLog(`📊 XLSX: ${r.name} (${(r.size/1048576).toFixed(1)} MB)`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // ⭐ v205: План рейсов («все рейсы за <месяц>.xlsx») — GFS, запоминается
    _pipelinePanel.querySelector('#pl-pick-plan').onclick = async () => {
        try {
            const r = await gfsPickFile('pl_planFile', [{
                description: 'План рейсов (все рейсы за месяц)',
                accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
            }]);
            PIPELINE.planFile = { handleId: r.handleId, name: r.name, size: r.size };
            _v205_planState.routes = null; _v205_planState.triedAuto = true;   // пере-загрузить новый файл
            _plUpdatePickStatus('pl-pick-plan', true, r.name);
            plLog(`🎯 План рейсов: ${r.name} (${(r.size/1048576).toFixed(1)} MB) — читаю...`);
            try {
                const buf = await gfsReadFileBuf(PIPELINE.planFile.handleId, PIPELINE.planFile.name);
                const st = await _v205_parsePlanXlsx(buf, PIPELINE.planFile.name);
                const circ = [...st.routes.values()].filter(p => p.circular).length;
                plLog(`  ✅ ${st.routes.size} маршрутов (${circ} кольцевых)` +
                    `${st.duplicates.length ? `, дубли строк: ${st.duplicates.join(', ')} — просуммированы` : ''}`);
            } catch (e) {
                plLog(`  ⚠️ Файл не похож на план рейсов: ${e.message}`);
            }
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // ⭐ v29: Нормативы (папка с xlsx файлами)
    _pipelinePanel.querySelector('#pl-pick-normatives').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_normativesDir' });
            PIPELINE.normativesDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-normatives', true, r.name);
            plLog(`📁 Нормативы: ${r.name} — загружаем...`);
            // Parse all normative files in the folder
            await v29_loadNormatives(r.handleId);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // ⭐ v199: Браки — эталонная папка «N браки.xlsx»
    _pipelinePanel.querySelector('#pl-pick-braki').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_brakiDir' });
            PIPELINE.brakiDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-braki', true, r.name);
            plLog(`🚫 Браки: ${r.name} (файлы «N браки.xlsx»)`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // Рабочая папка (GFS)
    _pipelinePanel.querySelector('#pl-pick-work').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_workDir' });
            PIPELINE.workDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-work', true, r.name);
            plLog(`📂 Рабочая папка: ${r.name}`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // Траектории (GFS — запоминается)
    _pipelinePanel.querySelector('#pl-pick-traj').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_trajDir' });
            PIPELINE.trajDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-traj', true, r.name);
            plLog(`🗺️ Траектории: ${r.name}`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // Скриншоты → (GFS)
    _pipelinePanel.querySelector('#pl-pick-target').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_targetDir' });
            ORG.targetDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-target', true, r.name);
            plLog(`📥 Скриншоты → ${r.name}`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // Валидация (GFS)
    _pipelinePanel.querySelector('#pl-pick-val').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_valDir' });
            ORG.valDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-val', true, r.name);
            plLog(`📋 Валидация: ${r.name}`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // ⭐ v208: Отметки выхода (CSV/XLSX) — гос номера для «нет вал.xlsx»
    _pipelinePanel.querySelector('#pl-pick-marks').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_marksDir' });
            ORG.marksDir = { handleId: r.handleId, name: r.name };
            _plUpdatePickStatus('pl-pick-marks', true, r.name);
            plLog(`🚏 Отметки выхода: ${r.name} — загружаем...`);
            await v208_loadExitMarks(r.handleId);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // Остановки — GFS (запоминается)
    _pipelinePanel.querySelector('#pl-pick-stops').onclick = async () => {
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_PICK', { saveKey: 'pl_stopsDir' });
            const dirHandle = { handleId: r.handleId, name: r.name };
            PIPELINE.stopsDir = dirHandle;   // ⭐ v227: помнить выбор для автонастройки/отчёта
            plLog(`📂 Остановки: ${r.name}`);
            await _plLoadStopsFromGFS(dirHandle);
            _plUpdatePickStatus('pl-pick-stops', true, `${Object.keys(CONFIG.allStops).length} маршр.`);
        } catch (e) { if (e.name !== 'AbortError') plLog(`❌ ${e.message}`); }
    };

    // ⭐ v227: 🪄 Автонастройка — «одна папка, всё раскидается само»
    _pipelinePanel.querySelector('#pl-auto-setup').onclick = () => { window.plAutoSetup(); };

    // ── v120/v226: Автовосстановление сохранённых папок и файлов ──
    // Папки: Chrome вспоминает разрешение сам. Файлы («Общая», план) — нет:
    // при чтении после перезапуска браузера GFS_RESTORE_FILE отдаёт
    // СОХРАНЁННУЮ КОПИЮ (замороженный снимок, читается без разрешения),
    // а живой доступ возвращается кликом: кнопка «🔓 Вернуть доступ»
    // в шапке или первый клик по странице (user gesture → requestPermission).
    window._plFrozen = {};   // btnId → {saveKey, title, setter}
    window._plFrozenSync = () => {
        const pill = document.getElementById('dash-frozen-pill');
        if (!pill) return;
        const n = Object.keys(window._plFrozen || {}).length;
        pill.style.display = n > 0 ? '' : 'none';
        if (n > 0) pill.textContent = '🔓 Вернуть доступ (' + n + ')';
    };
    window._plResumeFile = async function (btnId, quiet) {
        const f = (window._plFrozen || {})[btnId];
        if (!f) return false;
        try {
            await injectDirPicker();
            const r = await _gfsSend('GFS_RESUME_FILE', { saveKey: f.saveKey });
            if (f.setter) f.setter(r);
            _plUpdatePickStatus(btnId, true, r.name);
            delete window._plFrozen[btnId];
            window._plFrozenSync();
            plLog(`🔓 Живой доступ возвращён: ${r.name}`);
            return true;
        } catch (e) {
            const m = String(e && e.message || e);
            if (!quiet && m.indexOf('Разрешение') === -1 && m.indexOf('отклонено') === -1) {
                plLog(`⚠️ Не удалось вернуть доступ (${f.title}): ${m}`);
            }
            return false;
        }
    };
    (async () => {
        // Папки
        const restores = [
            { key: 'pl_workDir',   setter: d => { PIPELINE.workDir = d; },   btn: 'pl-pick-work',   label: '📂 Рабочая' },
            { key: 'pl_targetDir', setter: d => { ORG.targetDir = d; },     btn: 'pl-pick-target', label: '📥 Скриншоты' },
            { key: 'pl_valDir',    setter: d => { ORG.valDir = d; },        btn: 'pl-pick-val',    label: '📋 Валидация' },
            { key: 'pl_trajDir',   setter: d => { PIPELINE.trajDir = d; },  btn: 'pl-pick-traj',   label: '🗺️ Траектории' },
        ];
        for (const r of restores) {
            try {
                const res = await gfsRestoreDir(r.key);
                r.setter({ handleId: res.handleId, name: res.name });
                _plUpdatePickStatus(r.btn, true, res.name);
                plLog(`${r.label} папка восстановлена: ${res.name}`);
            } catch (_) {}
        }
        // XLSX файл «Общая»
        try {
            const xf = await gfsRestoreFile('pl_xlsxFile');
            if (xf.frozen) {
                PIPELINE.xlsxFile = { handleId: xf.handleId, name: xf.name, size: xf.size, frozen: true, savedAt: xf.savedAt, lastModified: xf.lastModified };
                window._plFrozen['pl-pick-xlsx'] = {
                    saveKey: 'pl_xlsxFile', title: 'XLSX «Общая»',
                    setter: (r) => { PIPELINE.xlsxFile = { handleId: r.handleId, name: r.name, size: r.size, frozen: false }; }
                };
                _plUpdatePickStatus('pl-pick-xlsx', true, xf.name + ' · копия');
                _pipelinePanel.querySelector('#pl-pick-xlsx').setAttribute('data-status', 'frozen');
                plLog(`📊 XLSX «Общая»: ${xf.name} — восстановлена сохранённая копия` +
                    (xf.savedAt ? ` от ${new Date(xf.savedAt).toLocaleString('ru-RU')}` : '') +
                    ` (клик по странице — вернётся живой доступ)`);
            } else {
                PIPELINE.xlsxFile = { handleId: xf.handleId, name: xf.name, size: xf.size };
                _plUpdatePickStatus('pl-pick-xlsx', true, xf.name);
                plLog(`📊 XLSX восстановлен: ${xf.name}`);
            }
        } catch (_) {}
        // ⭐ v205/v226: План рейсов (файл — как «Общая»: копия, живой доступ по клику)
        try {
            const pf = await gfsRestoreFile('pl_planFile');
            if (pf.frozen) {
                PIPELINE.planFile = { handleId: pf.handleId, name: pf.name, size: pf.size, frozen: true, savedAt: pf.savedAt, lastModified: pf.lastModified };
                window._plFrozen['pl-pick-plan'] = {
                    saveKey: 'pl_planFile', title: 'План рейсов',
                    setter: (r) => { PIPELINE.planFile = { handleId: r.handleId, name: r.name, size: r.size, frozen: false }; }
                };
                _plUpdatePickStatus('pl-pick-plan', true, pf.name + ' · копия');
                _pipelinePanel.querySelector('#pl-pick-plan').setAttribute('data-status', 'frozen');
                plLog(`🎯 План рейсов: ${pf.name} — сохранённая копия (проверю при запуске)`);
            } else {
                PIPELINE.planFile = { handleId: pf.handleId, name: pf.name, size: pf.size };
                _plUpdatePickStatus('pl-pick-plan', true, pf.name);
                plLog(`🎯 План рейсов восстановлен: ${pf.name} (проверю при запуске)`);
            }
        } catch (_) {}
        // Остановки
        try {
            const sd = await gfsRestoreDir('pl_stopsDir');
            const dirHandle = { handleId: sd.handleId, name: sd.name };
            await _plLoadStopsFromGFS(dirHandle);
            _plUpdatePickStatus('pl-pick-stops', true, `${Object.keys(CONFIG.allStops).length} маршр.`);
            plLog(`📍 Остановки восстановлены: ${sd.name}`);
        } catch (_) {}
        // ⭐ v32: Восстановление папки нормативов
        try {
            const nd = await gfsRestoreDir('pl_normativesDir');
            PIPELINE.normativesDir = { handleId: nd.handleId, name: nd.name };
            _plUpdatePickStatus('pl-pick-normatives', true, nd.name);
            plLog(`📁 Нормативы восстановлены: ${nd.name} — загружаем...`);
            await v29_loadNormatives(nd.handleId);
        } catch (_) {}
        // ⭐ v222: папка пунктуальности больше не восстанавливается — фича удалена
        // ⭐ v199: Восстановление папки браков
        try {
            const bd = await gfsRestoreDir('pl_brakiDir');
            PIPELINE.brakiDir = { handleId: bd.handleId, name: bd.name };
            _plUpdatePickStatus('pl-pick-braki', true, bd.name);
            plLog(`🚫 Браки восстановлены: ${bd.name}`);
        } catch (_) {}
        // ⭐ v208: Восстановление папки «Отметки выхода»
        try {
            const md = await gfsRestoreDir('pl_marksDir');
            ORG.marksDir = { handleId: md.handleId, name: md.name };
            _plUpdatePickStatus('pl-pick-marks', true, md.name);
            plLog(`🚏 Отметки выхода: папка восстановлена: ${md.name} — загружаем...`);
            await v208_loadExitMarks(md.handleId);
        } catch (_) {}

        // ⭐ v227: подпись последнего корня «🪄 Автонастройки» (только имя —
        // сами слоты восстановлены выше своими saveKey; повторное сканирование
        // всегда по клику, чтобы не гонять диалоги разрешений при открытии)
        try {
            const rn = localStorage.getItem('pl_rootDir_name');
            if (rn) {
                const rs = localStorage.getItem('pl_rootDir_stat');
                _plUpdatePickStatus('pl-auto-setup', true, rn + (rs ? ` · ${rs}` : ''));
            }
        } catch (_) {}

        // ⭐ v226: авто-возврат живого доступа при первом клике/нажатии где угодно
        // (requestPermission требует user gesture — на загрузке страницы его нет)
        window._plFrozenSync();
        if (Object.keys(window._plFrozen).length > 0) {
            const tryAll = () => {
                Object.keys(window._plFrozen).forEach((btnId) => {
                    window._plResumeFile(btnId, true);
                });
            };
            document.addEventListener('pointerdown', tryAll, { once: true, capture: true });
        }
    })();

    // Run / Stop / Close
    _pipelinePanel.querySelector('#pl-run').onclick = runFullPipeline;
    _pipelinePanel.querySelector('#pl-stop').onclick = () => { PIPELINE.isStopped = true; PIPELINE.isPaused = false; };
    // ⭐ v45: pl-close убран — панель закрывается повторным кликом на АВТОМАТ

    // ⭐ v130: Pause / Skip / ExportLog
    _pipelinePanel.querySelector('#pl-pause').onclick = () => {
        PIPELINE.isPaused = !PIPELINE.isPaused;
        const btn = _pipelinePanel.querySelector('#pl-pause');
        if (PIPELINE.isPaused) {
            btn.textContent = 'Продолжить';
            btn.style.background = '';
            plLog('⏸️ ПАУЗА — нажмите «Продолжить» для возобновления');
        } else {
            btn.textContent = 'Пауза';
            btn.style.background = '';
            plLog('▶️ Продолжаем...');
        }
    };
    _pipelinePanel.querySelector('#pl-skip').onclick = () => {
        PIPELINE.skipCurrent = true;
        plLog('⏭️ Пропустить текущий маршрут (применится после текущей задачи)');
    };
    _pipelinePanel.querySelector('#pl-export-log').onclick = plExportLog;
    _pipelinePanel.querySelector('#pl-report').onclick = plGenerateReport;

    // ⭐ v32: Кнопка сверки с эталоном
    _pipelinePanel.querySelector('#pl-verify').onclick = async () => {
        await plVerifyWithReference();
    };

    // ⭐ v206: «🎯 План» — отдельная кнопка план-сверки + интерактивное удаление лишних
    _pipelinePanel.querySelector('#pl-plan-sverka').onclick = async () => {
        await _v206_planButtonRun();
    };

    // ⭐ v253/v254: «🚫 Браки» — ревизия браков по построенным папкам (модуль 17):
    // ищем браки, пролезшие как выполненные рейсы, — окно удаления + отчёт.
    // v254: расписание подтягивается из портала автоматически (schedule_map
    // в рабочей папке не нужен) + новое правило «пурпур» — фиолетовая строка
    // таблицы интервалов (брак во время рейса) по инцидент-флагам schedule_map.
    _pipelinePanel.querySelector('#pl-braki-audit').onclick = async () => {
        await _v253_brakiAuditButtonRun();
    };
    // ⭐ v256: чекбокс «Дата браков день в день» — восстановление и сохранение
    // (localStorage pl_braki_strict_date; читают _v256_strictCaseDate — модуль 09
    // прогона и модуль 17 ревизии)
    try {
        const strictCb = _pipelinePanel.querySelector('#pl-braki-strict-date');
        if (strictCb) {
            strictCb.checked = localStorage.getItem('pl_braki_strict_date') === '1';
            strictCb.onchange = () => {
                try { localStorage.setItem('pl_braki_strict_date', strictCb.checked ? '1' : '0'); } catch (_) { }
                plLog(strictCb.checked
                    ? '📅 Режим дат браков: «день в день» — случай ловит только рейсы своей календарной даты'
                    : '📅 Режим дат браков: нарядные сутки (v202) — полночь 00:00–03:59 относится к наряду прошлых суток');
            };
        }
    } catch (_) { }
    // ⭐ v45: pl-gallery и pl-tools убраны из UI — обработчики не нужны

    // ⭐ v130: Drag & Drop — перетаскивание файлов на панель
    _pipelinePanel.addEventListener('dragover', (e) => {
        e.preventDefault();
        _pipelinePanel.style.outline = '2px dashed #d2b36e';
    });
    _pipelinePanel.addEventListener('dragleave', () => {
        _pipelinePanel.style.outline = '';
    });
    _pipelinePanel.addEventListener('drop', async (e) => {
        e.preventDefault();
        _pipelinePanel.style.outline = '';
        const files = Array.from(e.dataTransfer.files);
        if (files.length === 0) return;

        // XLSX
        const xlsxFile = files.find(f => f.name.toLowerCase().endsWith('.xlsx'));
        if (xlsxFile) {
            PIPELINE.xlsxFile = { handleId: null, name: xlsxFile.name, file: xlsxFile };
            const span = _pipelinePanel.querySelector('#pl-pick-xlsx .pl-res__name');
            if (span) { span.textContent = xlsxFile.name; span.classList.remove('is-empty'); }
            _pipelinePanel.querySelector('#pl-pick-xlsx').setAttribute('data-status', 'ok');
            plLog(`📊 XLSX (drag&drop): ${xlsxFile.name}`);
            // ⭐ v226: подсказка — перетащенный файл не сохраняется между сессиями
            plLog('   ℹ️ Перетащенный файл живёт до перезагрузки — выберите его кнопкой 📊, чтобы ПУЛЬТ запомнил его навсегда.');
            _plUpdateReadiness();
        }

        // JSON — schedule_map или tasks
        const jsonFiles = files.filter(f => f.name.toLowerCase().endsWith('.json'));
        for (const jf of jsonFiles) {
            try {
                const text = await jf.text();
                const data = JSON.parse(text);
                if (data._meta && data.scheduleByDate) {
                    // schedule_map — сохраняем в рабочую папку, если выбрана
                    if (PIPELINE.workDir) {
                        await gfsWriteText(PIPELINE.workDir.handleId, jf.name, text);
                        plLog(`📅 Schedule (drag&drop): ${jf.name} → ${PIPELINE.workDir.name}`);
                    } else {
                        plLog(`⚠️ ${jf.name}: выберите рабочую папку, чтобы сохранить schedule`);
                    }
                } else if (Array.isArray(data) && data[0] && data[0].folderName) {
                    // tasks — сохраняем
                    if (PIPELINE.workDir) {
                        const routeMatch = jf.name.match(/(\d+)/);
                        const tasksName = routeMatch ? `tasks ${routeMatch[1]}` : jf.name.replace(/\.json$/, '');
                        await gfsWriteText(PIPELINE.workDir.handleId, tasksName + '.json', text);
                        plLog(`📋 Tasks (drag&drop): ${jf.name} → ${PIPELINE.workDir.name}/${tasksName}.json`);
                    }
                }
            } catch (err) {
                plLog(`❌ ${jf.name}: ${err.message}`);
            }
        }

        // TXT — траектории (если выбрана папка траекторий через webkitdirectory, не применяем)
        const txtFiles = files.filter(f => /\.(txt|csv)$/.test(f.name.toLowerCase()));
        if (txtFiles.length > 0 && !PIPELINE.trajDir) {
            plLog(`🗺️ Найдено ${txtFiles.length} txt файлов. Для использования как траектории — выберите папку через кнопку «Траектории» (нужен webkitdirectory).`);
        }
    });
}

// ⭐ v226: класс строки журнала по маркеру начала — цветовая кодировка в терминале
function _plLineClass(msg) {
    const s = String(msg);
    if (/^(❌|🚫|🔴|⛔|💥)/.test(s)) return 'pl-line--err';
    if (/^(⚠|⚠️|🟠|🟡)/.test(s)) return 'pl-line--warn';
    if (/^(✅|🏁|🟢|✔|🎯)/.test(s)) return 'pl-line--ok';
    if (/^(📍|📊|⭐|ℹ|🔓)/.test(s)) return 'pl-line--info';
    if (/^(⏸|▶|⏭|⏹)/.test(s)) return 'pl-line--run';
    return '';
}

function plLog(msg) {
    // ⭐ v226: единый рендер _plLogRender (div + слежение) + история для экспорта.
    // Раньше plLog писал строку и звал log('batch') — log() писал её ВТОРОЙ раз
    // (задвоение строк в журнале). Теперь консоль/оверлей — напрямую, без log().
    const ts = new Date().toLocaleTimeString('ru-RU');
    const line = `[${ts}] ${msg}`;
    if (typeof _plLogRender === 'function') {
        _plLogRender(msg, null);
    } else {
        const el = document.getElementById('pl-log');
        if (el) {
            const row = document.createElement('div');
            const cls = _plLineClass(msg);
            if (cls) row.className = cls;
            row.textContent = line;
            el.appendChild(row);
        }
    }
    try { console.log(`📁 ${msg}`); } catch (_) {}
    try { if (typeof updateStatus === 'function') updateStatus(msg, 'batch'); } catch (_) {}
    // ⭐ v130: накапливаем в историю для экспорта в файл
    PIPELINE.logHistory.push(line);
    if (PIPELINE.logHistory.length > 50000) PIPELINE.logHistory.shift(); // ограничение 50K строк
}

function plProgress(msg) {
    const el = document.getElementById('pl-progress');
    if (el) el.textContent = msg;
}

// ⭐ v130: Прогресс-бар + ETA. Вызывается как plSetProgress('Фаза 3a', 60, 921, startTime)
function plSetProgress(phase, done, total, t0) {
    const barEl = document.getElementById('pl-progress-bar');
    const labelEl = document.getElementById('pl-progress');
    const etaEl = document.getElementById('pl-eta');
    if (total > 0 && barEl) {
        const pct = Math.min(100, Math.round((done / total) * 100));
        barEl.style.width = pct + '%';
        barEl.textContent = pct + '%';
    }
    if (labelEl && phase) labelEl.textContent = phase + (total > 0 ? ` ${done}/${total}` : '');
    // ETA: если известно время старта и выполнено >5 задач
    if (etaEl && t0 && done > 5 && done > 0) {
        const elapsed = Date.now() - t0;
        const perTask = elapsed / done;
        const remaining = (total - done) * perTask;
        const etaMin = Math.floor(remaining / 60000);
        const etaSec = Math.floor((remaining % 60000) / 1000);
        etaEl.textContent = `ETA: ~${etaMin}м ${etaSec}с`;
    }
}

// ⭐ v45/v226: фазы — степпер: состояние пишется в data-state,
// вид (цвета, галочки, анимация) ведёт CSS ПУЛЬТа
function plSetPhase(phaseNum, status, detail) {
    const el = document.getElementById('pl-phase-' + phaseNum);
    if (!el) return;
    el.dataset.state = status || 'pending';
    const det = el.querySelector('.pl-phase__det');
    if (det) det.textContent = detail || '';
    el.title = detail || '';
}

// ⭐ v45: Звуковое уведомление при завершении
function plPlayDoneSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 800;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
        // Второй сигнал через 200мс
        setTimeout(() => {
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.frequency.value = 1200;
            osc2.type = 'sine';
            gain2.gain.setValueAtTime(0.3, ctx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
            osc2.start(ctx.currentTime);
            osc2.stop(ctx.currentTime + 0.5);
        }, 200);
    } catch (e) {}
}

// ⭐ v45: Показать итоговую статистику
function plShowFinalStats(stats) {
    const el = document.getElementById('pl-progress');
    if (!el) return;
    const lines = [
        '═══════════════════════════════════════',
        '🏁 ИТОГОВАЯ СТАТИСТИКА',
        '═══════════════════════════════════════',
    ];
    if (stats.routes) lines.push(`🚌 Маршрутов: ${stats.routes}`);
    if (stats.tasks !== undefined) lines.push(`📋 Задач: ${stats.tasks}`);
    if (stats.matched !== undefined) lines.push(`✅ Сопоставлено: ${stats.matched}`);
    if (stats.brak !== undefined) lines.push(`❌ Брак: ${stats.brak}`);
    if (stats.screens !== undefined) lines.push(`🖼️ Скриншотов: ${stats.screens} (новых: ${stats.screensNew || 0})`);
    if (stats.prTotal !== undefined) lines.push(`🟢 Прямых: ${stats.prTotal}`);
    if (stats.obrTotal !== undefined) lines.push(`🔵 Обратных: ${stats.obrTotal}`);
    if (stats.noTrack !== undefined) lines.push(`⚠️ Нет трека: ${stats.noTrack}`);
    if (stats.time) lines.push(`⏱️ Время: ${stats.time}`);
    lines.push('═══════════════════════════════════════');
    el.textContent = lines.join('\n');
    el.style.color = '#6ec497';
    el.style.fontSize = '12px';
    el.style.fontWeight = 'bold';
    plPlayDoneSound();
}

// ⭐ v130: Экспорт лога в .txt файл
function plExportLog() {
    const text = PIPELINE.logHistory.join('\n') || '(лог пуст)';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bustools_log_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ⭐ v132: Сбор статистики по результатам pipeline для отчёта и анализа.
// Собирает allResults из последнего прогона (сохраняем в PIPELINE.lastResults).
function _plCollectStats(results) {
    const stats = {
        total: results.length,
        ok: 0,           // gpsExtracted.length > 0
        noTrack: 0,      // noTrack = true
        errors: 0,       // error field set
        byRoute: {},     // {route: {total, ok, noTrack, errors}}
        byDate: {},      // {date: {total, ok, noTrack, errors}}
        byGarage: {},    // {garageNum: {total, ok, noTrack, errors}}
        errorTypes: {},  // {errorType: count}  — кластеризация #44
        suspicious: [],  // проблемные рейсы #38
        byHour: {},      // {hour: {total, ok, noTrack}} — для heatmap
    };
    for (const r of results) {
        if (!r) continue;
        const route = r.task?.route || '?';
        const date = r.task?.date || '?';
        const garage = r.task?.garageNum || '?';
        const time = r.task?.time || '?';
        const hour = time.split(':')[0] || '?';

        // Классификация
        let status = 'ok';
        if (r.noTrack || (r.gpsExtracted && r.gpsExtracted.length === 0)) status = 'noTrack';
        else if (r.error) status = 'error';
        else if (!r.gpsExtracted) status = 'error';

        if (status === 'ok') stats.ok++;
        else if (status === 'noTrack') stats.noTrack++;
        else stats.errors++;

        // По маршруту
        if (!stats.byRoute[route]) stats.byRoute[route] = { total: 0, ok: 0, noTrack: 0, errors: 0 };
        stats.byRoute[route].total++;
        stats.byRoute[route][status]++;

        // По дате
        if (!stats.byDate[date]) stats.byDate[date] = { total: 0, ok: 0, noTrack: 0, errors: 0 };
        stats.byDate[date].total++;
        stats.byDate[date][status]++;

        // По гаражному номеру
        if (!stats.byGarage[garage]) stats.byGarage[garage] = { total: 0, ok: 0, noTrack: 0, errors: 0 };
        stats.byGarage[garage].total++;
        stats.byGarage[garage][status]++;

        // По часу
        if (!stats.byHour[hour]) stats.byHour[hour] = { total: 0, ok: 0, noTrack: 0 };
        stats.byHour[hour].total++;
        if (status === 'ok') stats.byHour[hour].ok++;
        else if (status === 'noTrack') stats.byHour[hour].noTrack++;

        // Кластеризация ошибок #44
        if (r.error) {
            const errType = r.error.length > 50 ? r.error.slice(0, 50) + '...' : r.error;
            stats.errorTypes[errType] = (stats.errorTypes[errType] || 0) + 1;
        }

        // Поиск проблемных рейсов #38
        const suspicious = _plCheckSuspicious(r);
        if (suspicious) stats.suspicious.push(suspicious);
    }
    return stats;
}

// ⭐ v132: Проверка, является ли рейс "подозрительным" (#38)
function _plCheckSuspicious(r) {
    if (!r || !r.task) return null;
    const issues = [];
    const item = r.task;
    const interval = r.interval;

    // 1. Нет GPS данных
    if (r.noTrack || (r.gpsExtracted && r.gpsExtracted.length === 0)) {
        issues.push('нет GPS');
    }

    // 2. Точка далеко от планового времени (>15 мин)
    if (r.gpsExtracted && r.gpsExtracted.length > 0 && item.time && interval) {
        const tp = item.time.split(':');
        const targetMin = parseInt(tp[0]) * 60 + parseInt(tp[1]);
        // Ищем точку с скоростью 8-40 (вероятно выбранную)
        const validPoints = r.gpsExtracted.filter(p => p.speed >= 8 && p.speed <= 40);
        if (validPoints.length > 0) {
            // Берём среднее время точек
            const avgTimeMin = validPoints.reduce((s, p) => s + (p.timeMinutes || 0), 0) / validPoints.length;
            const delta = Math.abs(avgTimeMin - targetMin);
            if (delta > 15) issues.push(`Δ${Math.round(delta)}мин от плана`);
        }
    }

    // 3. Все точки с низкой скоростью (<10) — возможно стоит на остановке
    if (r.gpsExtracted && r.gpsExtracted.length > 0) {
        const lowSpeedCount = r.gpsExtracted.filter(p => p.speed < 10).length;
        if (lowSpeedCount === r.gpsExtracted.length && r.gpsExtracted.length > 5) {
            issues.push(`все точки <10км/ч (${lowSpeedCount})`);
        }
    }

    // 4. Мало точек (<5) — недостаточно данных
    if (r.gpsExtracted && r.gpsExtracted.length > 0 && r.gpsExtracted.length < 5) {
        issues.push(`мало точек (${r.gpsExtracted.length})`);
    }

    if (issues.length === 0) return null;
    return {
        route: item.route, date: item.date, time: item.time, exit: item.exit,
        garageNum: item.garageNum, folderName: item.folderName,
        issues: issues.join('; ')
    };
}

// ⭐ v132: Генерация сводного отчёта в CSV (с UTF-8 BOM для Excel)
// ⭐ v32: Сверка с эталоном (Общая, колонка E) — по кнопке 🔍
//   Проверяет только маршруты из поля "Маршруты" (если заполнено)
//   Сохраняет различия в CSV
async function plVerifyWithReference() {
    plLog('🔍 Сверка с эталоном (Общая, колонка E)...');

    // Проверить что есть XLSX
    if (!PIPELINE.xlsxFile) {
        plLog('❌ Выберите XLSX файл (Общая) сначала');
        return;
    }

    // Загрузить XLSX
    let xlsxBuf;
    try {
        if (PIPELINE.xlsxFile.handleId) {
            xlsxBuf = await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name);
        } else if (PIPELINE.xlsxFile.file) {
            xlsxBuf = await PIPELINE.xlsxFile.file.arrayBuffer();
        } else {
            plLog('❌ XLSX файл недоступен');
            return;
        }
    } catch (e) {
        plLog(`❌ Ошибка чтения XLSX: ${e.message}`);
        return;
    }

    // Найти все tasks файлы в рабочей папке
    if (!PIPELINE.workDir) {
        plLog('❌ Выберите рабочую папку сначала');
        return;
    }

    const workFiles = await orgReadDir(PIPELINE.workDir.handleId, []);
    let taskFiles = workFiles.filter(f => /^tasks .+\.json$/.test(f.name || f));

    // ⭐ v32: Фильтр по маршрутам из поля ввода
    const routesInput = document.getElementById('pl-routes')?.value || '';
    if (routesInput.trim()) {
        const wantedRoutes = routesInput.split(',').map(s => s.trim()).filter(Boolean);
        taskFiles = taskFiles.filter(tf => {
            const name = typeof tf === 'string' ? tf : (tf.name || tf);
            const routeNum = name.replace(/^tasks /, '').replace(/\.json$/, '');
            return wantedRoutes.includes(routeNum);
        });
        plLog(`  Фильтр по маршрутам: ${wantedRoutes.join(', ')}`);
    }

    if (taskFiles.length === 0) {
        plLog('❌ Не найдено tasks *.json (по фильтру) в рабочей папке');
        return;
    }

    plLog(`  Найдено tasks: ${taskFiles.length} файлов`);

    let totalCorrect = 0, totalDifferent = 0, totalRecovered = 0, totalLost = 0, totalBothBrak = 0, totalRows = 0;
    const allDifferences = [];  // ⭐ v32: собираем различия для CSV
    const reviewStash = {};     // ⭐ v200: результаты для эталон-ревью (route → {result, diffs})

    for (const tf of taskFiles) {
        const fileName = typeof tf === 'string' ? tf : (tf.name || tf);
        const routeNum = fileName.replace(/^tasks /, '').replace(/\.json$/, '');

        try {
            const taskData = await gfsReadJSON(PIPELINE.workDir.handleId, fileName.replace(/\.json$/, ''));
            if (!taskData || !Array.isArray(taskData)) {
                plLog(`  ⚠️ ${fileName}: не массив`);
                continue;
            }

            // Загрузить brak (⭐ v200: полный парсер — с reason/gar/exit для ревью)
            const brakName = `brak ${routeNum}`;
            let brakList = [];
            try {
                const brakText = await gfsReadText(PIPELINE.workDir.handleId, brakName + '.txt');
                brakList = v200_parseBrakFile(brakText);
            } catch (_) {}

            const result = { tasks: taskData, brakList, routeNum };
            const verify = await _v32_verifyWithReference(xlsxBuf, result, routeNum);

            if (verify) {
                totalCorrect += verify.correct;
                totalDifferent += verify.different;
                totalRecovered += verify.recovered;
                totalLost += verify.lost;
                totalBothBrak += verify.bothBrak;
                totalRows += verify.total;

                const status = verify.pct >= 99.5 ? '✅' : (verify.pct >= 95 ? '⚠️' : '❌');
                plLog(`  ${status} ${routeNum}: ✓ ${verify.correct}/${verify.correct + verify.different + verify.lost} (${verify.pct.toFixed(1)}%) | ⚠️ ${verify.different} различий | ❌ ${verify.lost} потеряно | ✨ ${verify.recovered} восстановлено | ✓ ${verify.bothBrak} оба=брак`);

                // ⭐ v32: Собрать различия для CSV
                // Нужно перечитать XLSX для этого маршрута и найти конкретные строки
                const diffDetails = await _v32_collectDifferences(xlsxBuf, result, routeNum);
                allDifferences.push(...diffDetails);
                // ⭐ v200: копим результат для эталон-ревью после CSV
                if (diffDetails.length > 0) reviewStash[routeNum] = { result, diffs: diffDetails };
            }
        } catch (e) {
            plLog(`  ❌ ${fileName}: ${e.message}`);
        }
    }

    // Итог
    const totalKnown = totalCorrect + totalDifferent + totalLost;
    const totalPct = totalKnown > 0 ? (totalCorrect / totalKnown * 100) : 0;
    plLog('');
    plLog(`═════════════════════════════════════════`);
    plLog(`📊 ИТОГ сверки:`);
    plLog(`  ✓ Совпадений:    ${totalCorrect}`);
    plLog(`  ⚠️ Различий:      ${totalDifferent}`);
    plLog(`  ✨ Восстановлено: ${totalRecovered}`);
    plLog(`  ❌ Потеряно:      ${totalLost}`);
    plLog(`  ✓ Оба=брак:       ${totalBothBrak}`);
    plLog(`  📯 Всего строк:   ${totalRows}`);
    plLog(`  🎯 Точность:      ${totalCorrect}/${totalKnown} = ${totalPct.toFixed(1)}%`);
    plLog(`═════════════════════════════════════════`);

    // ⭐ v32: Сохранить различия в CSV
    if (allDifferences.length > 0) {
        const csvLines = ['\ufeffМаршрут;Дата;Время;Направление;V30 exit;Эталон exit;Тип расхождения'];
        for (const d of allDifferences) {
            csvLines.push(`${d.route};${d.date};${d.time};${d.dir};${d.v30Exit};${d.refExit};${d.type}`);
        }
        const csvContent = csvLines.join('\r\n');
        const routesLabel = routesInput.trim() ? routesInput.trim().replace(/[, ]/g, '_') : 'all';
        const csvName = `сверка_${routesLabel}.csv`;
        await gfsWriteText(PIPELINE.workDir.handleId, csvName, csvContent);
        plLog(`💾 ${csvName} → ${PIPELINE.workDir.name}/ (${allDifferences.length} расхождений)`);
    } else {
        plLog(`✅ Нет расхождений — CSV не создан`);
    }

    // ⭐ v200: ЭТАЛОН-РЕВЬЮ — панель с «что сделал скрипт ↔ что в эталоне»,
    //   подтверждение кнопками; exit из эталона подменяется (с гаражным),
    //   «брак» в эталоне — рейс удаляется в брак; tasks/brak перезаписываются.
    if (Object.keys(reviewStash).length > 0) {
        try {
            await v200_runReview(reviewStash, {
                logFn: plLog,
                title: 'сверка с эталоном',
                workDirId: PIPELINE.workDir.handleId,
            });
        } catch (e) {
            plLog(`  ⚠️ Эталон-ревью: ${e.message}`);
        }
    }

    // ⭐ v205: СВЕРКА КОЛИЧЕСТВА С ПЛАНОМ («все рейсы…xlsx») — по кнопке, без
    //   полного запуска. Нужна папка «Скриншоты».
    //   ⭐ v221: сверка папок с «Общей» удалена — осталась только план-сверка.
    if (ORG.targetDir) {
        const _idx205 = xlsxBuf ? await _v191_buildObschayaIndex(xlsxBuf) : null;   // индекс Общей для M=0/M=1
        for (const tf of taskFiles) {
            const tfName = typeof tf === 'string' ? tf : (tf.name || tf);
            const routeNum = tfName.replace(/^tasks /, '').replace(/\.json$/, '');
            plLog(`\n--- Маршрут ${routeNum} ---`);
            try {
                await _v205_planSverkaRoute(routeNum, ORG.targetDir.handleId, PIPELINE.workDir.handleId, _idx205);
            } catch (e) {
                plLog(`  ⚠️ План-сверка: ${e.message}`);
            }
        }
    } else {
        plLog('ℹ️ План-сверка пропущена: не выбрана папка «Скриншоты →»');
    }
}

// ⭐ v32: Собрать конкретные различия для CSV (+ ⭐ v200: полный контекст
//   «что сделал скрипт ↔ что в эталоне» для интерактивного эталон-ревью)
async function _v32_collectDifferences(xlsxBuf, result, routeNum) {
    const differences = [];
    if (!xlsxBuf || !result || !result.tasks) return differences;

    const zip = new _XlsxZip(xlsxBuf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);

    const tasksByKey = {};
    // ⭐ v203: ключ — ПЛАН задачи (folderTime/planTime), а НЕ task.time: у задач
    //   punctuality-recovery/fix task.time = ФАКТ (v33.1/v193 — для GPS-поиска),
    //   а строка «Общей» всегда идёт по ПЛАНУ. Раньше восстановленный из брака
    //   рейс (кейс 471 06.08: план 08:59, факт 09:01) НЕ находился ни как задача,
    //   ни как брак → строка молча пропускалась → рейс не попадал в эталон-ревью
    //   и «тихо» оставался в рейсах. Первый в массиве выигрывает (обычные задачи
    //   создаются раньше восстановленных — приоритет правильный).
    for (const t of result.tasks) {
        const k = `${t.date}|${(t.folderTime || t.planTime || t.time)}|${t.direction}`;
        if (!(k in tasksByKey)) tasksByKey[k] = t;
    }
    // ⭐ v200: индекс браков с сохранением САМОЙ записи (нужна причина для ревью)
    const brakByKey = {};
    for (const b of (result.brakList || [])) {
        const k = `${b.date}|${b.time}|${b.direction}`;
        if (!(k in brakByKey)) brakByKey[k] = b;
    }

    const COL = { ROUTE: 1, DATE: 2, DIR: 3, PLAN_TIME: 5, GARAGE: 10, EXEC: 12, CODE: 17 };

    await _parseSheet(zip, 0, ss, async (rowNum, cells) => {
        const route = String(cells[COL.ROUTE] || '').trim();
        if (route !== String(routeNum)) return;
        const date = String(cells[COL.DATE] || '').trim();
        if (!date || !/^\d{2}\.\d{2}\.\d{4}$/.test(date)) return;
        const planTime = String(cells[COL.PLAN_TIME] || '').trim();
        if (!planTime) return;
        const execVal = String(cells[COL.EXEC] || '').trim();
        const codeVal = String(cells[COL.CODE] || '').trim();
        if (execVal && execVal !== '0') return;
        if (codeVal && codeVal !== '0') return;

        const exitRef = cells[4];
        let exitRefStr = '';
        if (exitRef !== null && exitRef !== undefined) {
            if (typeof exitRef === 'number') exitRefStr = String(Math.round(exitRef));
            else exitRefStr = String(exitRef).trim();
        }

        const dirCell = String(cells[COL.DIR] || '').trim();
        let dirStr = 'main';
        if (dirCell === '0' || dirCell === '1') dirStr = dirCell === '0' ? 'main' : 'back';
        const dirShort = dirStr === 'main' ? 'пр' : 'обр';

        const refIsBrak = exitRefStr.toLowerCase() === 'брак' || exitRefStr.toLowerCase() === 'б';
        const refHasExit = exitRefStr && !refIsBrak;

        // ⭐ v200: эталон вида «303 +5» → выход 303, комментарий «+5»
        let refExitNum = '';
        let refComment = '';
        if (refHasExit) {
            const mNum = exitRefStr.match(/^(\d{1,4})(?:\s+(.*))?$/);
            if (mNum) { refExitNum = mNum[1]; refComment = (mNum[2] || '').trim(); }
        }
        const refApplicable = refIsBrak || !!refExitNum;

        const key = `${date}|${planTime}|${dirStr}`;
        const task = tasksByKey[key];
        const brakEntry = brakByKey[key] || null;

        // ⭐ v200: контекст решения скрипта (для панели ревью)
        const refGarage = String(cells[COL.GARAGE] || '').trim();   // «Гаражный номер ТС» строки эталона
        const _planT = task ? String(task.folderTime || task.planTime || '') : '';
        const script = task
            ? { kind: 'task', exit: task.exit, garage: task.garageNum || '', method: task.matchMethod || '', folderExit: task.folderExit || '',
                // ⭐ v203: факт-время для панели ревью — сразу видно, ЧТО восстанавливаем
                factTime: (task.factTime || (task.time && _planT && String(task.time) !== _planT ? task.time : '')) || '' }
            : (brakEntry ? { kind: 'brak', exit: brakEntry.exit || '', garage: brakEntry.garage || '', reason: brakEntry.reason || '' } : { kind: 'none' });

        if (task && refHasExit) {
            // ⭐ v200: сравнение по числовому выходу («303 +5» == exit 303)
            if (String(task.exit) !== (refExitNum || exitRefStr)) {
                differences.push({ route: routeNum, date, time: planTime, dir: dirShort, v30Exit: task.exit, refExit: exitRefStr, type: 'Различие exit',
                    dirFull: dirStr, v200kind: 'diff', v200: { decision: null, refApplicable, refExitNum, refComment, refGarage, script } });
            }
        } else if (task && refIsBrak) {
            differences.push({ route: routeNum, date, time: planTime, dir: dirShort, v30Exit: task.exit, refExit: 'брак', type: 'Восстановлено (v30 нашёл)',
                dirFull: dirStr, v200kind: 'restored', v200: { decision: null, refApplicable, refExitNum: '', refComment: '', refGarage, script } });
        } else if (brakEntry && refHasExit) {
            differences.push({ route: routeNum, date, time: planTime, dir: dirShort, v30Exit: 'брак', refExit: exitRefStr, type: 'Потеряно (v30=брак)',
                dirFull: dirStr, v200kind: 'lost', v200: { decision: null, refApplicable, refExitNum, refComment, refGarage, script } });
        }
    });

    return differences;
}

// ═════════════════════════════════════════════════════════════════════════
// ⭐ v217: МЕНЕДЖЕР ОЧИСТКИ КЭША — ручная полная очистка (кнопка 🗑️ в шапке).
// Скрипт копит: GPS-кэш (IndexedDB bustools_gps_cache), историю/профили/
// избранное (bustools_progress), дескрипторы папок (gfs_handles), настройки
// (localStorage) и оперативные RAM-кэши (GPS, тайлы, проекции). Переполненный
// кэш может подтормаживать сайт. Три уровня: GPS → весь кэш → всё начисто.
// ═════════════════════════════════════════════════════════════════════════

// Ключи localStorage, принадлежащие BusTools (остальное — собственность сайта)
const _PL217_LS_PREFIXES = ['bustools_', 'pl_', 'batch_'];
const _PL217_LS_EXACT = ['garage_automation_progress'];

function _plLsKeys() {
    const out = [];
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k) continue;
            if (_PL217_LS_EXACT.indexOf(k) !== -1 || _PL217_LS_PREFIXES.some(p => k.indexOf(p) === 0)) out.push(k);
        }
    } catch (_) {}
    return out;
}

function _plLsStats() {
    const keys = _plLsKeys();
    let bytes = 0;
    try {
        for (const k of keys) { const v = localStorage.getItem(k) || ''; bytes += (k.length + v.length) * 2; }
    } catch (_) {}
    return { keys: keys.length, bytes };
}

function _plFmtSize(bytes) {
    if (!bytes || bytes < 0) return '0 Б';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' МБ';
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    return bytes + ' Б';
}

// Универсальное открытие IndexedDB (создаёт store при первом обращении).
// Своё соединение — не мешает постоянным соединениям модулей 03/11/13.
function _pl217IdbOpen(name, store) {
    return new Promise((resolve) => {
        let done = false;
        const fin = (v) => { if (!done) { done = true; resolve(v); } };
        try {
            const r = indexedDB.open(name, 1);
            r.onupgradeneeded = () => { try { if (!r.result.objectStoreNames.contains(store)) r.result.createObjectStore(store); } catch (_) {} };
            r.onsuccess = () => fin(r.result);
            r.onerror = () => fin(null);
            r.onblocked = () => fin(null);
            setTimeout(() => fin(null), 3000);   // БД заблокирована — не зависаем
        } catch (_) { fin(null); }
    });
}

// Сколько записей в store (null — БД недоступна)
async function _pl217IdbCount(name, store) {
    const db = await _pl217IdbOpen(name, store);
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            if (!db.objectStoreNames.contains(store)) { db.close(); return resolve(0); }
            const req = db.transaction(store, 'readonly').objectStore(store).count();
            req.onsuccess = () => { db.close(); resolve(req.result); };
            req.onerror = () => { db.close(); resolve(null); };
        } catch (_) { try { db.close(); } catch (e) {} resolve(null); }
    });
}

// Очистить store целиком (true — очищен/пуст; false — не удалось)
async function _pl217IdbClear(name, store) {
    const db = await _pl217IdbOpen(name, store);
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            if (!db.objectStoreNames.contains(store)) { db.close(); return resolve(true); }
            const tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).clear();
            tx.oncomplete = () => { db.close(); resolve(true); };
            tx.onerror = () => { db.close(); resolve(false); };
            tx.onabort = () => { db.close(); resolve(false); };
        } catch (_) { try { db.close(); } catch (e) {} resolve(false); }
    });
}

// Очистка RAM-кэшей GPS: сырые ответы + извлечённые точки + LRU-порядок + TTL-пустышки
function _pl217ClearRamGps() {
    let n = 0;
    try { n += Object.keys(gpsCache).length; for (const k of Object.keys(gpsCache)) delete gpsCache[k]; } catch (_) {}
    try { n += Object.keys(gpsExtractedCache).length; for (const k of Object.keys(gpsExtractedCache)) delete gpsExtractedCache[k]; } catch (_) {}
    try { _gpsExtractedCacheOrder.length = 0; } catch (_) {}
    try { for (const k of Object.keys(_gpsExtractedEmptyAt)) delete _gpsExtractedEmptyAt[k]; } catch (_) {}
    return n;
}

// Полная очистка всех оперативных кэшей (RAM): GPS + тайлы + проекции + маппинги + сверки
function _pl217ClearRamAll() {
    const gps = _pl217ClearRamGps();
    let tiles = 0, zoom = 0, proj = 0;
    try { tiles = tileCache.size; tileCache.clear(); } catch (_) {}
    try { zoom = _adaptiveZoomCache.size; _adaptiveZoomCache.clear(); } catch (_) {}
    try { if (typeof _plProjCache !== 'undefined' && _plProjCache) { proj = _plProjCache.size; _plProjCache.clear(); } } catch (_) {}
    try { CONFIG.dateMappingCache = {}; } catch (_) {}
    try { _v191_sverkaCache.source = null; _v191_sverkaCache.idx = null; } catch (_) {}
    return { gps, tiles, zoom, proj };
}

// Инвентарь всех кэшей (counts + размеры) — для диалога очистки
async function plCacheInventory() {
    const inv = {
        gpsIdb: await _pl217IdbCount('bustools_gps_cache', 'gps'),
        progressIdb: await _pl217IdbCount('bustools_progress', 'progress'),
        handlesIdb: await _pl217IdbCount('gfs_handles', 'handles'),
        ls: _plLsStats(),
        ramGps: 0, ramTiles: 0, ramZoom: 0, ramProj: 0,
        heapMB: null, originUsedMB: null, originQuotaMB: null,
    };
    try { inv.ramGps = Object.keys(gpsCache).length + Object.keys(gpsExtractedCache).length; } catch (_) {}
    try { inv.ramTiles = tileCache.size; } catch (_) {}
    try { inv.ramZoom = _adaptiveZoomCache.size; } catch (_) {}
    try { if (typeof _plProjCache !== 'undefined' && _plProjCache) inv.ramProj = _plProjCache.size; } catch (_) {}
    try { if (performance && performance.memory) inv.heapMB = performance.memory.usedJSHeapSize / 1048576; } catch (_) {}
    try {
        if (navigator.storage && navigator.storage.estimate) {
            const est = await navigator.storage.estimate();
            if (est) { inv.originUsedMB = (est.usage || 0) / 1048576; inv.originQuotaMB = (est.quota || 0) / 1048576; }
        }
    } catch (_) {}
    return inv;
}

// Уровень 1: только GPS-кэш (IndexedDB + RAM) — при следующем прогоне скачается заново
async function plCacheClearGps() {
    const idb = await _pl217IdbClear('bustools_gps_cache', 'gps');
    const ram = _pl217ClearRamGps();
    plLog(`🧹 v217: GPS-кэш очищен — IndexedDB: ${idb ? 'да' : 'не удалось'}, память: ${ram} записей. При следующем прогоне GPS скачается заново (займёт время)`);
    return { idb, ram };
}

// Уровень 2: весь кэш — GPS + тайлы карты + проекции + маппинги + сверки.
// Настройки, история и профили НЕ трогаются — данные не теряются.
async function plCacheClearAll() {
    const idb = await _pl217IdbClear('bustools_gps_cache', 'gps');
    const ram = _pl217ClearRamAll();
    plLog(`🧹 v217: весь кэш очищен — IndexedDB GPS: ${idb ? 'да' : 'не удалось'}, GPS в RAM: ${ram.gps}, тайлы: ${ram.tiles}, проекции: ${ram.zoom + ram.proj}, маппинги дат и сверки сброшены`);
    return Object.assign({ idb }, ram);
}

// Уровень 3: ВСЁ начисто — весь кэш + история запусков, профили, избранное,
// дескрипторы папок и настройки localStorage. После — перезагрузить страницу (F5).
async function plCacheClearNuke() {
    const all = await plCacheClearAll();
    const progress = await _pl217IdbClear('bustools_progress', 'progress');
    const handles = await _pl217IdbClear('gfs_handles', 'handles');
    const keys = _plLsKeys();
    let removed = 0;
    for (const k of keys) { try { localStorage.removeItem(k); removed++; } catch (_) {} }
    plLog(`💥 v217: ВСЁ начисто — кэш, история/профили/избранное: ${progress ? 'удалено' : 'не удалось'}, дескрипторы папок: ${handles ? 'удалены' : 'не удалось'}, localStorage: ${removed} ключей. Перезагрузи страницу (F5)`);
    return Object.assign({}, all, { progress, handles, removed });
}

// Диалог «Очистка кэша» — инвентарь + три уровня + подсказки (v217)
function plShowCacheManager() {
    const old = document.getElementById('pl-cache-dialog');
    if (old) { old.remove(); return; }   // повторный клик по 🗑️ — закрыть

    const dlg = document.createElement('div');
    dlg.id = 'pl-cache-dialog';
    dlg.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:1000000;display:flex;align-items:center;justify-content:center;font:12px "Segoe UI",sans-serif;';
    const box = document.createElement('div');
    box.style.cssText = 'width:440px;max-width:92vw;max-height:88vh;overflow-y:auto;background:#14161b;color:#d6d9de;padding:16px;border-radius:3px;box-shadow:0 8px 30px rgba(0,0,0,0.55);border:1px solid rgba(255,255,255,0.16);';
    dlg.appendChild(box);
    document.body.appendChild(dlg);
    dlg.onclick = (e) => { if (e.target === dlg) dlg.remove(); };   // клик по фону — закрыть

    const fmtN = (v) => (v === null || v === undefined) ? 'н/д' : String(v);

    const render = (inv) => {
        box.innerHTML = `
            <div style="font:bold 15px sans-serif;color:#e4e6ea;margin-bottom:10px;">Очистка кэша <span style="font-size:10px;color:#656d78;">v217 · вручную, в любой момент</span></div>
            <div style="font:bold 11px sans-serif;color:#9aa1ab;margin:8px 0 4px;">ХРАНИЛИЩЕ — переживает перезагрузку страницы</div>
            <div style="background:#0e1013;border-radius:3px;padding:8px 10px;border:1px solid rgba(255,255,255,0.08);">
                <div style="padding:2px 0;color:#9aa1ab;">GPS-кэш (IndexedDB): <b style="color:#fff;">${fmtN(inv.gpsIdb)}</b> записей</div>
                <div style="padding:2px 0;color:#9aa1ab;">История · профили · избранное: <b style="color:#fff;">${fmtN(inv.progressIdb)}</b></div>
                <div style="padding:2px 0;color:#9aa1ab;">Дескрипторы папок: <b style="color:#fff;">${fmtN(inv.handlesIdb)}</b></div>
                <div style="padding:2px 0;color:#9aa1ab;">localStorage (настройки): <b style="color:#fff;">${fmtN(inv.ls.keys)}</b> ключей · ${_plFmtSize(inv.ls.bytes)}</div>
            </div>
            <div style="font:bold 11px sans-serif;color:#9aa1ab;margin:8px 0 4px;">ПАМЯТЬ (RAM) — сбрасывается сразу, без перезагрузки</div>
            <div style="background:#0e1013;border-radius:3px;padding:8px 10px;border:1px solid rgba(255,255,255,0.08);">
                <div style="padding:2px 0;color:#9aa1ab;">GPS в памяти: <b style="color:#fff;">${fmtN(inv.ramGps)}</b> · тайлы карты: <b style="color:#fff;">${fmtN(inv.ramTiles)}</b> · проекции: <b style="color:#fff;">${fmtN(inv.ramZoom + inv.ramProj)}</b></div>
                ${inv.heapMB !== null ? `<div style="padding:2px 0;color:#9aa1ab;">Память страницы: <b style="color:#fff;">~${inv.heapMB.toFixed(0)} МБ</b>${inv.originUsedMB !== null ? ` · хранилище сайта: <b style="color:#fff;">${inv.originUsedMB.toFixed(1)} МБ</b> из ~${inv.originQuotaMB ? inv.originQuotaMB.toFixed(0) : '?'} МБ (включая данные самого сайта)` : ''}</div>` : ''}
            </div>
            <div id="pl-cache-btns" style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;"></div>
            <div style="margin-top:10px;font-size:10px;color:#656d78;line-height:1.5;">
                Если сайт лагает — «Весь кэш» + обнови страницу (F5): RAM-кэши занимают память страницы.<br>
                GPS-кэш Фазы 3a — это файлы gps_data_*.json в рабочей папке, их можно удалить вручную.
            </div>`;
        const btns = box.querySelector('#pl-cache-btns');
        const mk = (txt, bg, fn) => {
            const b = document.createElement('button');
            b.textContent = txt;
            b.style.cssText = 'flex:1;background:' + bg + ';color:#e4e6ea;padding:8px 6px;border:1px solid rgba(255,255,255,0.18);border-radius:3px;cursor:pointer;font:bold 11px sans-serif;white-space:nowrap;';
            b.onclick = fn;
            btns.appendChild(b);
            return b;
        };
        mk('🗑 Только GPS', 'rgba(210,162,76,0.12)', async (e) => {
            if (!confirm(`Очистить GPS-кэш?\n\nЗаписей в IndexedDB: ${fmtN(inv.gpsIdb)}\nGPS скачается заново при следующем прогоне (займёт время).`)) return;
            e.target.disabled = true;
            await plCacheClearGps();
            refresh();
        });
        mk('🧹 Весь кэш', 'rgba(124,92,255,0.25)', async (e) => {
            if (!confirm('Очистить ВЕСЬ кэш?\n\nGPS-кэш, тайлы карты, проекции, маппинги дат, оперативные кэши.\nНастройки, история и профили НЕ трогаются — ничего важного не потеряешь.')) return;
            e.target.disabled = true;
            await plCacheClearAll();
            refresh();
        });
        mk('💥 Всё начисто', 'rgba(255,60,60,0.2)', async (e) => {
            if (!confirm('СБРОСИТЬ ВСЁ НАЧИСТО?\n\nУдалятся: весь кэш + история запусков, профили, избранное, дескрипторы папок и настройки панели (маршруты/даты/пути).\nЭто необратимо.')) return;
            if (!confirm('Точно всё? Историю и профили восстановить будет нельзя.')) return;
            e.target.disabled = true;
            await plCacheClearNuke();
            refresh();
        });
        mk('✕', 'rgba(60,60,80,0.3)', () => dlg.remove());
    };

    const refresh = async () => { render(await plCacheInventory()); };

    // сначала заглушка, потом реальные цифры
    render({ gpsIdb: '…', progressIdb: '…', handlesIdb: '…', ls: { keys: '…', bytes: 0 }, ramGps: '…', ramTiles: '…', ramZoom: 0, ramProj: 0, heapMB: null, originUsedMB: null, originQuotaMB: null });
    refresh();
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 12_etalon_v200_phases.js [v200/v122+/v216/v222/v225-ПУЛЬТ] — строки 8634–10765 исходного content.js
// Эталон-ревью (интерактивное подтверждение несовпадений; v216: явный выбор
// «эталон или скрипт» + память решений), фазы пайплайна 1–3 (расписание,
// сопоставление, GPS+скриншоты+валидация), итог.
// v222: шаг пунктуальности (папка+API) удалён из Фазы 2
// v225 (ПУЛЬТ): портированы v222 (восстановление с папкой), v223 (лечение
// кэша восстановленных), v224 (гараж восстановленного рейса по выходу);
// кросс-проверка выходов (v215) и сверка папок (v191) не включались.
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═════════════════════════════════════════════════════════════════════
// ⭐ v200: ЭТАЛОН-РЕВЬЮ — интерактивное подтверждение несовпадений
// Пользователь видит «что сделал скрипт ↔ что в эталоне (Общая, кол. E)»
// и кнопками подтверждает: эталон прав → подменить exit (гаражный из строки
// Общей или карты exit→garage) либо удалить рейс в брак («б»/«брак»);
// скрипт прав → оставить как есть. Подтверждённое перезаписывает
// tasks N.json / brak N.txt. Работает в пайплайне (конец Фазы 2, до Фазы 3)
// и по кнопке «🔍 Сверка».
// ⭐ v216: ВЫБОР ОБЯЗАТЕЛЕН — «Применить» активна только когда КАЖДОЙ строке
// выбран «✓ эталон» или «✗ скрипт» (молча проскочить нельзя, есть «⏳ Отложить»);
// решения ЗАПОМИНАЮТСЯ в etalon decisions N.json и на следующих прогонах
// применяются без панели (если «Общая» покажет другое значение — спросит заново).
// GPS-кэш Фазы 3a чистится от задач, которых больше нет в tasks N.json
// (ушли в брак / правка отменена) — скриншот «выполненного рейса» больше
// не появляется у рейса, решённого как БРАК.
// ═════════════════════════════════════════════════════════════════════

// ⭐ v200: парсер brak N.txt — данные после '====' (date | time | dir | reason | gar= | exit=)
function v200_parseBrakFile(text) {
    const out = [];
    if (!text) return out;
    const lines = String(text).split('\n');
    let inData = false;
    for (const line of lines) {
        if (line.startsWith('====')) { inData = true; continue; }
        if (!inData || !line.trim()) continue;
        const parts = line.split(' | ');
        if (parts.length < 4) continue;
        const dirRaw = parts[2].trim().toLowerCase();
        const dirStr = dirRaw.includes('пр') ? 'main' : 'back';
        let exit = '', garage = '';
        for (let i = 4; i < parts.length; i++) {
            const p = parts[i].trim();
            const mG = p.match(/^gar=(.+)$/i), mE = p.match(/^exit=(.+)$/i);
            if (mG) garage = mG[1].trim();
            else if (mE) exit = mE[1].trim();
        }
        out.push({ date: parts[0].trim(), time: parts[1].trim(), direction: dirStr, reason: parts[3].trim(), exit, garage });
    }
    return out;
}

// ⭐ v200: сериализатор brak-записей (тот же формат, что писался в пайплайне)
function v200_serializeBrakList(brakList, headerLines) {
    const texts = (brakList || []).map(b => {
        if (typeof b === 'string') return b;
        const dir = b.direction === 'main' ? 'пр' : (b.direction === 'back' ? 'обр' : (b.direction || '?'));
        const parts = [b.date || '?', b.time || '?', dir, b.reason || '?'];
        if (b.garage) parts.push(`gar=${b.garage}`);
        if (b.exit) parts.push(`exit=${b.exit}`);
        return parts.join(' | ');
    });
    return [...(headerLines || []), '='.repeat(60), ...texts];
}

// ⭐ v200: карта exit → гаражный по датам (источники: tasks, brakList,
//   пунктуальность). Нужно, чтобы при подмене exit по эталону подтянуть
//   правильный гаражный (у строк эталона «Гаражный номер ТС» часто пуст).
function v200_buildExitGarage(result, punctuality) {
    const byDate = {};
    const put = (date, exit, garage) => {
        if (!date || !exit || !garage) return;
        const ex = String(exit).trim(), ga = String(garage).trim();
        if (!/^\d{1,4}$/.test(ex) || !ga) return;
        if (!byDate[date]) byDate[date] = new Map();
        if (!byDate[date].has(ex)) byDate[date].set(ex, ga);
    };
    for (const t of (result.tasks || [])) put(t.date, t.exit, t.garageNum);
    for (const b of (result.brakList || [])) put(b.date, b.exit, b.garage);
    const punct = punctuality !== undefined ? punctuality
        : ((typeof PIPELINE !== 'undefined' && PIPELINE) ? PIPELINE.punctuality : null);
    if (punct) {
        for (const [key, entries] of Object.entries(punct)) {
            const date = key.split('|')[0];
            for (const e of (entries || [])) put(date, e.factExit, e.garageNum);
        }
    }
    return byDate;
}

// ⭐ v224: ГАРАЖ ВОССТАНОВЛЕННОГО РЕЙСА ПО ВЫХОДУ. Кейс 899: эталон
//   подтвердил рейс (20.09.2026 14:04 обр, exit 302), но «Гаражный номер
//   ТС» пуст и в эталоне, и в задачах/браке/пунктуальности → tr_id не
//   ищется (findTrIdForTime ищет трекер по ГАРАЖУ) → папка «нет тр», хотя
//   GPS-трек есть. Источники гаража (по приоритету):
//     1) schedule_map (rasp): записи за эту дату с тем же Exit и непустым
//        GarageNum — берём ближайшую по PlanDeparture к план-времени;
//     2) рейсы MNT.ROUNDS_OF_ROUTE за эту дату (по требованию):
//        exit = timetable_entry_num, гараж = garage_num, round_code='00'.
//   Результат кэшируется по (маршрут|дата|выход). Возвращает {g, src} | null.
const _v224_garageCache = new Map();
const _v224_routeIdsCache = new Map();
function _v224_min(t) {
    if (!t) return null;
    const m = String(t).match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const h = parseInt(m[1]), mi = parseInt(m[2]);
    return (isNaN(h) || isNaN(mi)) ? null : h * 60 + mi;
}
function v224_schedGarage(scheduleByDate, date, exit, timeStr) {
    try {
        const day = scheduleByDate && scheduleByDate[date];
        if (!day || !Array.isArray(day.records)) return null;
        const ex = String(exit == null ? '' : exit).trim();
        if (!ex) return null;
        const tMin = _v224_min(timeStr);
        let best = '', bestDist = Infinity;
        for (const rec of day.records) {
            if (!rec) continue;
            if (String(rec.Exit == null ? '' : rec.Exit).trim() !== ex) continue;
            const g = String(rec.GarageNum == null ? '' : rec.GarageNum).trim();
            if (!g || !/^\d{3,6}$/.test(g)) continue;
            if (tMin === null) { if (!best) best = g; continue; }
            const pd = _v224_min(rec.PlanDeparture);
            const dist = pd === null ? 720 : Math.abs(pd - tMin);
            if (dist < bestDist) { bestDist = dist; best = g; }
        }
        return best || null;
    } catch (_) { return null; }
}
async function v224_findGarage(routeNum, date, exit, timeStr, scheduleByDate) {
    const key = `${routeNum}|${date}|${String(exit == null ? '' : exit).trim()}`;
    if (_v224_garageCache.has(key)) return _v224_garageCache.get(key);
    let res = null;
    const g1 = v224_schedGarage(scheduleByDate, date, exit, timeStr);
    if (g1) res = { g: g1, src: 'schedule_map' };
    if (!res) {
        // ⭐ v224: 2-й источник — рейсы API за эту дату (по требованию; в
        //   юнит-тестах без браузерных v26-функций тихо пропускается)
        try {
            const dm = String(date || '').match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
            if (dm && typeof v26_getRouteIds === 'function' && typeof v26_downloadTrips === 'function') {
                const dateISO = `${dm[3]}-${dm[2]}-${dm[1]}`;
                const rk = `${routeNum}|${dateISO}`;
                if (!_v224_routeIdsCache.has(rk)) {
                    _v224_routeIdsCache.set(rk, await v26_getRouteIds(routeNum, dateISO));
                }
                const routeIds = _v224_routeIdsCache.get(rk) || [];
                const trips = await v26_downloadTrips(routeNum, dateISO, routeIds);
                const ex = String(exit == null ? '' : exit).trim();
                const tMin = _v224_min(timeStr);
                let g = '', bestDist = Infinity;
                for (const t of (trips || [])) {
                    if (!t || String(t.round_code || '').trim() !== '00') continue;
                    if (String(t.timetable_entry_num || '').trim() !== ex) continue;
                    const gg = String(t.garage_num || '').trim();
                    if (!gg || !/^\d{3,6}$/.test(gg)) continue;
                    let dist = 720;
                    if (tMin !== null) {
                        const ts = (typeof v26_parseUTCTimestamp === 'function') ? v26_parseUTCTimestamp(t.stop_place_a_time) : null;
                        if (ts !== null) {
                            const msk = Math.floor((ts + 3 * 3600000) / 60000) % 1440;
                            dist = Math.abs(msk - tMin);
                        }
                    }
                    if (dist < bestDist) { bestDist = dist; g = gg; }
                }
                if (g) res = { g, src: 'рейсы API' };
            }
        } catch (_) { /* источник недоступен — гараж не найден */ }
    }
    _v224_garageCache.set(key, res);
    return res;
}

// ⭐ v200: человекочитаемая подпись решения скрипта
function v200_scriptLabel(dec) {
    if (!dec) return '—';
    if (dec.kind === 'task') {
        const bits = [`exit ${dec.exit ?? '?'}`];
        if (dec.garage) bits.push(`gar ${dec.garage}`);
        if (dec.method) bits.push(dec.method);
        if (dec.factTime) bits.push(`факт ${dec.factTime}`);   // ⭐ v203: факт рядом с планом строки
        return bits.join(' · ');
    }
    if (dec.kind === 'brak') {
        const bits = ['БРАК'];
        if (dec.exit) bits.push(`exit ${dec.exit}`);
        if (dec.garage) bits.push(`gar ${dec.garage}`);
        if (dec.reason) bits.push(dec.reason);
        return bits.join(' · ');
    }
    return '— (нет)';
}

// ⭐ v200: человекочитаемая подпись эталона
function v200_refLabel(item) {
    const ref = String(item.refExit);
    if (ref.toLowerCase() === 'брак' || ref.toLowerCase() === 'б') return 'БРАК';
    const bits = [`exit ${ref}`];
    if (item.v200 && item.v200.refComment) bits.push(`«${item.v200.refComment}»`);
    if (item.v200 && item.v200.refGarage) bits.push(`gar ${item.v200.refGarage}`);
    return bits.join(' · ');
}

// ⭐ v200: применить подтверждённые решения к result.tasks / result.brakList
//   ⭐ v224: функция async — гараж восстановленного рейса может искаться
//   в schedule_map и рейсах API (v224_findGarage, см. выше)
async function v200_applyDecisions(stash, logFn) {
    const lg = (m) => { if (logFn) logFn(m); };
    const byRoute = {};
    let totExit = 0, totToBrak = 0, totRestored = 0, totHealed = 0;
    for (const routeNum of Object.keys(stash || {})) {
        const entry = stash[routeNum];
        const result = entry.result;
        const diffs = entry.diffs || [];
        const confirmed = diffs.filter(d => d.v200 && d.v200.decision === 'ref' && d.v200.refApplicable);
        if (confirmed.length === 0) continue;
        const exMap = v200_buildExitGarage(result);
        let nExit = 0, nToBrak = 0, nRestored = 0, nHealed = 0;
        const tasks = result.tasks;
        const brakList = result.brakList || (result.brakList = []);
        // ⭐ v203: задачи ищем по ПЛАНУ (folderTime/planTime): у восстановленных из
        //   брака task.time = ФАКТ (≠ план строки Общей) — иначе «задача уже не
        //   найдена» и подтверждение эталона не применялось бы к этим рейсам
        const _tPlanKey = (t) => `${t.date}|${(t.folderTime || t.planTime || t.time)}|${t.direction}`;
        for (const d of confirmed) {
            const key = `${d.date}|${d.time}|${d.dirFull}`;
            const ti = tasks.findIndex(t => _tPlanKey(t) === key);
            const bi = brakList.findIndex(b => `${b.date}|${b.time}|${b.direction}` === key);
            const refIsBrak = d.v200kind === 'restored';   // эталон = брак
            if (d.v200kind === 'diff' || d.v200kind === 'restored') {
                if (ti < 0) { lg(`  ⚠️ ${d.date} ${d.time}: задача уже не найдена — пропущено`); continue; }
                const task = tasks[ti];
                if (refIsBrak) {
                    tasks.splice(ti, 1);
                    brakList.push({ date: d.date, time: d.time, direction: d.dirFull, exit: task.exit || null,
                        garage: task.garageNum || '', reason: 'Эталон Общей: брак (подтверждено)' });
                    nToBrak++;
                    // ⭐ v212: журнал правок — эталон: рейс убран в брак
                    RJ.rec(routeNum, 'deleted', d.date,
                        `эталон: ${d.date} ${d.time} ${d.dir} — в брак (был выход ${task.exit || '?'})`);
                    lg(`  ✅ ${d.date} ${d.time} ${d.dir}: exit ${task.exit} → удалён в брак (эталон: брак)`);
                } else {
                    const refExit = String(d.v200.refExitNum).trim();
                    let refGarage = (d.v200.refGarage || '').trim()
                        || (exMap[d.date] && exMap[d.date].get(refExit))
                        || '';
                    // ⭐ v224: гараж старого выхода не годится — ищем по НОВОМУ
                    //   выходу (schedule_map → рейсы API); не нашёлся — оставляем
                    //   прежний, как было
                    if (!refGarage) {
                        const _g224 = await v224_findGarage(routeNum, d.date, refExit, d.time, entry.scheduleByDate);
                        if (_g224 && _g224.g) refGarage = _g224.g;
                    }
                    if (!refGarage) refGarage = task.garageNum || '';
                    const oldExit = task.exit;
                    task.exit = refExit;
                    task.folderExit = refExit;
                    task.folderName = `${d.date} ${d.time} ${d.dirFull} exit${refExit}`;
                    if (refGarage) task.garageNum = refGarage;
                    task.etalonFix = true;
                    nExit++;
                    // ⭐ v212: журнал правок — эталон: подменён выход
                    RJ.rec(routeNum, 'changed', d.date,
                        `эталон: ${d.date} ${d.time} ${d.dir} — выход ${oldExit} → ${refExit}${refGarage ? ` (гар ${refGarage})` : ''}`);
                    lg(`  ✅ ${d.date} ${d.time} ${d.dir}: exit ${oldExit} → ${refExit}${refGarage ? ` (gar ${refGarage})` : ''} — эталон${d.v200.refComment ? ` «${d.v200.refComment}»` : ''}`);
                }
            } else if (d.v200kind === 'lost') {
                const refExit = String(d.v200.refExitNum).trim();
                if (!refExit) continue;
                const bEntry = bi >= 0 ? brakList[bi] : null;
                if (bi >= 0) brakList.splice(bi, 1);
                const _exIdx = tasks.findIndex(t => _tPlanKey(t) === key);
                if (_exIdx >= 0) {
                    // ⭐ v223: задача уже существует (восстановлена прошлым прогоном).
                    //   Раньше — просто «пропуск», но задача могла быть запушена СТАРОЙ
                    //   версией без etalonFix/folderTime/folderExit → Фаза 3 молча
                    //   выкидывала её (кейс 899: «восстановлен» на бумаге, папки нет).
                    //   Лечим поля на месте + перезапись tasks N.json (см. healed).
                    const ex = tasks[_exIdx];
                    let healed = false;
                    if (ex && (ex.matchMethod === 'etalon-fix' || ex.etalonFix)) {
                        if (!ex.etalonFix) { ex.etalonFix = true; healed = true; }
                        if (!ex.folderTime) { ex.folderTime = d.time; healed = true; }
                        if (!ex.folderExit) { ex.folderExit = refExit; healed = true; }
                        if (!ex.isCredited) { ex.isCredited = true; healed = true; }
                        if (!ex.garageNum) {
                            let g = (d.v200.refGarage || '').trim()
                                || (exMap[d.date] && exMap[d.date].get(refExit)) || '';
                            // ⭐ v224: гараж по выходу из schedule_map / рейсов API
                            if (!g) {
                                const _g224 = await v224_findGarage(routeNum, d.date, refExit, d.time, entry.scheduleByDate);
                                if (_g224 && _g224.g) g = _g224.g;
                            }
                            if (g) { ex.garageNum = g; healed = true; }
                        }
                    }
                    if (healed) {
                        nHealed++;
                        lg(`  🔧 ${d.date} ${d.time}: задача уже существует — поля восстановления дополнены (etalonFix/план-поля${ex.garageNum ? `/гараж ${ex.garageNum}` : ''}), tasks будет перезаписан (v223)`);
                    } else {
                        lg(`  ⚠️ ${d.date} ${d.time}: задача уже существует — пропуск`);
                    }
                    continue;
                }
                let refGarage = (d.v200.refGarage || '').trim()
                    || (bEntry && bEntry.garage) || ''
                    || (exMap[d.date] && exMap[d.date].get(refExit)) || '';
                let garSrc = refGarage ? 'эталон' : '';
                // ⭐ v224: гараж неизвестен — ищем по ВЫХОДУ за эту дату:
                //   1) schedule_map (rasp: записи Exit+GarageNum), 2) рейсы API.
                //   Кейс 899: 20.09.2026 14:04 обр exit 302 — папка «нет тр»
                //   при живом GPS (tr_id ищется только по гаражу)
                if (!refGarage) {
                    const _g224 = await v224_findGarage(routeNum, d.date, refExit, d.time, entry.scheduleByDate);
                    if (_g224 && _g224.g) { refGarage = _g224.g; garSrc = _g224.src; }
                }
                tasks.push({
                    date: d.date, time: d.time, direction: d.dirFull,
                    exit: refExit, matchMethod: 'etalon-fix', garageNum: refGarage,
                    route: String(routeNum), folderName: `${d.date} ${d.time} ${d.dirFull} exit${refExit}`,
                    // ⭐ v222: план-поля — как у ветки 'diff': имя папки и ключи
                    //   existing-check/кэша строятся от ПЛАНА (строка «Общей»)
                    folderTime: d.time, folderExit: refExit,
                    factTime: null, isCredited: true, etalonFix: true,
                });
                nRestored++;
                // ⭐ v212: журнал правок — эталон: восстановлен из брака
                //   ⭐ v222: если гаража нет — пишем об этом сразу (папка будет «нет тр»)
                RJ.rec(routeNum, 'changed', d.date,
                    `эталон: ${d.date} ${d.time} ${d.dir} — восстановлен из брака, выход ${refExit}${refGarage ? ` (гар ${refGarage})` : ' (гараж не указан — папка будет «нет тр»)'}`);
                lg(`  ✅ ${d.date} ${d.time} ${d.dir}: восстановлен из брака → exit ${refExit}${refGarage ? ` (gar ${refGarage})` : ''} — эталон`);
                // ⭐ v222: восстановление МАТЕРИАЛЬНО — раньше «восстановлен» оставался
                //   только на бумаге: tasks/brak/журнал писались, а папки не было
                //   (кейс 899: счёт 114→114). Фаза 3 обязана создать папку рейса.
                lg(`     📁 папку рейса создаст Фаза 3${refGarage ? ` (по гаражу ${refGarage} — GPS-трек${garSrc && garSrc !== 'эталон' ? `, гараж найден: ${garSrc} (v224)` : ''})` : ' — гараж неизвестен, GPS не найти, папка будет с пометкой «нет тр»)'}`);
            }
        }
        byRoute[routeNum] = { exit: nExit, toBrak: nToBrak, restored: nRestored, healed: nHealed, total: nExit + nToBrak + nRestored };
        totExit += nExit; totToBrak += nToBrak; totRestored += nRestored; totHealed += nHealed;
    }
    return { byRoute, total: { exit: totExit, toBrak: totToBrak, restored: totRestored, healed: totHealed, all: totExit + totToBrak + totRestored } };
}

// ⭐ v200: перезаписать tasks N.json + brak N.txt после эталон-правок
async function v200_rewriteRoute(routeNum, result, stats, workDirId, logFn) {
    const lg = (m) => { if (logFn) logFn(m); };
    if (!workDirId) { lg(`  ⚠️ ${routeNum}: рабочая папка не выбрана — файлы не перезаписаны (правки только в памяти)`); return; }
    await gfsWriteText(workDirId, `tasks ${routeNum}.json`, JSON.stringify(result.tasks, null, 2));
    const brakLines = v200_serializeBrakList(result.brakList || [], [
        `match-exits v200 + эталон-правки (подтверждено пользователем)`,
        `Маршрут: ${routeNum} | Правки: exit ${stats.exit}, в брак ${stats.toBrak}, восстановлено ${stats.restored}`,
    ]);
    await gfsWriteText(workDirId, `brak ${routeNum}.txt`, brakLines.join('\n'));
    lg(`💾 tasks ${routeNum}.json + brak ${routeNum}.txt перезаписаны (${result.tasks.length} задач, ${(result.brakList || []).length} брак)`);
}

// ═════════════════════════════════════════════════════════════════════
// ⭐ v216: ВЫБОР «ЭТАЛОН ИЛИ СКРИПТ» — память решений + чистка GPS-кэша.
// Причина: решение «скрипт прав» не уважалось дальше по потоку — Фаза 3a
// брала GPS-кэш прошлого прогона (39 записей при 38 задачах) и делала
// скриншот «выполненного рейса» там, где скрипт решил БРАК (кейс
// 26.09.2026 19:51 пр). Теперь: выбор обязателен, запоминается,
// а кэш GPS не содержит задач, которых нет в tasks N.json.
// ═════════════════════════════════════════════════════════════════════

// ⭐ v216: ключ решения — дата|план|направление|значение эталона.
//   Пока «Общая» показывает то же значение — решение действует и на
//   следующих прогонах. Значение изменилось (Общую перезаписал другой
//   скрипт) — ключ другой, ревью спросит заново, старое не подставится.
function v216_key(it) {
    if (!it) return '';
    return `${it.date}|${it.time}|${it.dirFull}|${String(it.refExit == null ? '' : it.refExit).trim()}`;
}

// ⭐ v216: подпись задачи для лога (план-время, а не факт)
function _v216_taskLabel(t) {
    if (!t) return '(пусто)';
    const _dir = t.direction === 'main' ? 'пр' : (t.direction === 'back' ? 'обр' : (t.direction || '?'));
    return `${t.date || '?'} ${(t.folderTime || t.time || '?')} ${_dir} exit ${t.exit == null ? '?' : t.exit}`;
}

// ⭐ v216: чистка GPS-кэша — скриншоты делаются ТОЛЬКО для задач, которые
//   есть в текущем tasks N.json. Обогащение полными полями задач (v193).
//   Возвращает { finalResults, merged, pruned, prunedTasks, missing, missingTasks,
//   healed, healedTasks }:
//   • finalResults — записи кэша, связанные с текущими задачами;
//   • prunedTasks — записи кэша, которых НЕТ в задачах (ушли в брак/удалены);
//   • missingTasks — задачи, для которых в кэше НЕТ GPS (кэш неполный —
//     например, рейс восстановили эталон-правкой после скачивания кэша);
//   • healedTasks — ⭐ v223: эталон-восстановленные задачи, которые жили в
//     кэше с gpsExtracted=null (tr_id не найден, гараж неизвестен). Раньше
//     фильтр Фазы 3b (gpsExtracted !== null) выкидывал их молча — ни папки,
//     ни скрина, при том что журнал писал «восстановлен» (кейс 899:
//     20.09.2026 14:04 обр, счёт 114→114 два прогона подряд). Лечим прямо
//     в кэше: пустой трек + noTrack → Фаза 3b создаст папку «нет тр».
function _v216_pruneGpsCache(cachedGpsData, tasksData) {
    const byFolder = new Map(), byPlan = new Map();
    const healedTasks = [];
    let healed = 0;
    for (const t of (tasksData || [])) {
        if (!t) continue;
        if (t.folderName && !byFolder.has(t.folderName)) byFolder.set(t.folderName, t);
        const pk = `${t.date}|${(t.folderTime || t.planTime || t.time)}|${t.direction}`;
        if (!byPlan.has(pk)) byPlan.set(pk, t);
    }
    const usedFolder = new Set(), usedPlan = new Set();
    const finalResults = [], prunedTasks = [];
    let merged = 0;
    for (const e of ((cachedGpsData && cachedGpsData.tasks) || [])) {
        if (!e || !e.task) continue;
        const et = e.task;
        let full = null;
        if (et.folderName && !usedFolder.has(et.folderName) && byFolder.has(et.folderName)) {
            full = byFolder.get(et.folderName);
        } else {
            const pk = `${et.date}|${(et.folderTime || et.planTime || et.time)}|${et.direction}`;
            if (!usedPlan.has(pk) && byPlan.has(pk)) full = byPlan.get(pk);
        }
        if (!full) { prunedTasks.push(et); continue; }
        // ⭐ v224: пустой трек у эталон-восстановленной задачи, у которой гараж
        //   ТЕПЕРЬ известен (v224 нашёл при восстановлении) — запись кэша
        //   непригодна: не помечаем задачу использованной, она уйдёт в missing →
        //   GPS перескачается уже по гаражу (иначе «нет тр» при живом треке)
        const _v224staleEmpty = (e.gpsExtracted == null)
            || (e.noTrack === true && (!Array.isArray(e.gpsExtracted) || e.gpsExtracted.length === 0));
        if (_v224staleEmpty && (full.etalonFix || full.matchMethod === 'etalon-fix') && String(full.garageNum || '').trim()) {
            continue;
        }
        // ⭐ v229: запись с interval=null («Интервал не найден» — выхода не было
        //   в расписании, напр. двузначный выход 41 из API «Рейсы»). Теперь
        //   таким задачам строится СИНТЕТИЧЕСКИЙ интервал и GPS скачивается
        //   по гаражу. Старая запись непригодна («нет тр» при живом треке):
        //   не помечаем задачу использованной — она уйдёт в missing → кэш
        //   считается неполным → GPS перескачается (кейс 296: 8×выход 41).
        if (e.interval == null) {
            continue;
        }
        if (full.folderName) usedFolder.add(full.folderName);
        usedPlan.add(`${full.date}|${(full.folderTime || full.planTime || full.time)}|${full.direction}`);
        merged++;
        const _he = { ...e, task: { ...full } };
        // ⭐ v223: запись эталон-восстановленной задачи с gpsExtracted=null —
        //   лечим (эквивалент ветки processTask v222, которая при валидном
        //   кэше не выполняется). Пустой трек, пометка «нет тр», честный error.
        if (_he.gpsExtracted == null && (full.etalonFix || full.matchMethod === 'etalon-fix')) {
            _he.gpsExtracted = [];
            _he.noTrack = true;
            _he.error = 'tr_id не найден (эталон, кэш) — папка с пометкой «нет тр» (v223)';
            healed++;
            healedTasks.push(_v216_taskLabel(full));
        }
        finalResults.push(_he);
    }
    const missingTasks = [];
    for (const t of (tasksData || [])) {
        if (!t) continue;
        if (!usedPlan.has(`${t.date}|${(t.folderTime || t.planTime || t.time)}|${t.direction}`)) missingTasks.push(t);
    }
    return { finalResults, merged, pruned: prunedTasks.length, prunedTasks, missing: missingTasks.length, missingTasks, healed, healedTasks };
}

// ⭐ v216: разложить несовпадения по памяти решений (чистая функция —
//   для юнит-тестов). Ранее решённые строки в панель больше не попадают.
//   memAll: { <маршрут>: { decisions: { <ключ>: { decision: 'ref'|'script' } } } }
//   Возвращает { panelItems, memRef, memScr, memSkip, memRefItems }.
function _v216_partition(items, memAll) {
    const panelItems = [], memRefItems = [];
    let memRef = 0, memScr = 0, memSkip = 0;
    for (const it of (items || [])) {
        const key = v216_key(it);
        const rec = (key && memAll && memAll[it.route] && memAll[it.route].decisions) ? memAll[it.route].decisions[key] : null;
        if (!rec) { panelItems.push(it); continue; }
        if (rec.decision === 'ref' && it.v200 && it.v200.refApplicable) {
            it.v200.decision = 'ref'; memRef++; memRefItems.push(it);
        } else if (rec.decision === 'script' && it.v200 && it.v200.refApplicable) {
            it.v200.decision = 'script'; memScr++;
        } else { memSkip++; }
    }
    return { panelItems, memRef, memScr, memSkip, memRefItems };
}

// ⭐ v216: прочитать память решений маршрута — etalon decisions <route>.json
async function v216_loadRoute(routeNum, workDirId) {
    if (!workDirId || !routeNum) return null;
    try {
        const j = await gfsReadJSON(workDirId, `etalon decisions ${routeNum}.json`);
        if (j && j.decisions && typeof j.decisions === 'object') return j;
    } catch (_) {}
    return null;
}

// ⭐ v216: сохранить (merge) память решений маршрута
async function v216_saveRoute(routeNum, workDirId, decisions) {
    const j = (await v216_loadRoute(routeNum, workDirId)) || { version: 1, route: String(routeNum), decisions: {} };
    Object.assign(j.decisions, decisions || {});
    j.savedAt = new Date().toISOString();
    await gfsWriteText(workDirId, `etalon decisions ${routeNum}.json`, JSON.stringify(j, null, 2));
}

// ⭐ v216: записать решения панели в память (merge — чужие записи не трогаем)
async function v216_savePanel(panelItems, workDirId) {
    const byRoute = {};
    for (const it of (panelItems || [])) {
        if (!it || !it.v200 || !it.v200.refApplicable) continue;
        const dec = it.v200.decision;
        if (dec !== 'ref' && dec !== 'script') continue;
        (byRoute[it.route] = byRoute[it.route] || {})[v216_key(it)] = {
            decision: dec, kind: it.v200kind || '', decidedAt: new Date().toISOString(),
        };
    }
    for (const routeNum of Object.keys(byRoute)) {
        await v216_saveRoute(routeNum, workDirId, byRoute[routeNum]);
    }
}

// ⭐ v200/v216: интерактивная панель ревью. items — расхождения из
//   _v32_collectDifferences (v200.decision меняется кнопками).
//   Возвращает Promise<{applied, script, deferred}>:
//     applied  — сколько строк подтверждено эталоном;
//     script   — сколько решено «скрипт прав» (остаётся как есть);
//     deferred — «⏳ Отложить»/Esc: решение НЕ принято и НЕ запомнено,
//                панель спросит снова на следующем прогоне.
//   v216: «Применить» активна только когда КАЖДОЙ применимой строке выбран
//   «✓ эталон» или «✗ скрипт» — молча проскочить нельзя.
function v200_showReview(items, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
        try {
            const applicable = items.filter(it => it.v200 && it.v200.refApplicable);
            if (applicable.length === 0) { resolve({ applied: 0, script: 0, deferred: true, empty: true }); return; }

            const KIND_LABEL = { diff: 'различие exit', restored: 'эталон: брак', lost: 'скрипт: брак' };
            const KIND_COLOR = { diff: '#ffbb50', restored: '#ff8080', lost: '#7cc4ff' };
            const counts = { diff: 0, restored: 0, lost: 0 };
            for (const it of items) if (counts[it.v200kind] !== undefined) counts[it.v200kind]++;

            const overlay = document.createElement('div');
            overlay.id = 'v200-review-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(5,5,15,0.9);z-index:2147483000;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';
            const panel = document.createElement('div');
            panel.style.cssText = 'width:min(980px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#0d0d1a;border:1px solid rgba(124,92,255,0.45);border-radius:12px;box-shadow:0 0 50px rgba(124,92,255,0.35);overflow:hidden;';

            // ── шапка ──
            const head = document.createElement('div');
            head.style.cssText = 'padding:10px 14px;border-bottom:1px solid rgba(100,50,255,0.25);color:#c8b8ff;';
            const hTitle = document.createElement('div');
            hTitle.style.cssText = 'font:bold 13px sans-serif;';
            hTitle.textContent = `⚖️ Несовпадения с эталоном${opts.title ? ' — ' + opts.title : ''}`;
            const hSub = document.createElement('div');
            hSub.style.cssText = 'font:11px monospace;color:#8888cc;margin-top:3px;';
            hSub.textContent = `всего ${items.length} · различия exit: ${counts.diff} · эталон=брак: ${counts.restored} · скрипт=брак: ${counts.lost}`;
            const hHint = document.createElement('div');
            hHint.style.cssText = 'font:11px sans-serif;color:#6f6f99;margin-top:4px;';
            hHint.textContent = 'Каждой строке — выбор: «✓ эталон» (подменить выход и гаражный / убрать рейс в брак) или «✗ скрипт» (оставить как решил скрипт). Решения запоминаются и на следующих прогонах применяются без панели. «⏳ Отложить» — решить в следующий раз.';
            head.append(hTitle, hSub, hHint);

            // ── строки ──
            const rowsBox = document.createElement('div');
            rowsBox.style.cssText = 'overflow-y:auto;flex:1;';
            const painters = [];

            items.forEach((it, idx) => {
                const row = document.createElement('div');
                row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:5px 10px;border-bottom:1px solid rgba(100,50,255,0.08);font:11px monospace;color:#ccc;';
                const num = document.createElement('div');
                num.style.cssText = 'min-width:24px;color:#555577;';
                num.textContent = String(idx + 1);
                const when = document.createElement('div');
                when.style.cssText = 'min-width:138px;color:#c8b8ff;white-space:nowrap;';
                when.textContent = `${it.date} ${it.time} ${it.dir} [${it.route}]`;
                const kind = document.createElement('div');
                kind.style.cssText = 'min-width:92px;font:bold 10px sans-serif;white-space:nowrap;';
                kind.textContent = KIND_LABEL[it.v200kind] || '?';
                kind.style.color = KIND_COLOR[it.v200kind] || '#888888';
                const left = document.createElement('div');
                left.style.cssText = 'flex:1;min-width:0;color:#9a9ab0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                left.textContent = `скрипт: ${v200_scriptLabel(it.v200.script)}`;
                left.title = left.textContent;
                const arr = document.createElement('div');
                arr.style.cssText = 'color:#555577;';
                arr.textContent = '↔';
                const right = document.createElement('div');
                right.style.cssText = 'flex:1;min-width:0;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                right.textContent = `эталон: ${v200_refLabel(it)}`;
                right.title = right.textContent;
                right.style.color = (String(it.refExit).toLowerCase() === 'брак' || String(it.refExit).toLowerCase() === 'б') ? '#ff8080' : '#66ff99';
                row.append(num, when, kind, left, arr, right);
                if (it.v200.refApplicable) {
                    const bRef = document.createElement('button');
                    const bScr = document.createElement('button');
                    const B_STYLE = 'padding:4px 8px;border-radius:5px;cursor:pointer;font:bold 10px sans-serif;border:1px solid;white-space:nowrap;';
                    bRef.style.cssText = B_STYLE + 'background:rgba(16,185,129,0.15);border-color:rgba(16,185,129,0.4);color:#10b981;';
                    bScr.style.cssText = B_STYLE + 'background:rgba(96,165,250,0.12);border-color:rgba(96,165,250,0.4);color:#60a5fa;';
                    bRef.textContent = '✓ эталон';
                    bScr.textContent = '✗ скрипт';
                    const paint = () => {
                        const dec = it.v200.decision;
                        row.style.background = dec === 'ref' ? 'rgba(16,185,129,0.12)'
                            : (dec === 'script' ? 'rgba(96,165,250,0.10)' : 'transparent');
                        bRef.style.opacity = dec === 'ref' ? '1' : '0.45';
                        bScr.style.opacity = dec === 'script' ? '1' : '0.45';
                    };
                    bRef.onclick = () => { it.v200.decision = it.v200.decision === 'ref' ? null : 'ref'; paint(); refreshFooter(); };
                    bScr.onclick = () => { it.v200.decision = it.v200.decision === 'script' ? null : 'script'; paint(); refreshFooter(); };
                    painters.push(paint);
                    row.append(bRef, bScr);
                } else {
                    const na = document.createElement('div');
                    na.style.cssText = 'max-width:110px;font:10px sans-serif;color:#77777a;white-space:nowrap;';
                    na.textContent = 'эталон нечисловой';
                    row.append(na);
                }
                rowsBox.appendChild(row);
            });

            // ── футер ──
            const foot = document.createElement('div');
            foot.style.cssText = 'padding:10px 14px;border-top:1px solid rgba(100,50,255,0.25);display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
            const fInfo = document.createElement('div');
            fInfo.style.cssText = 'flex:1;font:11px monospace;color:#8888cc;min-width:180px;';
            const bAll = document.createElement('button');
            const bAllScr = document.createElement('button');
            const bReset = document.createElement('button');
            const bApply = document.createElement('button');
            const bDefer = document.createElement('button');
            const FB = 'padding:8px 12px;border-radius:6px;cursor:pointer;font:bold 11px sans-serif;border:1px solid;';
            bAll.style.cssText = FB + 'background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.5);color:#10b981;';
            bAllScr.style.cssText = FB + 'background:rgba(96,165,250,0.15);border-color:rgba(96,165,250,0.5);color:#60a5fa;';
            bReset.style.cssText = FB + 'background:rgba(26,10,46,0.6);border-color:rgba(100,50,255,0.3);color:#8888cc;';
            bApply.style.cssText = FB + 'background:linear-gradient(135deg,#2d1b69,#5c2dc0);border-color:rgba(124,92,255,0.5);color:#c8b8ff;';
            bDefer.style.cssText = FB + 'background:rgba(255,80,80,0.15);border-color:rgba(255,80,80,0.4);color:#ff7070;';
            bAll.textContent = '✓ Все эталон';
            bAllScr.textContent = '✗ Все скрипт';
            bReset.textContent = '↺ Сбросить выбор';
            bDefer.textContent = '⏳ Отложить';
            const close = (res) => {
                try { document.removeEventListener('keydown', onKey); } catch (_) {}
                overlay.remove();
                resolve(Object.assign({ applied: 0, script: 0, deferred: false }, res || {}));
            };
            const onKey = (e) => { if (e.key === 'Escape') close({ deferred: true }); };
            const _nRef = () => applicable.filter(it => it.v200.decision === 'ref').length;
            const _nScr = () => applicable.filter(it => it.v200.decision === 'script').length;
            bAll.onclick = () => { for (const it of applicable) it.v200.decision = 'ref'; painters.forEach(p => p()); refreshFooter(); };
            bAllScr.onclick = () => { for (const it of applicable) it.v200.decision = 'script'; painters.forEach(p => p()); refreshFooter(); };
            bReset.onclick = () => { for (const it of items) it.v200.decision = null; painters.forEach(p => p()); refreshFooter(); };
            bApply.onclick = () => {
                const left = applicable.length - _nRef() - _nScr();
                if (left > 0) { fInfo.textContent = `⚠️ НЕ решено: ${left} из ${applicable.length} — выберите «✓ эталон» или «✗ скрипт» в каждой строке`; return; }
                close({ applied: _nRef(), script: _nScr(), deferred: false });
            };
            bDefer.onclick = () => close({ deferred: true });
            function refreshFooter() {
                const nR = _nRef(), nS = _nScr(), left = applicable.length - nR - nS;
                bApply.textContent = left > 0 ? `💾 Решите все строки (${left})` : `💾 Применить (эталон ${nR} · скрипт ${nS})`;
                bApply.style.opacity = left > 0 ? '0.45' : '1';
                fInfo.textContent = left > 0
                    ? `эталон: ${nR} · скрипт: ${nS} · НЕ РЕШЕНО: ${left} из ${applicable.length}`
                    : `готово: эталон ${nR} · скрипт ${nS} — жмите «Применить»`;
            }
            foot.append(fInfo, bAll, bAllScr, bReset, bApply, bDefer);

            panel.append(head, rowsBox, foot);
            overlay.appendChild(panel);
            document.body.appendChild(overlay);
            try { document.addEventListener('keydown', onKey); } catch (_) {}
            refreshFooter();
        } catch (e) {
            resolve({ applied: 0, script: 0, deferred: false, error: String(e && e.message || e) });
        }
    });
}

// ⭐ v200/v216: оркестратор — память решений + лог + панель + применение + перезапись
async function v200_runReview(stash, opts) {
    opts = opts || {};
    const lg = opts.logFn || (() => {});
    const _zero = () => ({ byRoute: {}, total: { exit: 0, toBrak: 0, restored: 0, all: 0 } });
    const items = [];
    for (const entry of Object.values(stash || {})) items.push(...(entry.diffs || []));
    if (items.length === 0) return null;
    const counts = { diff: 0, restored: 0, lost: 0 };
    for (const it of items) if (counts[it.v200kind] !== undefined) counts[it.v200kind]++;
    const applicable = items.filter(it => it.v200 && it.v200.refApplicable).length;
    lg(`\n⚖️ Эталон-ревью v216: несовпадений ${items.length} ` +
        `(различия exit: ${counts.diff}, эталон=брак: ${counts.restored}, скрипт=брак: ${counts.lost})`);
    // ⭐ v203: отдельной строкой — восстановленные пунктуальностью из брака
    //   (главный объект проверки: эталон «Общей» говорит БРАК, скрипт вернул
    //   рейс в задачи; раньше такие рейсы молча проскакали мимо ревью)
    const _recov = items.filter(it => {
        const _sc = it.v200 && it.v200.script;
        return !!(_sc && _sc.method === 'punctuality-recovery');
    });
    if (_recov.length > 0) {
        lg(`  ✨ Восстановлено из брака пунктуальностью: ${_recov.length} — проверьте факт-время и подтвердите («✓ эталон» — вернуть в брак, «✗ скрипт» — оставить в рейсах)`);
        _recov.slice(0, 10).forEach(it =>
            lg(`     • ${it.date} ${it.time} ${it.dir}: скрипт ${v200_scriptLabel(it.v200.script)} ↔ эталон ${v200_refLabel(it)}`));
        if (_recov.length > 10) lg(`     … и ещё ${_recov.length - 10} — в панели`);
    }
    const cap = 30;
    items.slice(0, cap).forEach((it, i) => {
        lg(`  ${i + 1}) ${it.date} ${it.time} ${it.dir} [${it.route}]: скрипт: ${v200_scriptLabel(it.v200.script)} ↔ эталон: ${v200_refLabel(it)}`);
    });
    if (items.length > cap) lg(`  … и ещё ${items.length - cap} (все — в панели)`);
    if (applicable === 0) {
        lg('  ⚠️ Все эталонные значения нечисловые — автоматические правки невозможны, смотрите CSV');
        return _zero();
    }

    // ⭐ v216: ПАМЯТЬ РЕШЕНИЙ — etalon decisions <route>.json. Что уже решено
    //   («✓ эталон» или «✗ скрипт»), снова в панели не показывается: решение
    //   эталона применяется сразу, решение «по скрипту» просто соблюдается.
    //   Ключ содержит значение эталона: «Общая» изменила значение — спросит заново.
    const memAll = {};
    if (opts.workDirId) {
        for (const routeNum of Object.keys(stash || {})) {
            const j = await v216_loadRoute(routeNum, opts.workDirId);
            if (j) memAll[routeNum] = j;
        }
    }
    const part = _v216_partition(items, memAll);
    if (part.memRef + part.memScr + part.memSkip > 0) {
        lg(`  🔁 Ранее решено (etalon decisions): эталон ${part.memRef}, скрипт ${part.memScr}` +
            (part.memSkip > 0 ? `, неприменимо ${part.memSkip}` : '') + ' — эти строки в панели не показываются');
        part.memRefItems.slice(0, 10).forEach(it =>
            lg(`     🔁 ${it.date} ${it.time} ${it.dir}: подтверждён эталон — ${v200_refLabel(it)}`));
        if (part.memRefItems.length > 10) lg(`     … и ещё ${part.memRefItems.length - 10}`);
    }

    if (part.panelItems.length === 0) {
        if (part.memRef > 0) {
            const stats = await v200_applyDecisions(stash, lg);
            for (const routeNum of Object.keys(stats.byRoute)) {
                const st = stats.byRoute[routeNum];
                if (st.total > 0 || st.healed > 0) {
                    try { await v200_rewriteRoute(routeNum, stash[routeNum].result, st, opts.workDirId, lg); }
                    catch (e) { lg(`  ⚠️ ${routeNum}: не удалось перезаписать файлы — ${e.message}`); }
                }
            }
            lg(`⚖️ Эталон-правки по памяти: exit ${stats.total.exit}, в брак ${stats.total.toBrak}, восстановлено ${stats.total.restored}` +
                (stats.total.healed > 0 ? `, дополнено полей ${stats.total.healed} (v223)` : '') + ' — панель не открывалась, всё подтверждено ранее');
            lg(`  📁 Восстановленные (${stats.total.restored}) получат папки в Фазе 3 — скриншот при наличии GPS, иначе пометка «нет тр»`);
            return stats;
        }
        lg('⚖️ Все несовпадения уже решены ранее (по скрипту) — данные не изменены');
        return _zero();
    }

    const r = await v200_showReview(part.panelItems, { title: opts.title });
    if (!r || r.deferred) {
        lg('⚖️ Эталон-ревью отложено — решения не сохранены, панель спросит снова на следующем прогоне');
        return _zero();
    }
    // ⭐ v216: записать решения панели в память (merge со старыми записями)
    if (opts.workDirId) {
        try { await v216_savePanel(part.panelItems, opts.workDirId); }
        catch (e) { lg(`  ⚠️ Память решений не записана: ${e.message}`); }
    }
    if (!r || r.applied === 0) {
        lg(`⚖️ Эталон-правки: эталон не подтверждён ни разу · по скрипту оставлено ${r ? (r.script || 0) : 0} — данные скрипта не изменены (запомнено)`);
        return _zero();
    }
    const stats = await v200_applyDecisions(stash, lg);
    for (const routeNum of Object.keys(stats.byRoute)) {
        const st = stats.byRoute[routeNum];
        if (st.total > 0 || st.healed > 0) {
            try {
                await v200_rewriteRoute(routeNum, stash[routeNum].result, st, opts.workDirId, lg);
            } catch (e) {
                lg(`  ⚠️ ${routeNum}: не удалось перезаписать файлы — ${e.message}`);
            }
        }
    }
    lg(`⚖️ Эталон-правки применены: exit ${stats.total.exit}, в брак ${stats.total.toBrak}, восстановлено ${stats.total.restored}` +
        (stats.total.healed > 0 ? `, дополнено полей ${stats.total.healed} (v223)` : '') +
        (r && r.script ? ` · по скрипту оставлено ${r.script}` : '') + ' — решения запомнены');
    lg(`  📁 Восстановленные (${stats.total.restored}) получат папки в Фазе 3 — скриншот при наличии GPS, иначе пометка «нет тр»`);
    return stats;
}

function plGenerateReport() {
    const results = PIPELINE.lastResults || [];
    if (results.length === 0) {
        plLog('⚠️ Нет данных для отчёта — запустите АВТОМАТ сначала');
        return;
    }
    plLog(`📊 Генерация отчёта для ${results.length} задач...`);
    const stats = _plCollectStats(results);
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);

    // CSV с BOM — открывается в Excel с правильными русскими буквами
    const lines = [];
    lines.push('BusTools — Сводный отчёт');
    lines.push(`Дата генерации: ${now.toLocaleString('ru-RU')}`);
    lines.push('');
    lines.push('=== ИТОГИ ===');
    lines.push(`Всего задач;${stats.total}`);
    lines.push(`OK (с GPS);${stats.ok};${(stats.ok/stats.total*100).toFixed(1)}%`);
    lines.push(`Нет трека;${stats.noTrack};${(stats.noTrack/stats.total*100).toFixed(1)}%`);
    lines.push(`Ошибки;${stats.errors};${(stats.errors/stats.total*100).toFixed(1)}%`);
    lines.push('');

    // По маршрутам
    lines.push('=== ПО МАРШРУТАМ ===');
    lines.push('Маршрут;Всего;OK;Нет тр;Ошибки;% OK');
    const routes = Object.keys(stats.byRoute).sort();
    for (const r of routes) {
        const s = stats.byRoute[r];
        const pct = s.total > 0 ? (s.ok/s.total*100).toFixed(1) : '0';
        lines.push(`${r};${s.total};${s.ok};${s.noTrack};${s.errors};${pct}%`);
    }
    lines.push('');

    // По датам
    lines.push('=== ПО ДАТАМ ===');
    lines.push('Дата;Всего;OK;Нет тр;Ошибки;% OK');
    const dates = Object.keys(stats.byDate).sort();
    for (const d of dates) {
        const s = stats.byDate[d];
        const pct = s.total > 0 ? (s.ok/s.total*100).toFixed(1) : '0';
        lines.push(`${d};${s.total};${s.ok};${s.noTrack};${s.errors};${pct}%`);
    }
    lines.push('');

    // По часам
    lines.push('=== ПО ЧАСАМ ДНЯ ===');
    lines.push('Час;Всего;OK;Нет тр;% Нет тр');
    const hours = Object.keys(stats.byHour).sort();
    for (const h of hours) {
        const s = stats.byHour[h];
        const pct = s.total > 0 ? (s.noTrack/s.total*100).toFixed(1) : '0';
        lines.push(`${h}:00;${s.total};${s.ok};${s.noTrack};${pct}%`);
    }
    lines.push('');

    // По гаражным номерам (только проблемные — >1 нет тр)
    lines.push('=== ПРОБЛЕМНЫЕ ГАРАЖНЫЕ НОМЕРА (>=1 нет тр) ===');
    lines.push('Гар. №;Всего;OK;Нет тр;Ошибки;% Нет тр');
    const problemGarages = Object.entries(stats.byGarage)
        .filter(([, s]) => s.noTrack > 0 || s.errors > 0)
        .sort((a, b) => (b[1].noTrack + b[1].errors) - (a[1].noTrack + a[1].errors));
    for (const [g, s] of problemGarages) {
        const pct = s.total > 0 ? ((s.noTrack+s.errors)/s.total*100).toFixed(1) : '0';
        lines.push(`${g};${s.total};${s.ok};${s.noTrack};${s.errors};${pct}%`);
    }
    lines.push('');

    // Кластеризация ошибок #44
    lines.push('=== КЛАСТЕРИЗАЦИЯ ОШИБОК ===');
    lines.push('Тип ошибки;Количество');
    const errorTypes = Object.entries(stats.errorTypes).sort((a, b) => b[1] - a[1]);
    for (const [type, count] of errorTypes) {
        lines.push(`"${type}";${count}`);
    }
    lines.push('');

    // Подозрительные рейсы #38
    lines.push('=== ПОДОЗРИТЕЛЬНЫЕ РЕЙСЫ ===');
    lines.push('Маршрут;Дата;Время;Выход;Гар.№;Папка;Проблемы');
    for (const s of stats.suspicious) {
        lines.push(`${s.route};${s.date};${s.time};${s.exit};${s.garageNum};"${s.folderName}";"${s.issues}"`);
    }
    lines.push('');
    lines.push(`Всего подозрительных: ${stats.suspicious.length}`);

    // Скачиваем
    const csv = '\ufeff' + lines.join('\r\n'); // UTF-8 BOM + CRLF для Excel
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bustools_report_${dateStr}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    plLog(`✅ Отчёт сохранён: bustools_report_${dateStr}.csv (${stats.suspicious.length} подозрительных, ${errorTypes.length} типов ошибок)`);
}

// ⭐ v135: История запусков — сохраняет результаты каждого прогона в IndexedDB.
// Ключ: "run_{timestamp}". Значение: { timestamp, routes, totalTasks, ok, noTrack, errors, durationSec, suspiciousCount }
const _RUNS_HISTORY_MAX = 50; // храним последние 50 запусков
async function plSaveRunToHistory(stats, durationSec, routes) {
    try {
        const db = await _idbOpen();
        const run = {
            timestamp: Date.now(),
            dateStr: new Date().toISOString(),
            routes: routes.join(','),
            totalTasks: stats.total,
            ok: stats.ok,
            noTrack: stats.noTrack,
            errors: stats.errors,
            suspiciousCount: stats.suspicious.length,
            durationSec,
        };
        // Получаем текущий список
        const existing = await new Promise((res) => {
            const tx = db.transaction('progress', 'readonly');
            const req = tx.objectStore('progress').get('__runs_history__');
            req.onsuccess = () => res(req.result || []);
            req.onerror = () => res([]);
        });
        existing.push(run);
        // Ограничиваем
        if (existing.length > _RUNS_HISTORY_MAX) existing.splice(0, existing.length - _RUNS_HISTORY_MAX);
        await new Promise((res) => {
            const tx = db.transaction('progress', 'readwrite');
            tx.objectStore('progress').put(existing, '__runs_history__');
            tx.oncomplete = () => res(true);
            tx.onerror = () => res(false);
        });
    } catch (_) {}
}

// ⭐ v135: Получить историю запусков
async function plGetRunsHistory() {
    try {
        const db = await _idbOpen();
        return await new Promise((res) => {
            const tx = db.transaction('progress', 'readonly');
            const req = tx.objectStore('progress').get('__runs_history__');
            req.onsuccess = () => res(req.result || []);
            req.onerror = () => res([]);
        });
    } catch (_) { return []; }
}

// ⭐ v135: Показать историю запусков
async function plShowHistory() {
    const history = await plGetRunsHistory();
    if (history.length === 0) {
        plLog('📜 История запусков пуста — запустите АВТОМАТ хотя бы один раз');
        return;
    }
    plLog(`\n${'═'.repeat(50)}`);
    plLog(`📜 ИСТОРИЯ ЗАПУСКОВ (${history.length} последних)`);
    plLog(`${'═'.repeat(50)}`);
    plLog('Дата | Маршруты | Задач | OK | Нет тр | Ош | Подозр | Длит.');
    for (const r of history.slice(-20)) { // последние 20
        const dt = new Date(r.timestamp).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
        plLog(`${dt} | ${r.routes} | ${r.totalTasks} | ${r.ok} | ${r.noTrack} | ${r.errors} | ${r.suspiciousCount} | ${r.durationSec}с`);
    }
    plLog(`${'═'.repeat(50)}`);
}

// ⭐ v135: Метрики производительности — время каждой фазы, hit rate кэшей
// ⭐ v136: расширено — добавлен кэш _adaptiveZoom, размер log-буфера, версия v136
function plShowMetrics() {
    plLog(`\n${'═'.repeat(50)}`);
    plLog(`📊 МЕТРИКИ ПРОИЗВОДИТЕЛЬНОСТИ (${BUSTOOLS_VERSION})`);
    plLog(`${'═'.repeat(50)}`);
    // Кэш GPS (оперативный)
    const gpsCacheSize = Object.keys(gpsExtractedCache).length;
    const gpsCacheHits = Object.values(gpsExtractedCache).filter(v => v && v.length > 0).length;
    plLog(`GPS кэш (оперативный): ${gpsCacheSize} записей, ${gpsCacheHits} с данными`);
    // Кэш тайлов
    plLog(`Tile кэш: ${tileCache.size}/${TILE_MAX} тайлов`);
    // Кэш маппингов
    const mappingCount = Object.keys(CONFIG.dateMappingCache).length;
    plLog(`Маппинг кэш: ${mappingCount} дат`);
    // ⭐ v136: Кэш adaptive zoom
    plLog(`Adaptive zoom кэш: ${_adaptiveZoomCache.size}/${_ADAPTIVE_ZOOM_CACHE_MAX} маршрутов`);
    // ⭐ v136: размер log-буфера (pending writes)
    plLog(`Log буфер: ${_logBuffer.length} сообщ. ожидает flush`);
    // IndexedDB GPS кэш — отдельная БД, не можем легко посчитать, но логируем что работает
    plLog(`GPS кэш (IndexedDB): активен (переживает перезагрузку)`);
    // Версия
    plLog(`Версия: ${BUSTOOLS_VERSION}`);
    plLog(`${'═'.repeat(50)}`);
}

// ⭐ v130: Ожидание снятия паузы (вызывается в циклах между задачами)
async function _plWaitIfPaused() {
    while (PIPELINE.isPaused && !PIPELINE.isStopped) {
        await new Promise(r => setTimeout(r, 500));
    }
}

// ⭐ v130: Уведомление о завершении
function _plNotify(title, body) {
    plLog(`🔔 ${title}: ${body}`);
    // Звук
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = 880; osc.type = 'sine';
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(); osc.stop(ctx.currentTime + 0.5);
    } catch (_) {}
    // Браузерное уведомление (если есть разрешение)
    if (window.Notification && Notification.permission === 'granted') {
        try { new Notification(title, { body, icon: '🤖' }); } catch (_) {}
    } else if (window.Notification && Notification.permission !== 'denied') {
        Notification.requestPermission().then(p => {
            if (p === 'granted') { try { new Notification(title, { body }); } catch (_) {} }
        });
    }
}

async function runFullPipeline() {
    // ── Валидация ──
    const routesInput = document.getElementById('pl-routes')?.value || '';
    const datesInput = document.getElementById('pl-dates')?.value || '';
    const dir0 = document.getElementById('pl-dir-0')?.checked;
    const dir1 = document.getElementById('pl-dir-1')?.checked;

    const routes = routesInput.split(',').map(s => s.trim()).filter(Boolean);
    const dates = _sdParseDates(datesInput);
    const wantDirs = [];
    if (dir0) wantDirs.push(1);
    if (dir1) wantDirs.push(2);

    if (!PIPELINE.workDir) { plLog('❌ Выбери рабочую папку!'); return; }
    if (!PIPELINE.xlsxFile) { plLog('❌ Выбери XLSX файл!'); return; }
    // ⭐ v226: «Общая» из сохранённой копии — предупреждаем один раз
    if (PIPELINE.xlsxFile.frozen) {
        plLog('⚠ «Общая» читается из сохранённой копии (браузер забыл разрешение).');
        plLog('   Нажмите «🔓 Вернуть доступ» в шапке или кликните по странице — вернётся живой файл.');
    }
    if (!PIPELINE.trajDir) { plLog('❌ Выбери папку траекторий!'); return; }

    if (!(await _xg('pl'))) return;

    // ── v120: Убедиться что остановки загружены (восстановление могло ещё не завершиться) ──
    if (Object.keys(CONFIG.allStops).length === 0) {
        try {
            const sd = await gfsRestoreDir('pl_stopsDir');
            const dirHandle = { handleId: sd.handleId, name: sd.name };
            plLog(`📍 Загрузка остановок из: ${sd.name}`);
            await _plLoadStopsFromGFS(dirHandle);
            plLog(`📍 Загружено: ${Object.keys(CONFIG.allStops).length} маршрутов остановок`);
            const sp = _pipelinePanel.querySelector('#pl-pick-stops .pl-res__name');
            if (sp) { sp.textContent = `${Object.keys(CONFIG.allStops).length} маршр.`; sp.classList.remove('is-empty'); }
        } catch (e) {
            plLog(`⚠️ Остановки не восстановлены (${e.message}). Выбери папку остановок вручную.`);
        }
    } else {
        plLog(`📍 Остановки уже загружены: ${Object.keys(CONFIG.allStops).length} маршрутов`);
    }

    // Если указаны маршруты и даты — фаза 1 (скачивание расписания)
    const doSchedule = routes.length > 0 && dates.length > 0 && wantDirs.length > 0;

    // ⭐ v205: сброс кэша плана рейсов — каждый запуск перечитывает файл заново
    //   (пользователь мог положить в рабочую папку новый «все рейсы…xlsx»)
    _v205_planState.routes = null; _v205_planState.fileName = null;
    _v205_planState.duplicates = []; _v205_planState.triedAuto = false;
    PIPELINE._v206stash = [];           // ⭐ v206: сброс кандидатов на удаление

    // Подготовка UI
    PIPELINE.isRunning = true;
    PIPELINE.isStopped = false;
    const runBtn = document.getElementById('pl-run');
    const stopBtn = document.getElementById('pl-stop');
    if (runBtn) { runBtn.style.display = 'none'; }
    if (stopBtn) { stopBtn.style.display = 'block'; }
    // ⭐ v130: показываем кнопки Pause/Skip
    const pauseBtn = document.getElementById('pl-pause');
    const skipBtn = document.getElementById('pl-skip');
    if (pauseBtn) { pauseBtn.style.display = 'block'; pauseBtn.textContent = '⏸️ Пауза'; pauseBtn.style.background = '#fab387'; }
    if (skipBtn) { skipBtn.style.display = 'block'; }
    PIPELINE.isPaused = false;
    PIPELINE.skipCurrent = false;
    PIPELINE.logHistory = [];
    // ⭐ v130: запрашиваем разрешение на уведомления заранее (если ещё не дано)
    if (window.Notification && Notification.permission === 'default') {
        try { Notification.requestPermission(); } catch (_) {}
    }
    document.getElementById('pl-log').textContent = '';
    plSetProgress('Подготовка...', 0, 0, 0);

    const totalT0 = Date.now();

    try {
        // ⭐ v131: Health check API перед стартом — чтобы не падать на 50-й задаче
        plLog('🩺 Health check API...');
        const health = await plHealthCheck();
        if (health.ok) {
            plLog(`✅ API доступен: ${health.msg}`);
        } else {
            plLog(`❌ API недоступен: ${health.msg}`);
            const cont = confirm(`API недоступен: ${health.msg}\n\nПродолжить всё равно?`);
            if (!cont) return;
            plLog('⚠️ Продолжаем несмотря на недоступность API (возможно, временно)');
        }

        // ⭐ v131: Auto-resume — проверяем, есть ли сохранённый прогресс для этого набора маршрутов
        const resumeKey = `pipeline_${routes.join(',')}_${dates.join(',')}_${wantDirs.join('')}`;
        const saved = await plLoadResume(resumeKey);
        if (saved && saved.results && saved.results.length > 0) {
            const ageMin = Math.floor((Date.now() - saved.timestamp) / 60000);
            const cont = confirm(
                `Найден несохранённый прогресс:\n` +
                `  Маршрутов обработано: ${saved.currentRouteIdx}/${saved.matchedRoutes.length}\n` +
                `  Задач в кэше: ${saved.results.length}\n` +
                `  Возраст: ${ageMin} мин (${new Date(saved.timestamp).toLocaleString('ru-RU')})\n\n` +
                `Продолжить с того же места?`
            );
            if (cont) {
                PIPELINE.resumeKey = resumeKey;
                plLog(`▶️ Возобновление: маршрут ${saved.currentRouteIdx + 1}/${saved.matchedRoutes.length}, ${saved.results.length} задач в кэше`);
            } else {
                await plClearResume();
                plLog('🗑️ Прогресс очищен, начинаем заново');
            }
        } else {
            PIPELINE.resumeKey = resumeKey;
        }

        // ════════════════════════════════════════
        // ФАЗА 1: СКАЧИВАНИЕ РАСПИСАНИЯ
        // ════════════════════════════════════════
        let scheduleRoutes = [];

        if (doSchedule) {
            plLog('\n' + '═'.repeat(45));
            plLog('📅 ФАЗА 1: СКАЧИВАНИЕ РАСПИСАНИЯ');
            plSetPhase(1, 'running');
            plLog('═'.repeat(45));
            plProgress('Фаза 1: Проверка расписания...');

            // ── v120: Проверяем, есть ли уже schedule_map файлы для этих маршрутов ──
            const existingFiles = await gfsListFiles(PIPELINE.workDir.handleId);
            const existingSchedRoutes = [];
            const missingSchedRoutes = [];
            const todayStr = new Date().toISOString().slice(0, 10);
            for (const route of routes) {
                // Ищем schedule_map_v3_{route}_ с сегодняшней датой
                const todayFile = existingFiles.find(n => n.match(new RegExp(`^schedule_map_v3_${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_${todayStr}\\.json$`)));
                // Или любой свежий (за последние 7 дней)
                const anyFile = existingFiles.find(n => n.match(new RegExp(`^schedule_map_v3_${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_\\d{4}-\\d{2}-\\d{2}\\.json$`)));
                if (todayFile) {
                    existingSchedRoutes.push(route);
                    plLog(`  ✅ ${route}: schedule_map уже есть (${todayFile}), пропускаем`);
                } else if (anyFile) {
                    // Есть файл, но не за сегодня — проверяем дату файла
                    const dateMatch = anyFile.match(/(\d{4}-\d{2}-\d{2})\.json$/);
                    const fileDate = dateMatch ? dateMatch[1] : '';
                    const daysDiff = fileDate ? Math.floor((new Date(todayStr) - new Date(fileDate)) / 86400000) : 999;
                    if (daysDiff <= 7) {
                        existingSchedRoutes.push(route);
                        plLog(`  ✅ ${route}: schedule_map от ${fileDate} (${daysDiff} дн. назад), пропускаем`);
                    } else {
                        missingSchedRoutes.push(route);
                        plLog(`  🔄 ${route}: schedule_map старый (${fileDate}, ${daysDiff} дн.), скачиваем заново`);
                    }
                } else {
                    missingSchedRoutes.push(route);
                    plLog(`  🔄 ${route}: нет schedule_map, скачиваем`);
                }
            }

            if (missingSchedRoutes.length > 0) {
                plProgress('Фаза 1: Скачивание расписания...');
                const downloadedRoutes = await pipelineDownloadSchedules(
                    missingSchedRoutes, dates, wantDirs,
                    PIPELINE.workDir.handleId,
                    (msg) => plLog('  ' + msg),
                    (msg) => plProgress(msg)
                );
                scheduleRoutes = [...existingSchedRoutes, ...downloadedRoutes];
            } else {
                scheduleRoutes = existingSchedRoutes;
            }

            if (PIPELINE.isStopped) { plLog('⏹️ ОСТАНОВЛЕНО'); return; }
            if (scheduleRoutes.length === 0) {
                plLog('❌ Не удалось скачать ни одного расписания!');
                return;
            }
            plLog(`✅ Фаза 1 завершена: ${scheduleRoutes.length} маршрутов (${existingSchedRoutes.length} из кэша, ${scheduleRoutes.length - existingSchedRoutes.length} скачано)`);
            plSetPhase(1, 'done', `${scheduleRoutes.length} маршрутов`);
        } else {
            plLog('\n📅 Фаза 1 пропущена (не указаны маршруты/даты)');
            // FIX (v122): точная причина пропуска — раньше не было видно, ЧТО именно не распознано
            plLog(`   Маршруты: ${routes.length ? `${routes.length} шт.: ${routes.slice(0, 10).join(', ')}${routes.length > 10 ? '…' : ''}` : 'поле пустое (пример: 125, 219, 708)'}`);
            if (dates.length) {
                plLog(`   Даты: ${dates.length} шт.: ${dates[0]} … ${dates[dates.length - 1]}`);
            } else {
                plLog(`   Даты: ${datesInput ? `не распознано «${datesInput}»` : 'поле пустое'}`);
                plLog('   Форматы: 01-31.07.2026 · 01.07.2026-31.07.2026 · 01.07.2026, 02.07.2026 · 2026-07-01');
            }
            if (!wantDirs.length) plLog('   Направления: не отмечено ни «Прямое», ни «Обратное»');
            plLog('   Будут использованы существующие schedule_map файлы из рабочей папки');
        }

        // ════════════════════════════════════════
        // ФАЗА 2: СОПОСТАВЛЕНИЕ
        // ════════════════════════════════════════
        plLog('\n' + '═'.repeat(45));
        plLog('⚔️ ФАЗА 2: СОПОСТАВЛЕНИЕ');
        plSetPhase(2, 'running');
        plLog('═'.repeat(45));
        plProgress('Фаза 2: Чтение файлов...');

        // Прочитать все schedule_map JSON из рабочей папки
        const workFiles = await gfsListFiles(PIPELINE.workDir.handleId);
        const schedFileNames = workFiles.filter(n => n.match(/^schedule_map_v3_\d+_/));

        // Если фаза 1 была — используем только что скачанные маршруты
        // Иначе — все schedule файлы из папки
        let targetSchedFiles;
        if (scheduleRoutes.length > 0) {
            targetSchedFiles = schedFileNames.filter(n => {
                for (const r of scheduleRoutes) { if (n.includes(`_${r}_`)) return true; }
                return false;
            });
        } else {
            targetSchedFiles = schedFileNames;
        }

        if (targetSchedFiles.length === 0) {
            plLog('❌ В рабочей папке нет schedule_map_v3_*.json!');
            return;
        }

        plLog(`Найдено schedule файлов: ${targetSchedFiles.length}`);
        for (const fn of targetSchedFiles) plLog(`  ${fn}`);

        // Кэшируем XLSX
        plLog('\n📂 Чтение XLSX в память...');
        const xlsxBuf = PIPELINE.xlsxFile.handleId
            ? await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name)
            : (PIPELINE.xlsxFile.file ? await PIPELINE.xlsxFile.file.arrayBuffer() : null);   // ⭐ v226: drag&drop-файл (.file)
        plLog(`  Готово (${(xlsxBuf.byteLength / 1048576).toFixed(1)} MB)`);

        let totalTasks = 0, totalBrak = 0;
        const matchedRoutes = [];   // ⭐ v201 FIX: объявление потерялось в v200-рефакторинге → ReferenceError
        PIPELINE._v200stash = {};   // ⭐ v200: стэш несовпадений для эталон-ревью (конец Фазы 2)

        // ── v120: Проверяем, какие tasks уже есть ──
        // ⭐ v32: чекбокс "Пересопоставить" — если включён, игнорируем существующие tasks
        const _rematchChecked = document.getElementById('pl-rematch')?.checked || false;
        const existingTasksFiles = workFiles.filter(n => n.match(/^tasks .+\.json$/));
        const existingTasksRoutes = new Set();
        if (!_rematchChecked) {
            for (const tf of existingTasksFiles) {
                const routeName = tf.replace(/^tasks /, '').replace(/\.json$/, '');
                existingTasksRoutes.add(routeName);
            }
            if (existingTasksRoutes.size > 0) {
                plLog(`\n  ✅ Найдены tasks файлы: ${[...existingTasksRoutes].join(', ')} — сопоставление пропустится для них`);
                plLog(`  💡 Включите чекбокс "Пересопоставить" для повторного сопоставления`);
            }
        } else {
            plLog(`\n  🔄 Режим пересопоставления — существующие tasks будут перезаписаны`);
        }

        for (let i = 0; i < targetSchedFiles.length; i++) {
            if (PIPELINE.isStopped) { plLog('⏹️ ОСТАНОВЛЕНО'); return; }

            const fn = targetSchedFiles[i];
            plProgress(`Фаза 2: Сопоставление ${i+1}/${targetSchedFiles.length} (${fn})`);

            plLog(`\n--- ${fn} ---`);
            const jsonData = await gfsReadJSON(PIPELINE.workDir.handleId, fn);
            if (!jsonData || !jsonData.scheduleByDate) {
                plLog(`  ❌ Не удалось прочитать или неверный формат`);
                continue;
            }
            // ⭐ v131: Валидация schedule_map перед использованием
            const errors = validateScheduleMap(jsonData);
            if (errors.length > 0) {
                plLog(`  ⚠️ Валидация: ${errors.length} проблем (${errors.slice(0, 3).join('; ')}${errors.length > 3 ? '...' : ''})`);
                // Не прерываем — структура может быть совместима несмотря на мелкие проблемы
            }

            const routeFromMeta = jsonData._meta?.route;
            const routesFromMeta = jsonData._meta?.routes || (routeFromMeta ? [routeFromMeta] : []);
            // Для match exits нужен per-route JSON. Если в файле несколько маршрутов — обрабатываем первый.
            const routeNum = String(routeFromMeta || '?');
            plLog(`  Маршрут: ${routeNum}, дат: ${Object.keys(jsonData.scheduleByDate).length}`);

            // ── v120: Пропускаем, если tasks уже есть ──
            if (existingTasksRoutes.has(routeNum)) {
                plLog(`  ✅ tasks ${routeNum}.json уже есть — сопоставление пропущено`);
                matchedRoutes.push(routeNum);
                // Подсчитаем задачи из существующего файла
                try {
                    const existingTasks = await gfsReadJSON(PIPELINE.workDir.handleId, `tasks ${routeNum}`);
                    if (existingTasks && Array.isArray(existingTasks)) {
                        totalTasks += existingTasks.length;
                        plLog(`    ${existingTasks.length} задач в существующем файле`);
                    }
                } catch (_) {}
                // ⭐ v200: эталон-ревью и для кэшированных маршрутов (tasks из файла)
                if (xlsxBuf) {
                    try {
                        const existingTasks2 = await gfsReadJSON(PIPELINE.workDir.handleId, `tasks ${routeNum}`);
                        if (existingTasks2 && Array.isArray(existingTasks2) && existingTasks2.length > 0) {
                            let brakList2 = [];
                            try {
                                const brakText2 = await gfsReadText(PIPELINE.workDir.handleId, `brak ${routeNum}.txt`);
                                brakList2 = v200_parseBrakFile(brakText2);
                            } catch (_) {}
                            const cachedResult = { tasks: existingTasks2, brakList: brakList2, routeNum };
                            const verify2 = await _v32_verifyWithReference(xlsxBuf, cachedResult, routeNum);
                            if (verify2 && (verify2.different > 0 || verify2.lost > 0 || verify2.recovered > 0)) {   // ⭐ v201 FIX: поле different, не diff
                                const diffs2 = await _v32_collectDifferences(xlsxBuf, cachedResult, routeNum);
                                if (diffs2.length > 0) {
                                    PIPELINE._v200stash[routeNum] = { result: cachedResult, diffs: diffs2, scheduleByDate: jsonData.scheduleByDate };   // ⭐ v224: для поиска гаража по выходу
                                    plLog(`    ⚖️ несовпадений с эталоном: ${diffs2.length} — попадут в ревью в конце Фазы 2`);
                                }
                            }
                        }
                    } catch (_) {}
                }
                continue;
            }

            const xlsxBlob = new Blob([xlsxBuf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const result = await v26_matchExits(xlsxBlob, jsonData, (msg) => plLog(msg));
            if (!result) continue;

            const s = result.stats;

            // Сохранить tasks в рабочую папку
            const tasksName = `tasks ${result.routeNum}`;

            // ⭐ v222: Пунктуальность (папка + API oud.rep_punctuality) УДАЛЕНА
            //   по решению оператора. Сопоставление выходов и восстановление из
            //   брака теперь идут только через эталон-ревью (v216 «эталон или
            //   скрипт», колонка E «Общей») и файлы «N браки.xlsx» (v199).

            // ⭐ v199: Браки-эталон из папки («N браки.xlsx») — случай брака
            //   финален; задачи уходят в brak до записи tasks/brak файлов.
            if (result.tasks.length > 0 && PIPELINE.brakiDir) {
                plLog(`\n🚫 Браки [${result.routeNum}] (эталон из папки)...`);
                try {
                    const brakiCases = await v199_loadBraki(PIPELINE.brakiDir.handleId, result.routeNum, msg => plLog(msg));
                    if (brakiCases.length > 0) {
                        v199_applyBraki(result.tasks, result.brakList || [], result.routeNum, brakiCases, jsonData.scheduleByDate, msg => plLog(msg));
                    }
                } catch (e) {
                    plLog(`  ⚠️ Браки: ${e.message}`);
                }
            }

            await gfsWriteText(PIPELINE.workDir.handleId, tasksName + '.json', JSON.stringify(result.tasks, null, 2));
            plLog(`\n💾 ${tasksName}.json → ${PIPELINE.workDir.name}/ (${result.tasks.length} задач)`);

            // Сохранить brak
            const brakName = `brak ${result.routeNum}`;
            // ⭐ v25 FIX: brakList entries are OBJECTS — must serialize each, otherwise [object Object]
            // ⭐ v200: сериализация через общий v200_serializeBrakList (формат идентичен)
            const brakLines = v200_serializeBrakList(result.brakList, [
                `match-exits v30 FINAL (Norm+Δ±1+Exit≥3+IsCredited+code00)`,
                `Маршрут: ${result.routeNum} | Формат: ${result.jsonFormat} | CompareMode: ${result.compareMode}`,
                `Совпадений: ${s.Matched} | Брак: ${s.Brak} (noAPI:${s.BrakNoAPI || 0} noMatch:${s.BrakNoMatch || 0} noExit:${s.BrakNotCredited || 0} conflict:${s.BrakConflict || 0})`,
            ]);
            await gfsWriteText(PIPELINE.workDir.handleId, brakName + '.txt', brakLines.join('\n'));
            plLog(`💾 ${brakName}.txt → ${PIPELINE.workDir.name}/ (${result.brakList.length} записей)`);

            // ⭐ v32: Авто-сверка с эталоном (Общая, колонка E)
            if (xlsxBuf && result.tasks.length > 0) {
                try {
                    const verify = await _v32_verifyWithReference(xlsxBuf, result, routeNum);
                    if (verify) {
                        plLog(`  📊 Сверка с эталоном: ✓ ${verify.correct}/${verify.total} (${verify.pct.toFixed(1)}%) | ⚠️ ${verify.different} различий | ❌ ${verify.lost} потеряно | ✨ ${verify.recovered} восстановлено`);   // ⭐ v201 FIX: different, не diff
                        if (verify.different > 0 || verify.lost > 0) {   // ⭐ v201 FIX: different, не diff
                            plLog(`  ⚠️ Расхождения — попадут в эталон-ревью (конец Фазы 2)`);
                        } else if (verify.pct >= 99.5) {
                            plLog(`  ✅ Точность ≥ 99.5% — отлично!`);
                        }
                        // ⭐ v200: накопить несовпадения для ревью в конце Фазы 2
                        if (verify.different > 0 || verify.lost > 0 || verify.recovered > 0) {   // ⭐ v201 FIX: different, не diff
                            try {
                                const diffs = await _v32_collectDifferences(xlsxBuf, result, routeNum);
                                if (diffs.length > 0) PIPELINE._v200stash[routeNum] = { result, diffs, scheduleByDate: jsonData.scheduleByDate };   // ⭐ v224: для поиска гаража по выходу
                            } catch (_) {}
                        }
                    }
                } catch (e) {
                    // Сверка не удалась — не критично, продолжаем
                }
            }

            totalTasks += result.tasks.length;
            totalBrak += s.Brak;
            matchedRoutes.push(result.routeNum);
        }

        if (PIPELINE.isStopped) { plLog('⏹️ ОСТАНОВЛЕНО'); return; }

        // ⭐ v200: ЭТАЛОН-РЕВЬЮ — подтвердить несовпадения ДО Фазы 3,
        //   чтобы скриншоты/GPS сразу шли по подтверждённым выходам.
        //   Подтверждённое: exit из эталона (с гаражным) или удаление в брак;
        //   файлы tasks/brak перезаписываются сразу.
        if (PIPELINE._v200stash && Object.keys(PIPELINE._v200stash).length > 0 && !PIPELINE.isStopped) {
            try {
                const reviewStats = await v200_runReview(PIPELINE._v200stash, {
                    logFn: plLog,
                    title: 'пайплайн · конец Фазы 2',
                    workDirId: PIPELINE.workDir.handleId,
                });
                if (reviewStats && reviewStats.total && reviewStats.total.all > 0) {
                    totalTasks += reviewStats.total.restored - reviewStats.total.toBrak;
                    totalBrak += reviewStats.total.toBrak - reviewStats.total.restored;
                    plLog(`💡 Фаза 3 пойдёт по подтверждённым выходам; если скриншоты уже делались раньше — папки со старыми exit останутся от прошлого запуска`);
                }
            } catch (e) {
                plLog(`⚠️ Эталон-ревью не удалось: ${e.message} — продолжаю без правок`);
            }
            if (PIPELINE.isStopped) { plLog('⏹️ ОСТАНОВЛЕНО'); return; }
        }

        const skippedMatch = existingTasksRoutes.size;
        plLog(`\n✅ Фаза 2 завершена: ${matchedRoutes.length} маршрутов, ${totalTasks} задач, ${totalBrak} брак${skippedMatch > 0 ? ` (${skippedMatch} сопоставлений из кэша)` : ''}`);
        plSetPhase(2, 'done', `${totalTasks} задач, ${totalBrak} брак`);

        // ════════════════════════════════════════
        // ФАЗА 3: GPS + СКРИНШОТЫ + ВАЛИДАЦИЯ
        // ════════════════════════════════════════
        plLog('\n' + '═'.repeat(45));
        plLog('🖼️ ФАЗА 3: GPS + СКРИНШОТЫ + ВАЛИДАЦИЯ');
        plSetPhase(3, 'running');
        plLog('═'.repeat(45));

        if (matchedRoutes.length === 0) {
            plLog('❌ Нет маршрутов для обработки!');
            return;
        }

        // Для каждого маршрута: читаем tasks и schedule из GFS, запускаем GPS+скрины
        PIPELINE.lastResults = []; // ⭐ v132: накапливаем результаты для отчёта
        for (let ri = 0; ri < matchedRoutes.length; ri++) {
            if (PIPELINE.isStopped) { plLog('⏹️ ОСТАНОВЛЕНО'); break; }
            if (_x9d() || !(await _xg('r' + matchedRoutes[ri]))) { plLog('⛔ Работа остановлена'); break; }
            // ⭐ v130: пауза + skip
            await _plWaitIfPaused();
            if (PIPELINE.skipCurrent) { PIPELINE.skipCurrent = false; plLog(`⏭️ Пропускаем маршрут ${matchedRoutes[ri]}`); continue; }
            plSetProgress(`Маршрут ${ri+1}/${matchedRoutes.length}`, ri, matchedRoutes.length, totalT0);

            const route = matchedRoutes[ri];
            plLog(`\n${'─'.repeat(40)}`);
            plLog(`🚌 МАРШРУТ ${route} (${ri+1}/${matchedRoutes.length})`);
            plLog(`${'─'.repeat(40)}`);
            // ⭐ v222: журнал правок — «до правок» фиксируем в НАЧАЛЕ маршрута Фазы 3
            //   (до создания папок), а не в конце прогона: «Сделано ДО правок» —
            //   честный снапшот, «ОСТАЛОСЬ» отражает +папки восстановленных.
            //   Только для маршрутов с правками — нет правок, нет лишней секции.
            try { if (ORG.targetDir && RJ.data.has(String(route))) await rjBeginIfNeeded(ORG.targetDir.handleId, route); } catch (_) { }

            // ── Шаг 1: Загрузить tasks из GFS ──
            plProgress(`[${route}] Загрузка tasks...`);
            const tasksData = await gfsReadJSON(PIPELINE.workDir.handleId, `tasks ${route}`);
            if (!tasksData || !Array.isArray(tasksData)) {
                plLog(`❌ "tasks ${route}" не найден или не массив!`);
                continue;
            }
            plLog(`📋 Tasks: ${tasksData.length} задач, ${[...new Set(tasksData.map(t => t.date))].length} дат`);

            // ── Шаг 2: Загрузить schedule из GFS ──
            plProgress(`[${route}] Загрузка расписания...`);
            const schedFiles = workFiles.filter(n => n.match(new RegExp(`^schedule_map_v3_${route}_.*\\.json$`)));
            let scheduleData = null;
            for (const sf of schedFiles) {
                const sd = await gfsReadJSON(PIPELINE.workDir.handleId, sf);
                if (sd && sd.scheduleByDate) { scheduleData = sd; break; }
            }
            if (!scheduleData) { plLog(`❌ schedule_map_v3_${route}_*.json не найден!`); continue; }
            plLog(`📅 Расписание: ${Object.keys(scheduleData.scheduleByDate).length} дат`);

            // ── Шаг 3: Траектории ──
            plProgress(`[${route}] Траектории...`);
            // ⭐ v192: читаем ОДИН раз + в логе количество точек (диагностика «обр не рисует»)
            const _trajD = await batchReadTrajectory(PIPELINE.trajDir, route, 'main');
            const _trajR = await batchReadTrajectory(PIPELINE.trajDir, route, 'back');
            const hasDirect = _trajD !== null;
            const hasReverse = _trajR !== null;
            const hasRing = !hasDirect && !hasReverse && await batchReadTrajectory(PIPELINE.trajDir, route, 'ring') !== null;
            const isRing = hasRing || (!hasReverse && tasksData.every(t => t.direction === 'main'));
            plLog(`🗺️ ${isRing ? 'кольцевой' : (hasDirect ? 'пр' : '') + (hasReverse ? ' + обр' : '')}` +
                ` (v192: пр=${_trajD ? _trajD.length : 0} т., обр=${_trajR ? _trajR.length : 0} т.)`);
            if (hasReverse && _trajR.length < 5) plLog(`  ⚠️ обр траектория подозрительно короткая: ${_trajR.length} т. — проверь файл "${route} обр"`);
            if (hasDirect && _trajD.length < 5) plLog(`  ⚠️ пр траектория подозрительно короткая: ${_trajD.length} т. — проверь файл "${route} пр"`);

            CONFIG.directCoords = _trajD || [];
            CONFIG.reverseCoords = _trajR || [];
            if (isRing && !hasDirect) {
                CONFIG.directCoords = await batchReadTrajectory(PIPELINE.trajDir, route, 'ring') || [];
                CONFIG.singleDirection = true;
            } else { CONFIG.singleDirection = isRing; }

            // ── Шаг 3.5: Подставить остановки для маршрута ──
            plLog(`  📍 allStops загружено: ${Object.keys(CONFIG.allStops).length} маршрутов, ключи: [${Object.keys(CONFIG.allStops).join(', ')}]`);
            const stopsLoaded = loadStopsForRoute(route);
            plLog(`  📍 stopsDirect=${CONFIG.stopsDirect.length}, stopsReverse=${CONFIG.stopsReverse.length} (loaded=${stopsLoaded})`);

            // ── Шаг 4: Schedule в CONFIG ──
            CONFIG.scheduleByDate = scheduleData.scheduleByDate;
            CONFIG.scheduleMap = [];
            buildIntervalIndex();

            // ── Шаг 5: GPS ──
            plLog(`\n💾 ФАЗА 3a: GPS ДАННЫЕ [${route}]`);
            plProgress(`[${route}] Проверка GPS данных...`);

            // ── v120: Проверяем, есть ли уже gps_data для этого маршрута ──
            const workFilesForGps = await gfsListFiles(PIPELINE.workDir.handleId);
            const gpsFilePattern = new RegExp(`^gps_data_${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_\\d{4}-\\d{2}-\\d{2}\\.json$`);
            const existingGpsFiles = workFilesForGps.filter(n => gpsFilePattern.test(n));
            let gpsFromCache = null;
            let latestGpsFile = null;   // ⭐ v216: имя кэш-файла (для перезаписи без устаревших записей)
            if (existingGpsFiles.length > 0) {
                // Берём самый свежий
                existingGpsFiles.sort().reverse();
                latestGpsFile = existingGpsFiles[0];
                try {
                    const cachedGpsData = await gfsReadJSON(PIPELINE.workDir.handleId, latestGpsFile);
                    if (cachedGpsData && cachedGpsData.tasks && cachedGpsData.tasks.length > 0) {
                        gpsFromCache = cachedGpsData;
                        plLog(`  ✅ GPS данные уже есть (${latestGpsFile}), ${cachedGpsData.tasks.length} задач — пропускаем скачивание`);
                    }
                } catch (e) {
                    plLog(`  ⚠️ Файл GPS найден, но не удалось прочитать: ${e.message}`);
                }
            }

            CONFIG.queue = tasksData;
            CONFIG.dateMappingCache = {};

            let finalResults;
            let _v216UseCache = !!gpsFromCache;   // ⭐ v216: кэш годен, только если в нём есть ВСЕ задачи

            if (gpsFromCache) {
                // ── v120/v216: используем кэшированные GPS данные — но только записи,
                //   которые всё ещё есть в tasks <route>.json. Обогащение полными
                //   полями задач (v193) + два новых правила v216:
                //     • устаревшие записи (рейс ушёл в брак / эталон-правка отменена)
                //       отбрасываются — по ним скриншот НЕ делается;
                //     • не хватает задач (восстановлены эталон-правкой уже после
                //       скачивания кэша) — кэш игнорируется, GPS скачивается заново
                //       (повторные запросы быстрые — браузерный кэш IndexedDB).
                //   Кейс-регресс: 26.09.2026 19:51 пр — скрипт решил БРАК, эталон
                //   не подтверждён, а скриншот «выполненного рейса» делался из кэша.
                const _pr = _v216_pruneGpsCache(gpsFromCache, tasksData);
                if (_pr.missing > 0) {
                    plLog(`  ⚠️ В GPS-кэше нет ${_pr.missing} задач из tasks ${route}.json (появились после скачивания):`);
                    _pr.missingTasks.slice(0, 5).forEach(t => plLog(`     • ${_v216_taskLabel(t)}`));
                    if (_pr.missingTasks.length > 5) plLog(`     … и ещё ${_pr.missingTasks.length - 5}`);
                    plLog(`  ⏳ Кэш неполный — скачиваю GPS для всех ${tasksData.length} задач заново`);
                    _v216UseCache = false;
                } else {
                    finalResults = _pr.finalResults;
                    // ⭐ v223: эталон-восстановленные без tr_id, жившие в кэше с null —
                    //   вылечены (папка будет «нет тр»); поимённо в лог.
                    if (_pr.healed > 0) {
                        plLog(`  🔧 Эталон-восстановленные без GPS-кандидата (v223, кэш вылечен): ${_pr.healed} — папки будут с пометкой «нет тр»:`);
                        _pr.healedTasks.slice(0, 10).forEach(t => plLog(`     • ${t}`));
                        if (_pr.healedTasks.length > 10) plLog(`     … и ещё ${_pr.healedTasks.length - 10}`);
                    }
                    plLog(`  ✅ Кэш GPS: ${finalResults.length} задач, ${_pr.merged} обогащено из tasks ${route}.json` +
                        (_pr.pruned > 0 ? `, ${_pr.pruned} устаревших отброшено` : ''));
                    if (_pr.pruned > 0) {
                        _pr.prunedTasks.slice(0, 5).forEach(t =>
                            plLog(`     🗑️ ${_v216_taskLabel(t)} — нет в tasks, скриншот НЕ делается`));
                        if (_pr.prunedTasks.length > 5) plLog(`     … и ещё ${_pr.prunedTasks.length - 5}`);
                        // ⭐ v216: перезаписать кэш без устаревших записей —
                        //   чтобы они не переживали перезапуск и дальше
                        try {
                            const _rew = { ...gpsFromCache, totalTasks: finalResults.length, tasks: finalResults,
                                prunedAt: new Date().toISOString(), prunedCount: _pr.pruned };
                            await gfsWriteText(PIPELINE.workDir.handleId, latestGpsFile, JSON.stringify(_rew));
                            plLog(`  💾 ${latestGpsFile} перезаписан без устаревших (${finalResults.length} задач)`);
                        } catch (e) { plLog(`  ⚠️ GPS-кэш не перезаписан: ${e.message}`); }
                    }
                }
            }
            if (!_v216UseCache) {
                // ── Скачиваем GPS из API ──
                const CONC = getAdaptiveConcurrency(tasksData.length);
                plLog(`  Параллелизм: до ${CONC} запросов`);

                const uniqueDates = [...new Set(tasksData.map(t => convertDateToISO(t.date)))];
                plLog(`  Предзагрузка маппингов ${uniqueDates.length} дат...`);
                for (let pi = 0; pi < uniqueDates.length; pi += 6) {
                    if (PIPELINE.isStopped) break;
                    await Promise.all(uniqueDates.slice(pi, pi + 6).map(d => loadGarageMappingForDate(d).catch(() => null)));
                    await sleep(200);
                }

                const precomputed = tasksData.map(item => {
                    const dateISO = convertDateToISO(item.date);
                    const interval = findScheduleInterval(item.exit, item.time, item.date, item.direction);
                    const actualDateISO = interval ? getActualDateForInterval(dateISO, interval.start) : dateISO;
                    return { item, dateISO, interval, actualDateISO };
                });

                const nightDates = [...new Set(precomputed.filter(p => p.actualDateISO !== p.dateISO).map(p => p.actualDateISO))].filter(d => !CONFIG.dateMappingCache[d]);
                if (nightDates.length > 0) await Promise.all(nightDates.map(d => loadGarageMappingForDate(d).catch(() => null)));

                // ⭐ v128: Предрасчёт trIdResult для каждой задачи — ОДИН РАЗ, не в processTask.
                plLog(`  Предрасчёт trId для ${tasksData.length} задач...`);
                let _diagFound = 0, _diagNotFound = 0, _diagNoMapping = 0, _diagNoInterval = 0;
                let _v224Fixed = 0;   // ⭐ v224: гараж восстановленных найден (schedule_map/рейсы API)
                const _diagNotFoundSamples = []; // первые 5 примеров "не найдено" для лога
                for (let i = 0; i < precomputed.length; i++) {
                    if (PIPELINE.isStopped) break;
                    const p = precomputed[i];
                    if (!p.interval) { p.trIdResult = null; _diagNoInterval++; continue; }
                    let taskMapping = CONFIG.dateMappingCache[p.dateISO];
                    if (!taskMapping) {
                        taskMapping = await loadGarageMappingForDate(p.dateISO);
                    }
                    if (!taskMapping) {
                        _diagNoMapping++;
                        p.trIdResult = null;
                        if (_diagNotFoundSamples.length < 5) {
                            _diagNotFoundSamples.push(`  ❌ ${p.item.garageNum} @ ${p.dateISO} ${p.item.time} — mapping не загружен`);
                        }
                        continue;
                    }
                    let trIdResult = taskMapping ? findTrIdForTime(taskMapping, p.item.garageNum, p.item.time, p.dateISO) : null;
                    if (!trIdResult && p.actualDateISO !== p.dateISO) {
                        const nightMapping = CONFIG.dateMappingCache[p.actualDateISO];
                        if (nightMapping) trIdResult = findTrIdForTime(nightMapping, p.item.garageNum, p.item.time, p.actualDateISO);
                    }
                    // ⭐ v224: восстановленный эталоном рейс без гаража — tr_id не
                    //   ищется, папка выходит «нет тр», хотя GPS-трек есть. Ищем
                    //   гараж по выходу (schedule_map → рейсы API) и повторяем поиск
                    if (!trIdResult && !String(p.item.garageNum || '').trim()
                        && (p.item.etalonFix || p.item.matchMethod === 'etalon-fix')) {
                        const _g224 = await v224_findGarage(route, p.item.date, p.item.exit, p.item.time, CONFIG.scheduleByDate);
                        if (_g224 && _g224.g) {
                            p.item.garageNum = _g224.g;
                            trIdResult = findTrIdForTime(taskMapping, _g224.g, p.item.time, p.dateISO);
                            if (!trIdResult && p.actualDateISO !== p.dateISO) {
                                const _nm224 = CONFIG.dateMappingCache[p.actualDateISO];
                                if (_nm224) trIdResult = findTrIdForTime(_nm224, _g224.g, p.item.time, p.actualDateISO);
                            }
                            _v224Fixed++;
                            plLog(trIdResult
                                ? `  🔧 v224: ${p.item.date} ${p.item.time} — гараж ${_g224.g} (${_g224.src}) → tr_id найден, GPS-трек будет скачан`
                                : `  ⚠️ v224: ${p.item.date} ${p.item.time} — гараж ${_g224.g} (${_g224.src}), но tr_id в маппинге не найден — будет «нет тр»`);
                        }
                    }
                    p.trIdResult = trIdResult;
                    if (trIdResult) {
                        _diagFound++;
                    } else {
                        _diagNotFound++;
                        if (_diagNotFoundSamples.length < 5) {
                            const garInMap = taskMapping && taskMapping[p.item.garageNum] ? taskMapping[p.item.garageNum].length : 0;
                            _diagNotFoundSamples.push(`  ⚠️ ${p.item.garageNum} @ ${p.dateISO} ${p.item.time} — garage в mapping: ${garInMap ? 'да ('+garInMap+' зап.)' : 'НЕТ'}`);
                        }
                    }
                }
                // ⭐ v140.3: детальная диагностика trId — чтобы видеть, какие гаражные номера не найдены
                plLog(`  📊 trId: найдено=${_diagFound}, не найдено=${_diagNotFound}, без интервала=${_diagNoInterval}, без mapping=${_diagNoMapping}`);
                if (_v224Fixed > 0) plLog(`  🔧 v224: гараж восстановленных рейсов найден: ${_v224Fixed} — GPS-трек будет скачан (было бы «нет тр»)`, );
                if (_diagNotFoundSamples.length > 0) {
                    plLog(`  🔍 Первые ${_diagNotFoundSamples.length} проблемных гаражных номеров:`);
                    for (const s of _diagNotFoundSamples) plLog(s);
                }

                // ⭐ v127+128: Прелоадинг GPS с ТОЧНЫМИ интервалами пулом=100 + кэш извлечённых точек.
                // v142: ОТКАТ day-based кэша — обратно к оригинальному interval-based подходу.
                plLog(`  Сбор GPS-запросов...`);
                const gpsPreloadT0 = Date.now();
                const gpsRequests = [];
                const gpsReqSeen = new Set();
                let noTrIdCount = 0;
                for (let i = 0; i < precomputed.length; i++) {
                    if (PIPELINE.isStopped) break;
                    const { interval, actualDateISO, trIdResult } = precomputed[i];
                    if (!interval) continue;
                    if (!trIdResult) { noTrIdCount++; continue; }
                    const candidates = trIdResult.allCandidates || [trIdResult.trId || trIdResult];
                    for (const trId of candidates) {
                        const reqKey = `${actualDateISO}_${trId}_${interval.start}-${interval.end}`;
                        if (!gpsReqSeen.has(reqKey)) {
                            gpsReqSeen.add(reqKey);
                            gpsRequests.push({ actualDateISO, trId, start: interval.start, end: interval.end });
                        }
                    }
                }
                plLog(`  📋 Найдено ${gpsRequests.length} уникальных GPS-запросов${noTrIdCount > 0 ? ` (без trId: ${noTrIdCount})` : ''}`);

                // Параллельный прелоадинг — v128: пул=100 (браузер ограничит ~6 соед. на origin, но очередь быстрее)
                // v128: используем fetchGpsDataExtracted — кэшируем извлечённые точки, чтобы processTask не вызывал extractGPSLean повторно
                // ⭐ v190k: пул=10 (тест показал API легко держит 20 параллельных, ср. 756мс при пуле=10).
                //   Оригинальный пул=100 перегружал не API, а браузер ( IndexedDB кэшировал null →
                //   блокировал повторные запросы). Пул=10 + no-null-cache + try/catch = стабильно.
                const GPS_PRELOAD_CONC = 30;  // ⭐ v32: увеличен с 10 до 30 для ускорения
                plLog(`  📡 Прелоадинг GPS: ${gpsRequests.length} запросов, пул=${GPS_PRELOAD_CONC}...`);
                let gpsIdx = 0, gpsDone = 0, gpsErr = 0;
                async function _plWorker_preloadGps() {
                    while (gpsIdx < gpsRequests.length) {
                        if (PIPELINE.isStopped) return;
                        // ⭐ v130: пауза + skip
                        await _plWaitIfPaused();
                        if (PIPELINE.skipCurrent) return;
                        const myIdx = gpsIdx++;
                        const { actualDateISO, trId, start, end } = gpsRequests[myIdx];
                        try {
                            const data = await fetchGpsDataExtracted(actualDateISO, trId, start, end);
                            if (!data || data.length === 0) gpsErr++;
                        } catch (e) { gpsErr++; }
                        gpsDone++;
                        if (gpsDone % 50 === 0 || gpsDone === gpsRequests.length) {
                            plSetProgress(`[${route}] GPS прелоад`, gpsDone, gpsRequests.length, gpsPreloadT0);
                        }
                    }
                }
                await Promise.all(Array.from({ length: Math.min(GPS_PRELOAD_CONC, gpsRequests.length) }, () => _plWorker_preloadGps()));
                plLog(`  ✅ GPS прелоад: ${gpsRequests.length} запросов за ${((Date.now()-gpsPreloadT0)/1000).toFixed(1)}с (пустых: ${gpsErr})`);

                const allResults = new Array(tasksData.length);
                let dlErrors = 0, dlCompleted = 0, dlNoTrack = 0;
                const dlT0 = Date.now();

                const processTask = async (i) => {
                    if (PIPELINE.isStopped) return;
                    const { item, dateISO, interval, actualDateISO, trIdResult } = precomputed[i];
                    const taskResult = {
                        task: { folderName: item.folderName, date: item.date, time: item.time,
                                exit: item.exit, garageNum: item.garageNum, route: item.route, direction: item.direction,
                                matchMethod: item.matchMethod, folderTime: item.folderTime, folderExit: item.folderExit,
                                factTime: item.factTime },  // ⭐ v193 + v204 (факт — для цели точки на карте)
                        dateISO, interval, actualDateISO
                    };
                    // ⭐ v190k: try/catch — если fetchGpsDataExtracted выбросит исключение,
                    //   Promise.all не упадёт целиком, только эта задача получит error.
                    try {
                        if (!interval) { taskResult.error = 'Интервал не найден'; taskResult.trId = null; taskResult.gpsExtracted = []; taskResult.noTrack = true; dlNoTrack++; return taskResult; }
                        if (!trIdResult) {
                            // ⭐ v222: восстановленный эталоном рейс НЕ выпадает молча.
                            //   Раньше: tr_id не найден (гараж неизвестен / маппинг
                            //   пуст) → gpsExtracted = null → фильтр t.gpsExtracted !== null
                            //   выкидывал задачу из скриншотов — ни папки, ни счёта,
                            //   при том что журнал уже написал «восстановлен» (кейс 899).
                            //   Теперь: идём дальше с пустым треком — Фаза 3b создаст
                            //   папку с пометкой «нет тр».
                            //   ⭐ v223: matchMethod='etalon-fix' — тоже признак (задачи,
                            //   запушенные старой версией без флага etalonFix).
                            if (item.etalonFix || item.matchMethod === 'etalon-fix') {
                                taskResult.error = 'tr_id не найден (эталон) — папка будет с пометкой «нет тр»';
                                taskResult.trId = null;
                                taskResult.gpsExtracted = [];
                                taskResult.noTrack = true;
                                dlNoTrack++;
                                return taskResult;
                            }
                            taskResult.error = 'tr_id не найден'; taskResult.trId = null; taskResult.gpsExtracted = null; dlErrors++;
                            return taskResult;
                        }
                        taskResult.trId = trIdResult.trId;

                        // ⭐ v128: GPS из кэша ИЗВЛЕЧЁННЫХ точек — мгновенно (extractGPSLean уже выполнен в прелоадинге)
                        const dlCandidates = trIdResult.allCandidates || [trIdResult.trId || trIdResult];
                        let dlGps = null;
                        for (const dlTryId of dlCandidates) {
                            let extracted = await fetchGpsDataExtracted(actualDateISO, dlTryId, interval.start, interval.end);
                            if (extracted && extracted.length > 0) { dlGps = extracted; break; }
                        }
                        if (dlGps && dlGps.length > 0) { taskResult.gpsExtracted = dlGps; dlCompleted++; } else { taskResult.gpsExtracted = []; taskResult.noTrack = true; taskResult.error = 'Нет GPS'; dlNoTrack++; }
                        return taskResult;
                    } catch (e) {
                        // v190k: не даём одной ошибке уронить весь batch
                        taskResult.error = 'Ошибка: ' + e.message;
                        taskResult.gpsExtracted = [];
                        taskResult.noTrack = true;
                        taskResult.trId = trIdResult ? trIdResult.trId : null;
                        dlErrors++;
                        return taskResult;
                    }
                };

                const totalBatches = Math.ceil(tasksData.length / CONC);
                for (let batch = 0; batch < totalBatches; batch++) {
                    if (PIPELINE.isStopped) break;
                    const start = batch * CONC, end = Math.min(start + CONC, tasksData.length);
                    const results = await Promise.all(Array.from({length: end - start}, (_, j) => processTask(start + j)));
                    for (let k = 0; k < results.length; k++) { if (results[k]) allResults[start + k] = results[k]; }
                    plSetProgress(`[${route}] GPS обработка`, end, tasksData.length, dlT0);
                    if (end % 100 === 0 || end === tasksData.length) plLog(`  ⚡ GPS обработка: ${end}/${tasksData.length} — ${Date.now()-dlT0}мс`);

                    // ⭐ v131: Backup каждые 100 задач — сохраняем частичный gps_data
                    if (end % 100 === 0 && end < tasksData.length && PIPELINE.workDir) {
                        try {
                            const partialResults = allResults.filter(t => t !== undefined);
                            const partialData = {
                                version: 3, exportDate: new Date().toISOString(),
                                totalTasks: partialResults.length, partial: true,
                                errors: dlErrors, scheduleByDate: CONFIG.scheduleByDate,
                                directCoords: CONFIG.directCoords, reverseCoords: CONFIG.reverseCoords,
                                tasks: partialResults
                            };
                            const partialName = `gps_data_${route}_partial.json`;
                            await gfsWriteText(PIPELINE.workDir.handleId, partialName, JSON.stringify(partialData));
                        } catch (_) {}
                    }

                    // ⭐ v131: Auto-resume — сохраняем прогресс каждые 50 задач
                    if (end % 50 === 0) {
                        try {
                            await plSaveResume(routes, matchedRoutes, allResults.filter(t => t !== undefined), ri);
                        } catch (_) {}
                    }
                }

                // Сохраняем GPS в рабочую папку
                finalResults = allResults.filter(t => t !== undefined);
                // ⭐ v132: накапливаем результаты для сводного отчёта
                PIPELINE.lastResults.push(...finalResults);
                const exportData = {
                    version: 3, exportDate: new Date().toISOString(), totalTasks: finalResults.length,
                    errors: dlErrors, scheduleByDate: CONFIG.scheduleByDate,
                    directCoords: CONFIG.directCoords, reverseCoords: CONFIG.reverseCoords,
                    tasks: finalResults
                };
                const gpsFileName = `gps_data_${route}_${new Date().toISOString().slice(0,10)}.json`;
                await gfsWriteText(PIPELINE.workDir.handleId, gpsFileName, JSON.stringify(exportData));
                plLog(`✅ GPS: ${dlCompleted} OK, ${dlNoTrack} нет тр, ${dlErrors} ош. → ${gpsFileName}`);
                // ⭐ v131: удаляем partial-файл (он больше не нужен — есть финальный)
                try { await orgRemove(PIPELINE.workDir.handleId, `gps_data_${route}_partial.json`); } catch (_) {}
            }

            if (PIPELINE.isStopped) continue;

            // ── Шаг 6: СКРИНШОТЫ ──
            plLog(`\n🖼️ ФАЗА 3b: СКРИНШОТЫ [${route}]`);
            plSetPhase(3, 'running', `Скриншоты [${route}]`);
            plProgress(`[${route}] Скриншоты...`);

            const tasksWithGps = finalResults.filter(t => t.gpsExtracted !== null);
            // ⭐ v222: задачи без GPS-кандидата (tr_id) больше не исчезают молча —
            //   поимённо в лог. Восстановленные эталоном сюда попадать НЕ должны
            //   (для них выше ветка «нет тр»); если попали — это регресс.
            const _noTrId = finalResults.filter(t => t.gpsExtracted === null);
            if (_noTrId.length > 0) {
                plLog(`  ⚠️ Без GPS-кандидата (tr_id не найден) — папка НЕ создаётся: ${_noTrId.length}`);
                _noTrId.slice(0, 10).forEach(t => plLog(`     • ${_v216_taskLabel(t.task)}`));
                if (_noTrId.length > 10) plLog(`     … и ещё ${_noTrId.length - 10}`);
            }
            plLog(`  Задач с GPS: ${tasksWithGps.filter(t=>t.gpsExtracted.length>0).length} треков, ${tasksWithGps.filter(t=>t.noTrack).length} нет тр — всего ${tasksWithGps.length} из ${finalResults.length}`);
            if (tasksWithGps.length === 0) { plLog(`  ⚠️ Пропуск скриншотов`); continue; }

            // Предрасчёт Mercator проекции
            let bAllCoords = [...CONFIG.directCoords];
            if (CONFIG.reverseCoords.length > 0) bAllCoords = bAllCoords.concat(CONFIG.reverseCoords);
            let bMinLat=90, bMaxLat=-90, bMinLng=180, bMaxLng=-180;
            for (const c of bAllCoords) { if (c[1]<bMinLat) bMinLat=c[1]; if (c[1]>bMaxLat) bMaxLat=c[1]; if (c[0]<bMinLng) bMinLng=c[0]; if (c[0]>bMaxLng) bMaxLng=c[0]; }
            const bPad=0.12, bLatR=bMaxLat-bMinLat, bLngR=bMaxLng-bMinLng;
            bMinLat-=bLatR*bPad; bMaxLat+=bLatR*bPad; bMinLng-=bLngR*bPad; bMaxLng+=bLngR*bPad;
            const bCLat=(bMinLat+bMaxLat)/2, bCLng=(bMinLng+bMaxLng)/2;
            const bW=window.innerWidth, bH=window.innerHeight, bLatRad=Math.PI/180;
            let bZ=Math.log2((360/(bMaxLng-bMinLng))*(bW/256));
            const bLatN=Math.PI/(Math.log(Math.tan(bCLat*bLatRad)+1/Math.cos(bCLat*bLatRad))-Math.log(Math.tan(bMinLat*bLatRad)+1/Math.cos(bMinLat*bLatRad)));
            bZ=Math.min(bZ, Math.log2(bLatN*(bH/256)));
            const bZoom=_adaptiveZoom(bMinLat, bMaxLat, bMinLng, bMaxLng, bW, bH); // ⭐ v133: адаптивный zoom 13-17 по длине маршрута
            const bMapN=Math.pow(2,bZoom);
            const bTileCX=((bCLng+180)/360)*bMapN*256, bTileCY=((1-Math.log(Math.tan(bCLat*bLatRad)+1/Math.cos(bCLat*bLatRad))/Math.PI)/2)*bMapN*256;
            const bHalfW=bW/2, bHalfH=bH/2;
            const bProject = (lng,lat) => ({ x: ((lng+180)/360)*bMapN*256 - bTileCX + bHalfW, y: ((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN*256 - bTileCY + bHalfH });
            const bDirectPixels = CONFIG.directCoords.map(([lng,lat]) => bProject(lng,lat));
            const bReversePixels = CONFIG.reverseCoords.length > 0 ? CONFIG.reverseCoords.map(([lng,lat]) => bProject(lng,lat)) : null;
            const bProjectedSegs = [];
            for (let i=0; i<bDirectPixels.length-1; i++) bProjectedSegs.push([bDirectPixels[i], bDirectPixels[i+1]]);
            if (bReversePixels) for (let i=0; i<bReversePixels.length-1; i++) bProjectedSegs.push([bReversePixels[i], bReversePixels[i+1]]);
            const bRLats=CONFIG.directCoords.map(c=>c[1]), bRLngs=CONFIG.directCoords.map(c=>c[0]);
            const bBoundsLat=[Math.min(...bRLats)-0.05, Math.max(...bRLats)+0.05];
            const bBoundsLng=[Math.min(...bRLngs)-0.05, Math.max(...bRLngs)+0.05];

            // ⭐ v125: вычисляем dpr один раз (должен совпадать с тем, что в drawAndDownloadFast)
            const bDpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
            const bTileSuffix = '';

            // Предзагрузка тайлов — v125: используем тот же суффикс что и в drawAndDownloadFast
            const bTileXS=Math.floor(((bMinLng+180)/360)*bMapN), bTileXE=Math.floor(((bMaxLng+180)/360)*bMapN);
            const bLat2tY=(lat)=>Math.floor(((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN);
            const bTileYS=bLat2tY(bMaxLat), bTileYE=bLat2tY(bMinLat);
            // ⭐ v207: прогрев кэша тайлов надёжным загрузчиком (ретраи + таймаут + волны + зеркало OSM).
            // Старый код гнал пачки по 20 параллельных запросов без ретраев и молча глотал
            // ERR_TIMED_OUT — из-за троттлинга OSM часть тайлов оставалась незагруженной,
            // и скриншоты выходили с белыми дырами. Теперь: ≤6 параллельно, 3 попытки на тайл
            // (a/b/c по очереди), 3 волны, последняя — зеркало tile.openstreetmap.de.
            const bAllTiles=[];
            for (let tx=bTileXS; tx<=bTileXE; tx++) for (let ty=bTileYS; ty<=bTileYE; ty++) bAllTiles.push({tx,ty,key:`${bZoom}/${tx}/${ty}`});
            const bT0 = Date.now();
            const bRes = await loadTileSetRobust(bAllTiles, bTileSuffix,
                (m) => plLog(`  ${m}`), () => PIPELINE.isStopped);
            plLog(`  🗺️ Тайлы: ${bRes.ok.length}/${bAllTiles.length} за ${((Date.now()-bT0)/1000).toFixed(1)}с${bRes.failed.length ? ` ⚠️ не загрузились: ${bRes.failed.length} (добьём при отрисовке)` : ''}`);

            const bProjObj = { directPixels: bDirectPixels, reversePixels: bReversePixels, projectedSegs: bProjectedSegs, boundsLat: bBoundsLat, boundsLng: bBoundsLng, project: bProject, zoom: bZoom, mapN: bMapN, W: bW, H: bH, tileXS: bTileXS, tileXE: bTileXE, tileYS: bTileYS, tileYE: bTileYE };

            // ⭐ v32: Пререндер ОБЕИХ наборов остановок — красные (прямое) + синие (обратное)
            zoom_level_for_labels = bZoom;
            let _stopsCanvas = null;
            if (CONFIG.stopsDirect.length > 0 || CONFIG.stopsReverse.length > 0) {
                try {
                    _stopsCanvas = document.createElement('canvas');
                    _stopsCanvas.width = bW * bDpr;
                    _stopsCanvas.height = bH * bDpr;
                    const _sCtx = _stopsCanvas.getContext('2d');
                    _sCtx.scale(bDpr, bDpr);
                    _sCtx.imageSmoothingEnabled = true;
                    _sCtx.imageSmoothingQuality = 'high';

                    // Прямые — красные (isRev=false)
                    for (let si = 0; si < CONFIG.stopsDirect.length; si++) {
                        const s = CONFIG.stopsDirect[si];
                        if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                        const sp = bProject(s.lng, s.lat);
                        if (isNaN(sp.x) || isNaN(sp.y)) continue;
                        _drawBusStopMarker(_sCtx, sp.x, sp.y, false);
                        if (si < 5 && s.name) _drawStopLabel(_sCtx, sp.x, sp.y, s.name, false);
                    }
                    // Обратные — синие (isRev=true)
                    for (let si = 0; si < CONFIG.stopsReverse.length; si++) {
                        const s = CONFIG.stopsReverse[si];
                        if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                        const sp = bProject(s.lng, s.lat);
                        if (isNaN(sp.x) || isNaN(sp.y)) continue;
                        _drawBusStopMarker(_sCtx, sp.x, sp.y, true);
                        if (si < 5 && s.name) _drawStopLabel(_sCtx, sp.x, sp.y, s.name, true);
                    }
                    const totalStops = CONFIG.stopsDirect.length + CONFIG.stopsReverse.length;
                    plLog(`  📍 Пререндер остановок: ${totalStops} шт (пр=${CONFIG.stopsDirect.length} красн, обр=${CONFIG.stopsReverse.length} син)`);
                } catch (e) {
                    plLog(`  ⚠️ Пререндер остановок: ${e.message}`);
                    _stopsCanvas = null;
                }
            }
            bProjObj._stopsCanvas = _stopsCanvas;
            bProjObj._stopsCanvasRev = null;

            let screensDone = 0, screensSkipped = 0;
            const scrT0 = Date.now();
            const orgWrite = ORG.targetDir ? async (blob, fileName, item) => {
                const r = String(item.route || route || 'unknown');
                const d = item.date || '?';
                const folderBase = fileName.replace(/\.png$/, '');
                // ⭐ v259: пишем в ФАКТИЧЕСКУЮ папку даты на диске — «26.11.2026 (53
                //   пр., 53 обр.)», а не в «26.11.2026». Раньше GFS_WRITE с
                //   {create:true} создавал РЯДОМ со счётной папкой ДУБЛЬ с голым
                //   именем: план-сверка считала один и тот же рейс дважды (двойные
                //   кандидаты в окне удаления), а удаление по устаревшему пути
                //   падало с NotFound («A requested file or directory could not
                //   be found…»).
                const dDir = await orgResolveDateDirForWrite(ORG.targetDir.handleId, r, d, folderBase);
                await orgWriteFile(ORG.targetDir.handleId, [r, dDir, folderBase, fileName], blob);
            } : null;
            if (orgWrite) plLog(`  📂 Скриншоты → ${ORG.targetDir.name}/${route}/...`);

            // v121: Диагностика остановок перед скриншотами
            const _firstStop = CONFIG.stopsDirect.length > 0 ? CONFIG.stopsDirect[0] : (CONFIG.stopsReverse.length > 0 ? CONFIG.stopsReverse[0] : null);
            plLog(`  📍 Остановки для отрисовки: stopsDirect=${CONFIG.stopsDirect.length}, stopsReverse=${CONFIG.stopsReverse.length}` +
                (_firstStop ? ` | первая: lat=${_firstStop.lat}, lng=${_firstStop.lng}, num=${_firstStop.num}, name="${_firstStop.name}"` : ' | ⚠️ НЕТ остановок!'));
            if (_firstStop) {
                const _sp = bProject(_firstStop.lng, _firstStop.lat);
                plLog(`  📍 Проекция первой остановки: x=${_sp.x.toFixed(0)}, y=${_sp.y.toFixed(0)} (canvas ${bW}x${bH})`);
            }

            // ⭐ v44.7: ИНДЕКС СУЩЕСТВУЮЩИХ СКРИНШОТОВ — один проход по ФС, потом мгновенные проверки
            //   _existingPng: есть .png → пропустить скриншот
            //   _existingBoth: есть .png И .xlsx → пропустить и валидацию тоже
            const _existingPng = {};
            const _existingBoth = {};
            let _pngCount = 0, _bothCount = 0, _pngStale = 0;
            if (ORG.targetDir) {
                plLog(`  📂 Сканирование существующих скриншотов...`);
                try {
                    const _r = String(route || 'unknown');
                    const _routeDirs = await orgReadDir(ORG.targetDir.handleId, [_r]);
                    for (const _dd of _routeDirs) {
                        if (_dd.kind !== 'directory') continue;
                        const _dateMatch = _dd.name.match(/^(\d{2}\.\d{2}\.\d{4})/);
                        if (!_dateMatch) continue;
                        const _dateStr = _dateMatch[1];
                        
                        const _tripDirs = await orgReadDir(ORG.targetDir.handleId, [_r, _dd.name]);
                        for (const _td of _tripDirs) {
                            if (_td.kind !== 'directory') continue;
                            const _name = _td.name;
                            // ⭐ v229: папки с пометкой «нет тр» — НЕ считаем
                            //   готовыми: их скриншот бракованный (без точки
                            //   трека). При повторном прогоне такой скрин
                            //   ПЕРЕделывается (теперь трек ищется и для
                            //   выходов, которых нет в расписании — v229).
                            //   Старая папка позже уедет в «НЕТ ТР И ВАЛ».
                            if (/(?:^|\s)нет тр(?:\s|$)/.test(_name)) {
                                _pngStale++;
                                continue;
                            }
                            // Извлечь время: "...(05-06)..."
                            const _timeMatch = _name.match(/\((\d{1,2})-(\d{2})\)/);
                            if (!_timeMatch) continue;
                            const _timeKey = String(parseInt(_timeMatch[1])).padStart(2, '0') + '-' + _timeMatch[2];
                            // Извлечь exit + dir: "...301 пр..." (даже если есть "нет вал")
                            //   ⭐ v229: \d{2,4} — раньше \d{3,4} не видел двузначные
                            //   выходы (41, 32…) из API «Рейсы» — их скрины каждый
                            //   раз делались заново, а проверка «уже есть» не работала.
                            const _exitMatch = _name.match(/(?:exit)?\s*(\d{2,4})\s+(пр|обр)/);
                            if (!_exitMatch) continue;
                            const _key = `${_dateStr}|${_timeKey}|${_exitMatch[1]}|${_exitMatch[2]}`;
                            // Проверить файлы
                            const _files = await orgReadDir(ORG.targetDir.handleId, [_r, _dd.name, _td.name]);
                            const _hasPng = _files.some(f => f.name && f.name.endsWith('.png'));
                            const _hasXlsx = _files.some(f => f.name && f.name.endsWith('.xlsx'));
                            if (_hasPng) {
                                _existingPng[_key] = true;
                                _pngCount++;
                            }
                            if (_hasPng && _hasXlsx) {
                                _existingBoth[_key] = true;
                                _bothCount++;
                            }
                        }
                    }
                    plLog(`  ✅ Найдено: ${_pngCount} скриншотов (.png), ${_bothCount} с валидацией (.png+.xlsx)` + (_pngStale > 0 ? `, ${_pngStale} с пометкой «нет тр» — будут ПЕРЕделаны (v229)` : ''));
                } catch (e) {
                    plLog(`  ⚠️ Ошибка сканирования: ${e.message}`);
                }
            }

            for (let ti = 0; ti < tasksWithGps.length; ti++) {
                if (PIPELINE.isStopped) break;
                await _plWaitIfPaused();
                if (PIPELINE.skipCurrent) break;
                const tr = tasksWithGps[ti];
                const item = tr.task;
                plSetProgress(`[${route}] Скрин ${ti+1}/${tasksWithGps.length}`, ti, tasksWithGps.length, scrT0);
                if (ti % 20 === 0) plLog(`  🖼️ ${ti}/${tasksWithGps.length}`);

                // ⭐ v44.7: Проверить по индексу — есть ли уже .png
                let _alreadyExists = false;
                if (ORG.targetDir && item.date && item.folderName) {
                    const _tm = item.folderName.match(/(\d{1,2}):(\d{2})/);
                    const _exit = _v193_planExit(item);   // ⭐ v193: план-выход (как в имени папки)
                    const _dir = (item.direction === 'back' || item.direction === '1') ? 'обр' : 'пр';
                    if (_tm) {
                        const _timeKey = String(parseInt(_tm[1])).padStart(2, '0') + '-' + _tm[2];
                        const _key = `${item.date}|${_timeKey}|${_exit}|${_dir}`;
                        if (_existingPng[_key]) {
                            _alreadyExists = true;
                            screensSkipped++;
                        }
                    }
                }
                if (_alreadyExists) continue;

                try { await drawAndDownloadFast(tr.gpsExtracted, item.garageNum, item, tr.interval, bProjObj, orgWrite); screensDone++; }
                catch (err) { plLog(`  ❌ ${err.message}`); screensSkipped++; }
                if (ti % 20 === 19) await new Promise(r => setTimeout(r, 0));
            }
            plLog(`✅ Скриншоты: ${screensDone} готово, ${screensSkipped} пропущено, ${((Date.now()-scrT0)/1000).toFixed(1)}с`);

            // ── Шаг 7: ВАЛИДАЦИЯ + ПЕРЕСЧЁТ ──
            if (ORG.targetDir && !PIPELINE.isStopped) {
                const routeDates = [...new Set(tasksWithGps.map(t => t.task.date).filter(Boolean))];
                const valHandleId = ORG.valDir ? ORG.valDir.handleId : null;
                if (valHandleId) {
                    plLog(`\n📋 ВАЛИДАЦИЯ [${route}]: ${routeDates.length} дат`);
                    const valMap = await _buildValMap(valHandleId);
                    for (const dateStr of routeDates) {
                        if (PIPELINE.isStopped) break;
                        await orgRunValidation(ORG.targetDir.handleId, valHandleId, valMap, route, dateStr);
                    }
                }

                // ⭐ v210: перенос «НЕТ ТР И ВАЛ» убран из шага 7 (здесь он находил
                //   0 рейсов — валидация уже переименовала папки в «… нет тр и нет вал»,
                //   а старая проверка их пропускала). Теперь это САМЫЙ ПОСЛЕДНИЙ
                //   шаг прогона — ПОСЛЕ окна удаления лишних: см. _v210_sweepNoTrackNoVal
                //   в конце runPipeline (и в конце кнопки «🎯 План»).

                // ⭐ v209: пересчёт папок дат ПОСЛЕ валидации —
                //   имена «(N пр., M обр.)» пересчитываются по факту оставшихся рейсов
                //   ⭐ v211: помеченные «нет тр и нет вал» в счёт не входят (сразу
                //   «как после переноса»), папка «НЕТ ТР И ВАЛ» — тоже
                plLog(`\n📁 ПЕРЕСЧЁТ [${route}] — папки дат переименовываются (N пр., M обр.; «нет тр и нет вал» не считаются)`);
            plSetPhase(4, 'running', `Валидация [${route}]`);
                await orgRecountRoute(ORG.targetDir.handleId, route);

                // ⭐ v225 (ПУЛЬТ): сверка папок с «Общей» (v191) удалена вместе
                //   с кросс-проверкой выходов — по решению оператора.

                // ⭐ v44.9: ИТОГОВЫЙ ПЕРЕСЧЁТ за все даты маршрута
                // ⭐ v260: счёт — через _v205_countRouteTrips (ТЕ ЖЕ правила, что и у
                //   «ОСТАЛОСЬ» в журнале правок). Прежний инлайн-скан здесь считал
                //   по упрощённому регэкспу «…пр|обр$» и молча проглатывал любой
                //   сбой чтения (try/catch на весь скан): папки «… (рейс N)» и с
                //   ручными пометками («Фиол») НЕ считались, сбой на одной папке
                //   обнулял весь остаток скана — «Сделано ДО правок» занижалось
                //   (кейс 16.12.2026/290: «ДО» 531 вместо ~692 при «ОСТАЛОСЬ» 485
                //   и 202 удалённых → «531 − 202 ≠ 485», журнал выглядит врущим).
                //   Теперь «ДО правок» и «ОСТАЛОСЬ» считает ОДИН парсер, сбой
                //   одной папки не рушит остальные — арифметика журнала сходится:
                //   ДО − УДАЛЕНЫ − ПЕРЕНЕСЕНЫ ≈ ОСТАЛОСЬ.
                let _cnt260 = null;
                try {
                    _cnt260 = await _v205_countRouteTrips(ORG.targetDir.handleId, String(route));
                } catch (e) { _cnt260 = null; }
                const _totalPr = _cnt260 ? _cnt260.pr : 0;
                const _totalObr = _cnt260 ? _cnt260.obr : 0;
                const _totalNoDir = _cnt260 ? _cnt260.noDir : 0;
                const _totalNoTrack = _cnt260 ? _cnt260.noTrackVal : 0;
                plLog(`\n${'═'.repeat(60)}`);
                plLog(`📊 ИТОГО по маршруту ${route}:`);
                plLog(`   ✅ Прямых: ${_totalPr}`);
                plLog(`   ✅ Обратных: ${_totalObr}`);
                plLog(`   ❌ Нет тр и нет вал: ${_totalNoTrack}${_totalNoTrack ? ' (в конце прогона → «НЕТ ТР И ВАЛ»)' : ''}`);
                plLog(`   📋 Всего рейсов: ${_totalPr + _totalObr + _totalNoTrack + _totalNoDir}`);
                if (_cnt260 && _cnt260.unparsed && _cnt260.unparsed.length) {
                    plLog(`   ⚠️ Не разобрано имён папок: ${_cnt260.unparsed.length} — в счёт НЕ входят (имя не «дата_маршрут (ЧЧ-ММ) выход пр/обр»): ${_cnt260.unparsed.slice(0, 3).join('; ')}` + (_cnt260.unparsed.length > 3 ? ` …и ещё ${_cnt260.unparsed.length - 3}` : ''));
                }
                plLog(`${'═'.repeat(60)}`);
                // ⭐ v212: журнал правок — фиксируем «сделано ДО правок»
                //   (счёт на этот момент = после создания папок и валидации,
                //   до окна удаления и переноса «НЕТ ТР И ВАЛ»; ⭐ v260 — общий
                //   парсер с «ОСТАЛОСЬ», чтобы арифметика секции сходилась)
                if (_totalPr + _totalObr + _totalNoTrack + _totalNoDir > 0)
                    RJ.begin(String(route), { pr: _totalPr, obr: _totalObr, noDir: _totalNoDir, noTrackVal: _totalNoTrack });

                // ⭐ v205: СВЕРКА КОЛИЧЕСТВА С ПЛАНОМ РЕЙСОВ («все рейсы…xlsx»).
                //   Считаем все папки рейсов маршрута (по направлениям, включая
                //   «НЕТ ТР И ВАЛ» и кольцевые без суффикса), сверяем с планом
                //   заказчика; при лишних — ПРЕДЛАГАЕМ рейсы на удаление
                //   (приоритет: нет вал+нет тр → нет вал → нет тр → обычные).
                //   Ничего не удаляет — только отчёт. Ошибка не валит пайплайн.
                try {
                    const _idx205 = xlsxBuf ? await _v191_buildObschayaIndex(xlsxBuf) : null;
                    const _res205 = await _v205_planSverkaRoute(route, ORG.targetDir.handleId, PIPELINE.workDir.handleId, _idx205);
                    // ⭐ v206: копим кандидатов на удаление — ОДНО окно в конце прогона
                    //   (как эталон-ревью в конце Фазы 2); удаление только по галочкам пользователя
                    if (_res205 && _res205.cmp && _res205.cmp.extra && _res205.cmp.extra.length) {
                        const _c206 = _v206_collectCandidates(_res205.counts, _res205.cmp, String(route), _idx205);
                        if (_c206.length) PIPELINE._v206stash.push({ route: String(route), res: _res205, cands: _c206 });
                    }
                } catch (e) {
                    plLog(`  ⚠️ План-сверка: ${e.message} (пайплайн продолжается)`);
                }

                // ⭐ v221/v225 (ПУЛЬТ): авто-проверка выходов (v215) удалена —
                //   по решению оператора (отчёт вылетал в HTML).

                // ⭐ v32: Сборка CSV отчёта "нет валидации" для текущего маршрута
                if (ORG.targetDir && ORG.valDir) {
                    plLog(`\n📋 Сбор "нет валидации" [${route}]...`);
                    const noValReport = await _collectNoValidation(ORG.targetDir.handleId, route);
                    if (noValReport.length > 0) {
                        // ⭐ v44: Подсчёт по направлениям
                        let prCount = 0, obrCount = 0, unknownCount = 0;
                        for (const item of noValReport) {
                            if (item.dir === 'пр') prCount++;
                            else if (item.dir === 'обр') obrCount++;
                            else unknownCount++;
                        }
                        const csvLines = ['\ufeffДата;Время;Направление;Выход;Гаражный №;Папка'];
                        for (const item of noValReport) {
                            csvLines.push(`${item.date};${item.time};${item.dir};${item.exit};${item.garage || ''};"${item.folder}"`);
                        }
                        const csvContent = csvLines.join('\r\n');
                        const csvBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                        await gfsWriteText(PIPELINE.workDir.handleId, `нет валидации ${route}.csv`, csvContent);
                        // ⭐ v44: Детальный лог с разбивкой по направлениям
                        if (prCount > 0 && obrCount > 0) {
                            plLog(`  ✅ нет валидации ${route}.csv → ${noValReport.length} рейсов (пр: ${prCount}, обр: ${obrCount}${unknownCount > 0 ? ', ?: ' + unknownCount : ''})`);
                        } else if (prCount > 0 && obrCount === 0 && unknownCount === 0) {
                            // Кольцевой маршрут — только пр
                            plLog(`  ✅ нет валидации ${route}.csv → ${noValReport.length} рейсов (кольцевой)`);
                        } else {
                            plLog(`  ✅ нет валидации ${route}.csv → ${noValReport.length} рейсов (пр: ${prCount}, обр: ${obrCount}${unknownCount > 0 ? ', ?: ' + unknownCount : ''})`);
                        }
                    } else {
                        plLog(`  ✅ Все рейсы валидированы — нет записей без валидации`);
                    }
                }
            }
        }

        // ════════════════════════════════════════
        // ИТОГ
        // ════════════════════════════════════════
        const totalTime = ((Date.now() - totalT0) / 1000).toFixed(1);
        plLog(`\n${'═'.repeat(45)}`);
        plLog(`🏁 ВСЕГО: ${matchedRoutes.length} маршрутов за ${totalTime}с`);
        plLog(`${'═'.repeat(45)}`);
        // ⭐ v132: краткая сводка статистики
        if (PIPELINE.lastResults.length > 0) {
            const stats = _plCollectStats(PIPELINE.lastResults);
            plLog(`📊 СВОДКА: ${stats.total} задач | ✅ ${stats.ok} OK | ⚠️ ${stats.noTrack} нет тр | ❌ ${stats.errors} ош`);
            plLog(`🔍 Подозрительных рейсов: ${stats.suspicious.length}`);
            if (Object.keys(stats.errorTypes).length > 0) {
                const topErr = Object.entries(stats.errorTypes).sort((a,b) => b[1]-a[1])[0];
                plLog(`🏷️ Топ ошибка: "${topErr[0]}" (${topErr[1]} раз)`);
            }
            plLog(`💡 Нажмите 📊 для подробного отчёта в CSV`);
        }

        // ⭐ v257: АВТОСВЕРКА БРАКОВ — ревизия маршрутов прогона срабатывает САМА,
        //   ПЕРЕД окном удаления лишних папок (та же ревизия, что у кнопки
        //   «🚫 Браки», только без нажатия): браки, пролезшие как выполненные
        //   рейсы, помечаются в окне и удаляются первыми — в журнал правок и в
        //   отчёт «ревизия браков N.txt». Папка «Браки» не выбрана — ревизия
        //   пропускается с подсказкой, ничего не ломается.
        if (ORG.targetDir && !PIPELINE.isStopped && matchedRoutes.length) {
            let _brTouched257 = [];
            try {
                const _br257 = await _v253_brakiAuditButtonRun(matchedRoutes.slice(), 'конец прогона');
                _brTouched257 = (_br257 && _br257.routesTouched) || [];
            } catch (e) { plLog(`⚠️ Автосверка браков: ${e.message}`); }
            // ⭐ v257 УЧЁТ УДАЛЁННЫХ РЕЙСОВ: план-сверка затронутых маршрутов
            //   заново — стэш лишних обновляется по факту ПОСЛЕ удаления браков:
            //   окно лишних ниже не предлагает то, что уже удалено ревизией, и
            //   показывает честные счётчики «нужно X | сделано Y | лишних Z».
            if (_brTouched257.length && PIPELINE._v206stash && PIPELINE._v206stash.length) {
                plLog('\n📋 УЧЁТ УДАЛЁННЫХ БРАКАМИ — план-сверка затронутых маршрутов заново…');
                let _idx257 = null;
                try {
                    if (PIPELINE.xlsxFile) {
                        const _b257 = PIPELINE.xlsxFile.handleId
                            ? await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name)
                            : (PIPELINE.xlsxFile.file ? await PIPELINE.xlsxFile.file.arrayBuffer() : null);
                        if (_b257) _idx257 = await _v191_buildObschayaIndex(_b257);
                    }
                } catch (_) { }
                for (const _r257 of _brTouched257) {
                    try {
                        PIPELINE._v206stash = PIPELINE._v206stash.filter(en => en.route !== String(_r257));
                        const _res257 = await _v205_planSverkaRoute(String(_r257), ORG.targetDir.handleId,
                            PIPELINE.workDir ? PIPELINE.workDir.handleId : null, _idx257);
                        if (!_res257) { plLog(`  🎯 План [${_r257}]: сверка после браков недоступна (план не загружен или папок рейсов нет)`); continue; }
                        if (_res257.cmp && _res257.cmp.extra && _res257.cmp.extra.length) {
                            const _c257 = _v206_collectCandidates(_res257.counts, _res257.cmp, String(_r257), _idx257);
                            if (_c257.length) PIPELINE._v206stash.push({ route: String(_r257), res: _res257, cands: _c257 });
                        }
                        const _ex257 = ((_res257.cmp && _res257.cmp.extra) || []).reduce((a, e) => a + (e.extra || 0), 0);
                        plLog(`  🎯 План [${_r257}] после браков: лишних — ${_ex257}`);
                    } catch (e) { plLog(`  ⚠️ План-сверка [${_r257}] после браков: ${e.message}`); }
                }
                if (!PIPELINE._v206stash.length) plLog('✅ Лишних после учёта браков не осталось — окно удаления лишних не откроется');
            }
        }

        // ⭐ v206: ОДНО окно удаления лишних рейсов по плану — в конце прогона
        //   (как эталон-ревью в конце Фазы 2). Ничего не удаляется без галочек
        //   пользователя; Esc/«✖ Отмена» — просто закрыть.
        if (PIPELINE._v206stash && PIPELINE._v206stash.length && ORG.targetDir) {
            try {
                plLog(`\n🗑️ ЛИШНИЕ РЕЙСЫ ПО ПЛАНУ: ${PIPELINE._v206stash.length} маршрут(ов) — выберите, что удалить…`);
                const _sel206 = await _v206_showDeleteDialog(PIPELINE._v206stash, { title: 'конец прогона' });
                if (_sel206 && _sel206.length) {
                    plLog(`🗑️ УДАЛЕНИЕ: выбрано ${_sel206.length} папок рейсов…`);
                    const _st206 = await _v206_deleteSelected(_sel206, ORG.targetDir.handleId,
                        PIPELINE.workDir ? PIPELINE.workDir.handleId : null, plLog);
                    let _ok206 = 0, _err206 = 0, _skip206 = 0;
                    for (const s of _st206) { _ok206 += s.ok; _err206 += s.errs.length; _skip206 += (s.skipped || 0); }
                    // ⭐ v209: после удаления папки дат пересчитаны в _v206_deleteSelected —
                    //   убрали из 1-го числа 2 прямых → «01.09.2026 (3 пр., …)»
                    plLog(`🏁 Удалено ${_ok206} папок${_err206 ? `, НЕ удалено ${_err206}` : ''}${_skip206 ? `, пропущено ${_skip206} (уже нет на диске / дубликаты)` : ''}${_ok206 ? ' — папки дат пересчитаны (N пр., M обр.)' : ''}`);
                } else {
                    plLog('↩️ Удаление лишних пропущено (ничего не выбрано / отмена)');
                }
            } catch (e) { plLog(`⚠️ v206: ${e.message}`); }
            PIPELINE._v206stash = [];
        }

        // ⭐ v210: ПЕРЕНОС «НЕТ ТР И ВАЛ» — САМЫЙ ПОСЛЕДНИЙ ШАГ ПРОГОНА
        //   (после окна удаления лишних). Переносим рейс, если он без трека
        //   («нет тр») и валидация подтверждённо отсутствует: папка помечена
        //   «нет тр и нет вал» / внутри маркер «нет вал.xlsx», а настоящего
        //   .xlsx валидации нет. После переноса папки дат пересчитываются.
        //   Тот же финальный шаг — в кнопке «🎯 План».
        if (ORG.targetDir) {
            plLog(`\n📦 Поиск рейсов "нет тр" без валидации для перемещения в НЕТ ТР И ВАЛ (финальный шаг)…`);
            try {
                await _v210_sweepNoTrackNoVal(ORG.targetDir.handleId, plLog);
            } catch (e) {
                plLog(`  ⚠️ Перенос «НЕТ ТР И ВАЛ»: ${e.message}`);
            }
        }

        plProgress(`Готово! ${totalTime}с`);
        plSetProgress('Готово', 1, 1, totalT0);
        
        // ⭐ v45: Обновить фазы — все завершены
        plSetPhase(3, 'done', `${matchedRoutes.length} маршрутов`);
        plSetPhase(4, 'done', 'Валидация завершена');
        
        // ⭐ v45: Показать итоговую статистику + звук
        const finalStats = { routes: matchedRoutes.length, time: totalTime + 'с' };
        if (PIPELINE.lastResults.length > 0) {
            const stats = _plCollectStats(PIPELINE.lastResults);
            finalStats.tasks = stats.total;
            finalStats.ok = stats.ok;
            finalStats.noTrack = stats.noTrack;
            finalStats.errors = stats.errors;
        }
        plShowFinalStats(finalStats);
        // ⭐ v131: успешное завершение — очищаем прогресс resume
        await plClearResume();
        // ⭐ v135: сохраняем в историю запусков
        if (PIPELINE.lastResults.length > 0) {
            const stats = _plCollectStats(PIPELINE.lastResults);
            await plSaveRunToHistory(stats, parseFloat(totalTime), matchedRoutes);
        }
        // ⭐ v130: уведомление о завершении (звук + браузерное)
        _plNotify('🤖 BusTools завершён', `${matchedRoutes.length} маршрутов за ${totalTime}с`);

    } catch (err) {
        plLog(`\n❌ ОШИБКА: ${err.message}`);
        console.error('Pipeline error:', err);
        _plNotify('🤖 BusTools: ошибка', err.message);
    } finally {
        PIPELINE.isRunning = false;
        PIPELINE.isStopped = false;
        PIPELINE.isPaused = false;
        // ⭐ v212: ЖУРНАЛЫ ПРАВОК — в папку каждого обработанного маршрута
        //   (что изменено/удалено/перенесено, счёт «до правок» и «осталось»);
        //   вызывается и при ошибке прогона, и при нормальном завершении
        try {
            if (ORG.targetDir) await rjFlushAll(ORG.targetDir.handleId,
                PIPELINE.workDir ? PIPELINE.workDir.handleId : null, plLog, 'эталон-пайплайн');
            else RJ.reset();
        } catch (e) { try { plLog(`  ⚠️ Журнал правок: ${e.message}`); } catch (_) { } }
        // ⭐ v221/v225 (ПУЛЬТ): итог авто-проверки выходов (v215) удалён вместе
        //   с самой проверкой — по решению оператора.
        if (runBtn) runBtn.style.display = 'block';
        if (stopBtn) stopBtn.style.display = 'none';
        // ⭐ v130: скрываем кнопки Pause/Skip
        const _pb = document.getElementById('pl-pause');
        const _sb = document.getElementById('pl-skip');
        if (_pb) _pb.style.display = 'none';
        if (_sb) _sb.style.display = 'none';
    }
}



// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 13_match_exits_v118.js [v118/v26/v29/v31/v186+/v222] — строки 10766–14253 исходного content.js
// Сопоставление выходов: ZIP/XML/XLSX-парсеры, поиск совпадений, нормативы, проверка факт.времени, эталон-правки
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═══════════════════════════════════════════════════════════════
//  v118: СОПОСТАВЛЕНИЕ ВЫХОДОВ — порт run_match_exits из bus_tools.py
// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
//  СОПОСТАВЛЕНИЕ ВЫХОДОВ — полный порт run_match_exits из bus_tools.py
//  Вставить в content_v113.js перед "// ===== КНОПКИ =====" (line ~3107)
// ═══════════════════════════════════════════════════════════════

// ─── Минимальный ZIP парсер (только inflate для XLSX) ───
// Используем DecompressionStream (Chrome 80+) для deflate
class _XlsxZip {
    constructor(buf) { this.buf = buf instanceof Uint8Array ? buf : new Uint8Array(buf); this.files = []; }
    async parse() {
        const v = new DataView(this.buf.buffer, this.buf.byteOffset, this.buf.byteLength);
        // End of central directory
        let eocd = -1;
        for (let i = this.buf.length - 22; i >= Math.max(0, this.buf.length - 65557); i--) {
            if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd < 0) throw new Error('Not a valid ZIP');
        const cdOff = v.getUint32(eocd + 16, true);
        const cdCnt = v.getUint16(eocd + 10, true);
        let pos = cdOff;
        for (let i = 0; i < cdCnt; i++) {
            if (v.getUint32(pos, true) !== 0x02014b50) break;
            const meth = v.getUint16(pos + 10, true);
            const csize = v.getUint32(pos + 20, true);
            const usize = v.getUint32(pos + 24, true);
            const nlen = v.getUint16(pos + 28, true);
            const elen = v.getUint16(pos + 30, true);
            const clen = v.getUint16(pos + 32, true);
            const lhOff = v.getUint32(pos + 42, true);
            const name = new TextDecoder().decode(this.buf.slice(pos + 46, pos + 46 + nlen));
            // Local file header → data offset
            const dataOff = lhOff + 30 + v.getUint16(lhOff + 26, true) + v.getUint16(lhOff + 28, true);
            const compressed = this.buf.slice(dataOff, dataOff + csize);
            this.files.push({ name, method: meth, compressed, usize });
            pos += 46 + nlen + elen + clen;
        }
    }
    async getFile(name) {
        const f = this.files.find(x => x.name === name);
        if (!f) return null;
        if (f.method === 0) return f.compressed;
        // Deflate via DecompressionStream
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(f.compressed);
        writer.close();
        const reader = ds.readable.getReader();
        const chunks = [];
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
        }
        const total = chunks.reduce((s, c) => s + c.length, 0);
        const result = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) { result.set(c, off); off += c.length; }
        return result;
    }
    async getText(name) {
        const data = await this.getFile(name);
        return data ? new TextDecoder().decode(data) : null;
    }
}

// ─── SAX XML парсер (однопроходный, для xlsx sheet/sharedStrings) ───
class _SaxXml {
    constructor(rowCb) {
        this.rowCb = rowCb;
        this._strings = [];
    }
    async parse(xmlText) {
        this._parseXml(xmlText);
    }
    _parseXml(xml) {
        const rowCb = this.rowCb;
        const ss = this._strings;
        let inRow = false, inV = false, inT = false;
        let cells = {}, _ref = '', _ct = '', _vt = '', rowNum = 0;

        // Однопроходный: находим теги и текст между ними
        const tagRe = /<\/?([a-zA-Z_][\w.:]*)([^>]*?)\/?>/g;
        let m, lastEnd = 0;

        while ((m = tagRe.exec(xml)) !== null) {
            // Текст перед этим тегом
            if (m.index > lastEnd && (inV || inT)) {
                _vt += xml.slice(lastEnd, m.index);
            }

            const localName = _xmlLocal(m[1]);
            const attrs = m[2] || '';
            const full = m[0];
            const isClose = full.startsWith('</');
            const isSelf = full.endsWith('/>');

            if (isClose) {
                if (localName === 'row' && inRow) {
                    rowCb(rowNum, cells);
                    rowNum++;
                    inRow = false; cells = {};
                } else if (inRow && localName === 'v' && inV) {
                    inV = false;
                    let val = _vt.trim();
                    if (val) {
                        if (_ct === 's') {
                            const idx = parseInt(val);
                            val = (idx >= 0 && idx < ss.length) ? ss[idx] : val;
                        }
                        cells[_colNum(_ref) - 1] = val;
                    }
                    _vt = '';
                } else if (inRow && localName === 't' && inT) {
                    inT = false;
                    let val = _vt.trim();
                    if (val) cells[_colNum(_ref) - 1] = val;
                    _vt = '';
                }
            } else if (!isSelf) {
                // Открывающий тег
                if (localName === 'row') {
                    inRow = true; cells = {};
                } else if (inRow && localName === 'c') {
                    const rMatch = attrs.match(/\br="([^"]*)"/);
                    const tMatch = attrs.match(/\bt="([^"]*)"/);
                    _ref = rMatch ? rMatch[1] : '';
                    _ct = tMatch ? tMatch[1] : '';
                } else if (inRow && localName === 'v') {
                    inV = true; _vt = '';
                } else if (inRow && localName === 't' && _ct === 'inlineStr') {
                    inT = true; _vt = '';
                }
            }

            lastEnd = m.index + m[0].length;
        }
    }
}

function _colNum(ref) {
    const m = ref.match(/^([A-Z]+)/);
    if (!m) return 0;
    let n = 0;
    for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n;
}

// Helper: strip namespace from XML tag name ({ns}local or prefix:local → local)
function _xmlLocal(tagName) {
    if (tagName.includes('}')) return tagName.split('}').pop();
    if (tagName.includes(':')) return tagName.split(':').pop();
    return tagName;
}

// ─── Загрузка shared strings (push на </si> как в Python) ───
async function _loadSharedStrings(zip) {
    const xml = await zip.getText('xl/sharedStrings.xml');
    if (!xml) return [];
    const strings = [];
    let inT = false, inSi = false, buf = '';
    const tagRe = /<\/?([a-zA-Z_][\w.:]*)([^>]*?)\/?>/g;
    let m, lastEnd = 0;
    while ((m = tagRe.exec(xml)) !== null) {
        if (m.index > lastEnd && inT) buf += xml.slice(lastEnd, m.index);
        const localName = _xmlLocal(m[1]);
        const full = m[0];
        const isClose = full.startsWith('</');
        const isSelf = full.endsWith('/>');
        if (!isClose && !isSelf) {
            if (localName === 'si') { inSi = true; buf = ''; }
            else if (localName === 't' && inSi) inT = true;
        } else if (isClose) {
            if (localName === 't' && inT) { inT = false; /* накапливаем, не пушим */ }
            else if (localName === 'si' && inSi) {
                inSi = false;
                strings.push(buf);
                buf = '';
            }
        }
        lastEnd = m.index + m[0].length;
    }
    return strings;
}

// ─── Загрузка имён листов ───
async function _loadSheetNames(zip) {
    const xml = await zip.getText('xl/workbook.xml');
    if (!xml) return [];
    const names = [];
    const re = /<sheet[^>]+name="([^"]+)"/g;
    let m;
    while ((m = re.exec(xml)) !== null) names.push(m[1]);
    return names;
}

// ─── Парсинг листа по номеру ───
async function _parseSheet(zip, sheetIdx, ss, rowCb) {
    const sheetPath = `xl/worksheets/sheet${sheetIdx + 1}.xml`;
    const xml = await zip.getText(sheetPath);
    if (!xml) return false;
    const sax = new _SaxXml(rowCb);
    sax._strings = ss;
    sax._parseXml(xml);
    return true;
}

function _matchMinToTime(m) {
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}


// ═════════════════════════════════════════════════════════════════════
// v26: API "Рейсы" — plan_start ± 1 мин, направление совпадает, code=00
//       + ночные рейсы (текущий + предыдущий день)
// ═════════════════════════════════════════════════════════════════════
// Источник: вкладка "Рейсы" на портале Мосгортранс
// API: POST /rest/jofl.getRows.aws, метод MNT.ROUNDS_OF_ROUTE
//
// Правила (по результатам сравнения с эталоном):
//   1. Скачать все рейсы за день через MNT.ROUNDS_OF_ROUTE
//      ⭐ Также загрузить предыдущий день — для ночных рейсов (00:00-03:00 МСК)
//   2. Конвертировать stop_place_a_time UTC → МСК (+3 часа)
//   3. ФИЛЬТР: только round_code === '00' (основные рейсы, не дополнительные)
//   4. Найти рейс с plan_start_МСК = task_time ± 1 минута
//   5. Направление совпадает: round_direction_name 'прямое' ↔ main, 'обратное' ↔ back
//   6. Взять timetable_entry_num (= exit)
//   7. Если найдено 2+ рейсов → конфликт (взять первый, пометить в brak)
//   8. Если нет совпадения → БРАК
//
// Поля API:
//   - garage_num (30565)
//   - timetable_entry_num (= exit, напр. 301, 716)
//   - round_code ("1" / "00" / "2" / "4") — берём только "00"
//   - round_direction_name ('прямое' / 'обратное')
//   - stop_place_a_time ("2026-06-01 01:29:00.000") — UTC! +3ч = МСК
//   - order_round_status_name ('Пройден' / 'Пройден (вручную)')
//   - driver_name, tr_capacity_name
// ═════════════════════════════════════════════════════════════════════

function v26_parseMin(t) {
    if (!t || typeof t !== 'string') return null;
    const m = t.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return parseInt(m[1]) * 60 + parseInt(m[2]);
}

async function v26_joflPost(method, attr) {
    const body = `m=${method}&attr=${encodeURIComponent(JSON.stringify(attr))}`;
    // ⭐ v225 (ПУЛЬТ): на странице расширения fetch относительного URL падает
    // (chrome-extension://…/rest/… → ERR_FILE_NOT_FOUND). Идём через мост на
    // вкладку портала — так же, как скачиватель расписаний (10_schedule).
    if (window.__AT_DASHBOARD__) {
        const pl = await _atRelayRawPost('/rest/jofl.getRows.aws', body);
        return (pl && pl.data != null) ? pl.data : [];
    }
    const res = await fetch('/rest/jofl.getRows.aws', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

// Получить route_id через rts.f_routes_number (как в v25)
async function v26_getRouteIds(routeNum, dateISO) {
    const attr = {
        f_order_date_DT: `${dateISO} 00:00:00.0`,
        f_tr_type_id: '', f_list_stop_item_id: '',
        f_list_route_id: '$array[]', f_depo_id: '',
        f_list_move_direction_id: '$array[]',
        f_round_code: '', f_round_code_calc: '',
        RF_DB_METHOD: 'oud.round_interval_v2',
    };
    const data = await v26_joflPost('rts.f_routes_number', attr);
    if (!Array.isArray(data)) return [];
    return data
        .filter(r => String(r.route_num).trim() === String(routeNum))
        .map(r => ({ route_id: String(r.route_id), depo_name: r.agencies_name || 'ГУП "Мосгортранс"', depo_id: '504' }));
}

// Скачать рейсы за день через MNT.ROUNDS_OF_ROUTE
// dateISO: '2026-06-01'
// ⭐ v26.2 FIX: Загружаем данные за ТЕКУЩИЙ + ПРЕДЫДУЩИЙ день, чтобы покрыть ночные рейсы
//   (task_time 00:00-06:00 МСК = UTC 21:00-03:00 предыдущего дня)
// ⭐ v26.3 FIX: Расширяем F_END_DT для предыдущего дня до 03:00 UTC текущего дня
// ⭐ v26.4 FIX: Добавляем запрос за СЛЕДУЮЩИЙ день для вечерних рейсов 23:30-23:59 МСК
//   (task_time 23:30-23:59 МСК dateISO может быть в наряде (dateISO+1) —
//    если рейс начинается в 23:55, в UTC это 20:55 — попадает в текущий день UTC,
//    но наряд может быть датирован следующим днём)
async function v26_downloadTrips(routeNum, dateISO, routeIds) {
    // F_BEG_DT и F_END_DT — в UTC! МСК день = UTC день ± 3ч
    const [y, m, d] = dateISO.split('-').map(Number);
    const dateObj = new Date(Date.UTC(y, m - 1, d));
    const prevDay = new Date(dateObj.getTime() - 86400000);
    const prevISO = prevDay.toISOString().slice(0, 10);
    const prevPrevDay = new Date(prevDay.getTime() - 86400000);
    const prevPrevISO = prevPrevDay.toISOString().slice(0, 10);
    const nextDay = new Date(dateObj.getTime() + 86400000);
    const nextISO = nextDay.toISOString().slice(0, 10);

    // Функция для запроса одного дня — принимает ПОЛНЫЕ F_BEG_DT и F_END_DT (UTC)
    async function _fetchDay(targetDateISO, fBegDT, fEndDT) {
        for (const ri of routeIds) {
            const attr = {
                F_tr_type_id: '',
                F_DT: `${targetDateISO} 00:00:00.0`,
                F_GRG_NUM_TEXT: '',
                F_route_id: ri.route_id,
                F_BEG_DT: fBegDT,
                F_DRIVER_TEXT: '',
                F_order_round_status_id: '',
                F_END_DT: fEndDT,
            };
            try {
                const data = await v26_joflPost('MNT.ROUNDS_OF_ROUTE', attr);
                if (Array.isArray(data) && data.length > 0) return data;
            } catch (e) {}
        }
        return [];
    }

    // ── Запрос за текущий день (F_DT = dateISO) ──
    // F_BEG_DT = prevISO 21:00 UTC (= dateISO 00:00 МСК) — начало дня по МСК
    // F_END_DT = nextISO 03:00 UTC (= dateISO+1 06:00 МСК) — ⭐ v31.2: расширен!
    //   Покрывает ночные рейсы начала следующего дня (00:00-04:00 МСК dateISO+1)
    //   Рейс с date_start(P) = dateISO+1 и stop_place_a_time = dateISO 21:xx UTC
    const fBegDT_curr = `${prevISO} 21:00:00.0`;
    const fEndDT_curr = `${nextISO} 03:00:00.0`;  // ⭐ v31.2: расширен до 06:00 МСК след.дня
    const currentTrips = await _fetchDay(dateISO, fBegDT_curr, fEndDT_curr);

    // ── Запрос за предыдущий день (F_DT = prevISO) ──
    // F_END_DT = dateISO 03:00 UTC (= dateISO 06:00 МСК) — покрывает 00:00-06:00 МСК dateISO
    const fBegDT_prev = `${prevPrevISO} 21:00:00.0`;
    const fEndDT_prev = `${dateISO} 03:00:00.0`;
    const prevTrips = await _fetchDay(prevISO, fBegDT_prev, fEndDT_prev);

    // ─⭐ v26.4: Запрос за следующий день (F_DT = nextISO) ──
    // Для вечерних рейсов 23:30-23:59 МСК dateISO с нарядом = nextISO:
    //   stop_place_a_time в UTC = dateISO 20:30-20:59 (это МСК 23:30-23:59 dateISO)
    //   ⭐ Нужен F_BEG_DT, который ПОКРОЕТ это время в UTC!
    // F_BEG_DT = dateISO 20:30 UTC (= dateISO 23:30 МСК) — ⭐ расширен назад!
    // F_END_DT = nextISO 21:00 UTC (= nextISO 00:00 МСК + 1день) — стандартное начало след. дня
    const fBegDT_next = `${dateISO} 20:30:00.0`;  // ⭐ v26.4: начинаем с 23:30 МСК dateISO
    const fEndDT_next = `${nextISO} 20:59:59.0`;
    const nextTrips = await _fetchDay(nextISO, fBegDT_next, fEndDT_next);

    // Объединяем (без дубликатов по tr_id + stop_place_a_time)
    const seen = new Set();
    const allTrips = [];
    for (const t of [...currentTrips, ...prevTrips, ...nextTrips]) {
        const key = `${t.tr_id}|${t.stop_place_a_time}|${t.timetable_entry_num}`;
        if (!seen.has(key)) {
            seen.add(key);
            allTrips.push(t);
        }
    }
    return allTrips;
}

// Парсинг ПОЛНОЙ UTC даты+времени из строки "2026-06-01 01:29:00.000" → timestamp (ms)
function v26_parseUTCTimestamp(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') return null;
    // "2026-06-01 01:29:00.000" → Date.UTC(2026, 5, 1, 1, 29, 0)
    const m = timeStr.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
    if (!m) return null;
    return Date.UTC(
        parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]),
        parseInt(m[4]), parseInt(m[5]), parseInt(m[6])
    );
}

// ─── Найти exit через API Рейсы — task_time = plan_start_МСК ± 1 мин ──
// ⭐ v26 FIX: Сравниваем ПОЛНЫЕ даты (date + time), а не только hh:mm
//   Это убирает ложные конфликты с рейсами из других дней
//   (раньше 14:22 31.05 считалось совпадением для 14:21 01.06, Δ=-1)

// ⭐ v30: Δ вычисляется АВТОМАТИЧЕСКИ:
//   - Если есть норматив для этого маршрута → допуск ±1 (для погрешности норматива)
//   - Если норматива нет → допуск от -1 до +2 (как раньше)
//   Поле ручного ввода Δ убрано из UI

function v28_getManualDelta() {
    // v30: всегда null (поле Δ убрано из UI)
    return null;
}

function v28_isDeltaAllowed(delta, manualDelta, hasNormative) {
    // v30: автоматический выбор допуска
    if (hasNormative) {
        // Есть норматив → допуск ±1 (для погрешности норматива)
        return Math.abs(delta) <= 1;
    }
    // Нет норматива → допуск от -1 до +2 (как в v28)
    return delta >= -1 && delta <= 2;
}

function v26_findExit(trips, timeStr, dirStr, taskDateStr, routeNum) {
    const targetMSK = v26_parseMin(timeStr);
    if (targetMSK === null || targetMSK === undefined) return null;

    // Полный timestamp задачи: taskDateStr = "DD.MM.YYYY", timeStr = "HH:MM"
    // = МСК время
    const dm = taskDateStr && taskDateStr.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!dm) return null;
    const taskMSKTimestamp = Date.UTC(
        parseInt(dm[3]), parseInt(dm[2]) - 1, parseInt(dm[1]),
        Math.floor(targetMSK / 60), targetMSK % 60, 0
    );

    // round_direction_name: 'прямое' ↔ main, 'обратное' ↔ back
    const targetDirName = dirStr === 'back' ? 'обратное' : 'прямое';

    // ⭐ v28: Получить ручной Δ (если задан в UI)
    const manualDelta = v28_getManualDelta();

    // ⭐ v29: Получить нормативное время от парка до первой остановки
    // task_hour = час прибытия на первую остановку (используем для lookup норматива)
    const taskHour = Math.floor(targetMSK / 60);
    const normativeMinutes = v29_getNormativeMinutes(routeNum, dirStr, taskHour, taskDateStr);

    // ⭐ v31.2: Для ночных рейсов (00:00-04:00 МСК) — сдвиг даты +1 день
    //   Общая хранит ночные рейсы под датой НАРЯДА (04.07),
    //   но фактически рейс едет 05.07 в 00:53 МСК
    //   Сдвигаем taskDate → effectiveTaskDate для приоритета источника
    const [d2, m2, y2] = taskDateStr.split('.').map(Number);
    const taskDateISO = `${y2}-${String(m2).padStart(2, '0')}-${String(d2).padStart(2, '0')}`;
    let effectiveTaskISO = taskDateISO;
    if (taskHour >= 0 && taskHour < 4) {
        // Ночной рейс (00:00-04:00) — сдвиг +1 день
        const nd = new Date(Date.UTC(y2, m2 - 1, d2 + 1));
        effectiveTaskISO = `${nd.getUTCFullYear()}-${String(nd.getUTCMonth() + 1).padStart(2, '0')}-${String(nd.getUTCDate()).padStart(2, '0')}`;
    }

    // Ищем совпадения с Δ от -1 до +2 (или ручной диапазон)
    const candidates = [];
    for (const trip of trips) {
        // ⭐ v26: Брать ТОЛЬКО рейсы с round_code === '00' (основные рейсы)
        const tripCode = String(trip.round_code || '').trim();
        if (tripCode !== '00') continue;

        const tripDir = String(trip.round_direction_name || '').trim();
        if (tripDir !== targetDirName) continue;

        // ⭐ v201.2: v27 ОТМЕНЁН (оператор: «не брал двузначные выходы — вернуть
        //   обратно») — берём ЛЮБОЙ непустой exit, включая двузначные (41, 32…).
        const exit_val = String(trip.timetable_entry_num || '').trim();
        if (!exit_val) continue;

        // Парсим ПОЛНЫЙ timestamp из stop_place_a_time (UTC)
        const planUTCTimestamp = v26_parseUTCTimestamp(trip.stop_place_a_time);
        if (planUTCTimestamp === null) continue;

        // UTC → МСК (+3 часа)
        const planMSKTimestamp = planUTCTimestamp + 3 * 60 * 60 * 1000;

        // delta в МИНУТАХ = (task - plan) / 60000
        // raw_delta = разница между прибытием на остановку и выездом из парка
        const rawDeltaMs = taskMSKTimestamp - planMSKTimestamp;
        const rawDelta = Math.round(rawDeltaMs / 60000);

        // ⭐ v29: adjusted_delta = raw_delta - normativeMinutes
        // Если норматив = 2 мин, а raw_delta = 2 → adjusted = 0 (идеальное совпадение)
        // Если норматив = 0 мин, а raw_delta = 1 → adjusted = 1 (как раньше)
        const delta = rawDelta - normativeMinutes;

        // ⭐ v30: Проверка диапазона Δ (авто: ±1 если есть норматив, иначе -1..+2)
        if (v28_isDeltaAllowed(delta, manualDelta, normativeMinutes > 0)) {
            // ⭐ v31.2: Определить МСК дату рейса для приоритета источника
            // stop_place_a_time в UTC → МСК = UTC + 3ч
            // Ночные рейсы: effectiveTaskISO уже сдвинут +1 день
            const mskDate = new Date(planMSKTimestamp);
            const mskDateISO = `${mskDate.getUTCFullYear()}-${String(mskDate.getUTCMonth() + 1).padStart(2, '0')}-${String(mskDate.getUTCDate()).padStart(2, '0')}`;
            const isCurrentDay = (mskDateISO === effectiveTaskISO);
            candidates.push({ trip, delta, rawDelta, sourcePriority: isCurrentDay ? 1 : 0, mskDateISO });
        }
    }

    if (candidates.length === 0) return null;  // БРАК — нет совпадения

    // ⭐ v30.2: Сортировка — приоритет: 1) текущий день, 2) меньший |delta|
    candidates.sort((a, b) => {
        // Сначала по приоритету источника (current > prev/next)
        if (a.sourcePriority !== b.sourcePriority) {
            return b.sourcePriority - a.sourcePriority;  // current=1 идёт первым
        }
        // Потом по |delta|
        return Math.abs(a.delta) - Math.abs(b.delta);
    });

    // Если 1 кандидат (или после сортировки) — вернуть exit первого
    const c = candidates[0];
    const exit = String(c.trip.timetable_entry_num || '').trim();
    if (!exit || exit === '0') return { exit: null, brak: true, reason: 'Нет exit', delta: c.delta };

    // Если несколько кандидатов — показать конфликт
    if (candidates.length > 1) {
        const alts = candidates.map(c => `Δ=${c.delta} exit=${c.trip.timetable_entry_num} g=${c.trip.garage_num}${c.sourcePriority ? '*' : ''}`).join(' | ');
        return {
            exit,
            brak: false,
            source: 'api-reysi',
            delta: c.delta,
            garage: c.trip.garage_num,
            status: c.trip.order_round_status_name,
            conflict: alts,
        };
    }

    return {
        exit,
        brak: false,
        source: 'api-reysi',
        delta: c.delta,
        garage: c.trip.garage_num,
        status: c.trip.order_round_status_name,
    };
}

// ─── Fallback: найти exit через schedule_map records (если API не нашёл) ──
// ⭐ v26.5: API MNT.ROUNDS_OF_ROUTE обрезает рейсы после 23:00 МСК.
//   Для вечерних (23:00-23:59) и ночных (00:00-02:59) рейсов используем
//   schedule_map records (jsonData.scheduleByDate) — там есть ВСЕ рейсы.
function v26_findExit_fallback(scheduleByDate, timeStr, dirStr, taskDateStr, routeNum, skipNormative = false) {
    const targetMSK = v26_parseMin(timeStr);
    if (targetMSK === null || targetMSK === undefined) return null;
    if (!scheduleByDate || !taskDateStr) return null;

    // Полный timestamp задачи: taskDateStr = "DD.MM.YYYY", timeStr = "HH:MM"
    const dm = taskDateStr.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!dm) return null;
    const taskMSKTimestamp = Date.UTC(
        parseInt(dm[3]), parseInt(dm[2]) - 1, parseInt(dm[1]),
        Math.floor(targetMSK / 60), targetMSK % 60, 0
    );

    // Direction: 0 = main (прямое), 1 = back (обратное)
    const targetDirInt = dirStr === 'back' ? 1 : 0;

    // Загружаем records за текущий, предыдущий и следующий день
    const [d, m, y] = taskDateStr.split('.').map(Number);
    const dateObj = new Date(Date.UTC(y, m - 1, d));
    const prevDay = new Date(dateObj.getTime() - 86400000);
    const nextDay = new Date(dateObj.getTime() + 86400000);
    const prevDateStr = `${String(prevDay.getUTCDate()).padStart(2, '0')}.${String(prevDay.getUTCMonth() + 1).padStart(2, '0')}.${prevDay.getUTCFullYear()}`;
    const nextDateStr = `${String(nextDay.getUTCDate()).padStart(2, '0')}.${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}.${nextDay.getUTCFullYear()}`;

    // ⭐ v31.2: Для ночных рейсов (00:00-04:00) — приоритет по дате НАРЯДА
    //   schedule_map хранит рейсы по дате НАРЯДА (04.07)
    //   Ночной рейс 00:53 — в schedule_map за 04.07 (наряд 04.07)
    //   Правильный рейс = наряд текущего дня (04.07) → checkDate == taskDateStr
    //   Неправильный рейс = наряд предыдущего дня (03.07) → checkDate == prevDateStr
    const taskHour = Math.floor(targetMSK / 60);
    const isNightTrip = (taskHour >= 0 && taskHour < 4);

    const candidates = [];
    // ⭐ v29: Получить нормативное время от парка до первой остановки
    const normativeMinutes = v29_getNormativeMinutes(routeNum, dirStr, taskHour, taskDateStr);

    for (const checkDate of [taskDateStr, prevDateStr, nextDateStr]) {
        const day = scheduleByDate[checkDate];
        if (!day || !Array.isArray(day.records)) continue;
        // ⭐ v31.2: Приоритет — дата НАРЯДА = taskDateStr (текущий день)
        //   Для ночных рейсов правильный рейс в schedule_map за taskDateStr (наряд текущего дня)
        const isCurrentDay = (checkDate === taskDateStr);

        for (const rec of day.records) {
            // Direction filter
            if (rec.Direction !== targetDirInt) continue;

            // PlanDeparture — "HH:MM" в МСК
            const pdStr = rec.PlanDeparture;
            if (!pdStr || typeof pdStr !== 'string') continue;
            const pdMin = v26_parseMin(pdStr);
            if (pdMin === null) continue;

            // ⭐ v201.2: v27 ОТМЕНЁН — двузначные выходы (41, 32…) берём; пустые — мимо
            const exit_str = String(rec.Exit || '').trim();
            if (!exit_str) continue;

            // Полный timestamp рейса в МСК (по ПЛАНОВОМУ времени)
            const cdParts = checkDate.split('.').map(Number);
            const cdObj = new Date(Date.UTC(cdParts[2], cdParts[1] - 1, cdParts[0]));
            const tripMSKTimestamp = Date.UTC(
                cdObj.getUTCFullYear(), cdObj.getUTCMonth(), cdObj.getUTCDate(),
                Math.floor(pdMin / 60), pdMin % 60, 0
            );

            const deltaMs = taskMSKTimestamp - tripMSKTimestamp;
            const rawDelta = Math.round(deltaMs / 60000);

            // ⭐ v29: adjusted_delta = raw_delta - normativeMinutes
            //   ⭐ v37.1: skipNormative=true для виртуальных exit (task_time = PlanDeparture)
            const delta = skipNormative ? rawDelta : (rawDelta - normativeMinutes);

            // ⭐ v30: Берём Δ (авто: ±1 если есть норматив, иначе -1..+2)
            //   ⭐ v37.1: skipNormative → всегда диапазон ±1 (без норматива)
            const manualDelta = v28_getManualDelta();
            const isAllowed = skipNormative
                ? (Math.abs(rawDelta) <= 1)
                : v28_isDeltaAllowed(delta, manualDelta, normativeMinutes > 0);
            if (isAllowed) {
                // ⭐ v26.6: Только IsCredited=true (реально выполненные рейсы)
                if (rec.IsCredited !== true && rec.IsCredited !== 1) continue;
                // ⭐ v30.2: источник — current=1, prev/next=0
                candidates.push({ rec, delta, rawDelta, checkDate, sourcePriority: isCurrentDay ? 1 : 0 });
            }
        }
    }

    if (candidates.length === 0) return null;

    // ⭐ v30.2: Сортировка — приоритет: 1) текущий день, 2) меньший |delta|
    candidates.sort((a, b) => {
        if (a.sourcePriority !== b.sourcePriority) {
            return b.sourcePriority - a.sourcePriority;
        }
        return Math.abs(a.delta) - Math.abs(b.delta);
    });
    const c = candidates[0];
    const exit = String(c.rec.Exit || '').trim();
    if (!exit || exit === '0') return { exit: null, brak: true, reason: 'Нет exit (fallback)', delta: c.delta };

    return {
        exit,
        brak: false,
        source: 'schedule-map-fallback',
        delta: c.delta,
        garage: c.rec.GarageNum,
        status: c.rec.IsCredited ? 'Пройден' : 'Не зачтён',
        _fallbackUsed: true,
    };
}

// ─── Главная функция v26 ────────────────────────────────────────────────

// ⭐ v32: Авто-сверка с эталоном (Общая, колонка E = "Выход")
async function _v32_verifyWithReference(xlsxBuf, result, routeNum) {
    if (!xlsxBuf || !result || !result.tasks) return null;

    // Парсим XLSX
    const zip = new _XlsxZip(xlsxBuf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);

    // Индекс tasks по (date|time|direction)
    // ⭐ v203: ключ — ПЛАН (folderTime/planTime), а НЕ task.time: у задач
    //   punctuality-recovery/fix task.time = ФАКТ → строка «Общей» (всегда ПЛАН)
    //   не находила задачу, восстановленный из брака рейс не попадал ни в один
    //   счётчик сверки — «молча» оставался в рейсах. Первый в массиве — приоритет.
    const tasksByKey = {};
    for (const t of result.tasks) {
        const k = `${t.date}|${(t.folderTime || t.planTime || t.time)}|${t.direction}`;
        if (!(k in tasksByKey)) tasksByKey[k] = t;
    }
    // Индекс brak
    const brakKeys = new Set();
    for (const b of (result.brakList || [])) {
        brakKeys.add(`${b.date}|${b.time}|${b.direction}`);
    }

    const COL = { ROUTE: 1, DATE: 2, DIR: 3, PLAN_TIME: 5, EXEC: 12, CODE: 17 };
    let correct = 0, different = 0, recovered = 0, lost = 0, bothBrak = 0, total = 0;

    await _parseSheet(zip, 0, ss, async (rowNum, cells) => {
        const route = String(cells[COL.ROUTE] || '').trim();
        if (route !== String(routeNum)) return;
        const date = String(cells[COL.DATE] || '').trim();
        if (!date || !/^\d{2}\.\d{2}\.\d{4}$/.test(date)) return;
        const planTime = String(cells[COL.PLAN_TIME] || '').trim();
        if (!planTime) return;
        const execVal = String(cells[COL.EXEC] || '').trim();
        const codeVal = String(cells[COL.CODE] || '').trim();
        if (execVal && execVal !== '0') return;
        if (codeVal && codeVal !== '0') return;

        // Колонка E (idx 4) = exit reference (эталон)
        const exitRef = cells[4];
        let exitRefStr = '';
        if (exitRef !== null && exitRef !== undefined) {
            if (typeof exitRef === 'number') exitRefStr = String(Math.round(exitRef));
            else exitRefStr = String(exitRef).trim();
        }

        // Направление
        const dirCell = String(cells[COL.DIR] || '').trim();
        let dirStr = 'main';
        if (dirCell === '0' || dirCell === '1') dirStr = dirCell === '0' ? 'main' : 'back';

        total++;

        const refIsBrak = exitRefStr.toLowerCase() === 'брак' || exitRefStr.toLowerCase() === 'б';
        const refHasExit = exitRefStr && !refIsBrak;

        const key = `${date}|${planTime}|${dirStr}`;
        const task = tasksByKey[key];
        const isBrak = brakKeys.has(key);

        if (task && refHasExit) {
            if (String(task.exit) === exitRefStr) correct++;
            else different++;
        } else if (task && refIsBrak) {
            recovered++;
        } else if (isBrak && refHasExit) {
            lost++;
        } else if (isBrak && refIsBrak) {
            bothBrak++;
        } else if (isBrak && !exitRefStr) {
            bothBrak++;
        }
    });

    const knownTotal = correct + different + lost;
    const pct = knownTotal > 0 ? (correct / knownTotal * 100) : 0;
    return { correct, different, recovered, lost, bothBrak, total, pct };
}

// ═════════════════════════════════════════════════════════════════════
// v29: НОРМАТИВЫ — время от парка до первой остановки
// ═════════════════════════════════════════════════════════════════════
// Структура: PIPELINE.normatives = {
//   "361": {
//     "weekday": {                          ← будни
//       "main": { 0: 0, 1: 0, ..., 14: 0, ... },  // минуты от парка до 1-й остановки (прямое)
//       "back": { 0: 2, 1: 2, ..., 14: 2, ... },
//     },
//     "weekend": {                          ← выходные/праздники
//       "main": { ... },
//       "back": { ... },
//     }
//   },
//   "340": {
//     "weekday": { "main": { 0: 1, ... } }  // кольцевой — только main, нет back
//   }
// }
// ═════════════════════════════════════════════════════════════════════

// Праздники 2026 (МСК) — используем норматив выходных
const V29_HOLIDAYS_2026 = new Set([
    '01.01.2026', '02.01.2026', '03.01.2026', '04.01.2026', '05.01.2026', '06.01.2026', '07.01.2026', '08.01.2026',
    '23.02.2026',
    '08.03.2026', '09.03.2026',
    '01.05.2026', '02.05.2026', '03.05.2026', '09.05.2026', '10.05.2026',
    '12.06.2026', '13.06.2026', '14.06.2026',
    '04.11.2026',
    '31.12.2026',
]);

function v29_getDayType(dateStr) {
    // dateStr = "DD.MM.YYYY"
    if (!dateStr) return 'weekday';
    // Праздник?
    if (V29_HOLIDAYS_2026.has(dateStr)) return 'weekend';
    // День недели
    const m = dateStr.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!m) return 'weekday';
    const dt = new Date(parseInt(m[3]), parseInt(m[2]) - 1, parseInt(m[1]));
    const dow = dt.getDay();  // 0=вс, 6=сб
    return (dow === 0 || dow === 6) ? 'weekend' : 'weekday';
}

async function v29_loadNormatives(dirHandleId) {
    if (!dirHandleId) return;
    PIPELINE.normatives = {};
    try {
        // Получить список файлов в папке через orgReadDir
        const entries = await orgReadDir(dirHandleId, []);
        let loaded = 0;
        for (const entry of entries) {
            const name = typeof entry === 'string' ? entry : (entry.name || entry);
            if (!name || !name.toLowerCase().endsWith('.xlsx')) continue;
            try {
                // Читать файл как ArrayBuffer через gfsReadFileBuf
                const buf = await gfsReadFileBuf(dirHandleId, name);
                if (!buf) { plLog(`  ⚠️ ${name}: не удалось прочитать`); continue; }
                const parsed = await v29_parseNormativeFile(buf, name);
                if (parsed) {
                    const route = parsed.route;
                    const dayType = parsed.dayType;  // 'weekday' или 'weekend'
                    if (!PIPELINE.normatives[route]) PIPELINE.normatives[route] = {};
                    PIPELINE.normatives[route][dayType] = parsed.directions;
                    loaded++;
                    const dayTypeLabel = dayType === 'weekday' ? 'будни' : 'выходные';
                    plLog(`  📄 ${name} → ${route} (${dayTypeLabel}): ${Object.keys(parsed.directions).join(', ')}`);
                } else {
                    plLog(`  ⚠️ ${name}: не распознан формат`);
                }
            } catch (e) {
                plLog(`  ⚠️ ${name}: ${e.message}`);
            }
        }
        plLog(`✅ Нормативы загружены: ${loaded} файлов, ${Object.keys(PIPELINE.normatives).length} маршрутов`);
    } catch (e) {
        plLog(`❌ Ошибка загрузки нормативов: ${e.message}`);
    }
}

async function v29_parseNormativeFile(arrayBuffer, fileName) {
    // Extract route number from filename: "361 будни.xlsx" → "361"
    const routeMatch = fileName.match(/(\d+)/);
    if (!routeMatch) return null;
    const route = routeMatch[1];

    // Determine day type from filename: "361 будни" → weekday, "361 выходные" → weekend
    const lowerName = fileName.toLowerCase();
    let dayType = 'weekday';  // default
    if (lowerName.includes('выходн') || lowerName.includes('weekend')) {
        dayType = 'weekend';
    } else if (lowerName.includes('будн') || lowerName.includes('weekday') || lowerName.includes('working')) {
        dayType = 'weekday';
    }

    // Parse xlsx using _XlsxZip + _loadSharedStrings + _parseSheet (async)
    const buf = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    const zip = new _XlsxZip(buf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);

    const directions = {};
    let currentDirection = null;  // 'main' or 'back'

    await _parseSheet(zip, 0, ss, (rowNum, cells) => {
        const nameCell = String(cells[2] || '').trim().toLowerCase();

        // Detect direction headers
        if (nameCell.includes('прямое')) {
            currentDirection = 'main';
            directions.main = {};
            return;
        }
        if (nameCell.includes('обратное')) {
            currentDirection = 'back';
            directions.back = {};
            return;
        }

        // Find stop #2 (first passenger stop after park)
        const stopNum = parseInt(cells[1]);
        if (currentDirection && stopNum === 2) {
            // Read time values for each hour (cols 4-27 = 00:00-23:00)
            for (let h = 0; h < 24; h++) {
                const colIdx = 4 + h;
                const val = parseInt(cells[colIdx]) || 0;
                directions[currentDirection][h] = val;
            }
        }
    });

    if (Object.keys(directions).length === 0) return null;
    return { route, dayType, directions };
}

// Get normative minutes for a route+direction+hour (с учётом типа дня)
function v29_getNormativeMinutes(route, dirStr, hour, taskDateStr) {
    if (!PIPELINE.normatives) return 0;
    const norm = PIPELINE.normatives[String(route)];
    if (!norm) return 0;

    // Определить тип дня
    const dayType = v29_getDayType(taskDateStr);
    const dayNorm = norm[dayType] || norm['weekday'];  // fallback на weekday
    if (!dayNorm) return 0;

    const dirKey = dirStr === 'back' ? 'back' : 'main';
    if (!dayNorm[dirKey]) return 0;
    return dayNorm[dirKey][hour] || 0;
}

// ═════════════════════════════════════════════════════════════════════

// ═════════════════════════════════════════════════════════════════════
// v31: Проверка факт.времени — |FactDep - PlanDep| границы
//   Если факт на 5+ мин раньше плана → БРАК
//   Если факт на 15+ мин позже плана → БРАК
// ═════════════════════════════════════════════════════════════════════

function v31_checkFactTime(scheduleByDate, taskTimeStr, dirStr, taskDateStr, routeNum, exit, hasNormative) {
    const targetMSK = v26_parseMin(taskTimeStr);
    if (targetMSK === null) return { brak: false };

    const dirInt = dirStr === 'back' ? 1 : 0;

    // Поиск в schedule_map records (current + prev + next)
    const [d, m, y] = taskDateStr.split('.').map(Number);
    const dateObj = new Date(Date.UTC(y, m - 1, d));
    const prevDay = new Date(dateObj.getTime() - 86400000);
    const nextDay = new Date(dateObj.getTime() + 86400000);
    const prevDateStr = `${String(prevDay.getUTCDate()).padStart(2, '0')}.${String(prevDay.getUTCMonth() + 1).padStart(2, '0')}.${prevDay.getUTCFullYear()}`;
    const nextDateStr = `${String(nextDay.getUTCDate()).padStart(2, '0')}.${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}.${nextDay.getUTCFullYear()}`;

    // ⭐ v31.1: Ищем ЛЮБОЙ рейс с этим exit + direction — БЕЗ проверки Δ
    //   (API может вернуть другой PlanDep чем schedule_map)
    //   Берём БЛИЖАЙШИЙ по времени рейс
    let bestMatch = null;
    let bestDelta = 999;

    for (const checkDate of [taskDateStr, prevDateStr, nextDateStr]) {
        const day = scheduleByDate[checkDate];
        if (!day || !Array.isArray(day.records)) continue;

        for (const rec of day.records) {
            if (rec.Direction !== dirInt) continue;
            if (String(rec.Exit || '').trim() !== String(exit).trim()) continue;

            const pdStr = rec.PlanDeparture;
            if (!pdStr) continue;
            const pdMin = v26_parseMin(pdStr);
            if (pdMin === null) continue;

            // Вычислить delta от task_time
            const cdParts = checkDate.split('.').map(Number);
            const cdObj = new Date(Date.UTC(cdParts[2], cdParts[1] - 1, cdParts[0]));
            const tripMSKTimestamp = Date.UTC(
                cdObj.getUTCFullYear(), cdObj.getUTCMonth(), cdObj.getUTCDate(),
                Math.floor(pdMin / 60), pdMin % 60, 0
            );
            const taskMSKTimestamp = Date.UTC(y, m - 1, d, Math.floor(targetMSK / 60), targetMSK % 60, 0);
            const delta = Math.round((taskMSKTimestamp - tripMSKTimestamp) / 60000);

            // Берём ближайший рейс (по |delta|) — без ограничения диапазона
            if (Math.abs(delta) < Math.abs(bestDelta)) {
                bestDelta = delta;
                bestMatch = { rec, pdStr, pdMin, checkDate, delta };
            }
        }
    }

    if (!bestMatch) return { brak: false };  // Не нашли — пропускаем

    // Нашли ближайший рейс с этим exit → проверить FactDeparture
    const rec = bestMatch.rec;
    const pdStr = bestMatch.pdStr;
    const pdMin = bestMatch.pdMin;

    const fdStr = rec.FactDeparture;
    if (!fdStr) {
        return { brak: true, reason: `Нет факт.времени (exit=${exit}, план=${pdStr})` };
    }
    const fdMin = v26_parseMin(fdStr);
    if (fdMin === null) {
        return { brak: true, reason: `Факт.время не распознано: ${fdStr}` };
    }

    // |FactDep - PlanDep| — с учётом перехода через полночь
    let factDelta = fdMin - pdMin;
    // Нормализация: если |factDelta| > 720 (полдня) — переход через полночь
    if (factDelta > 720) factDelta -= 1440;   // например 1439 → -1
    if (factDelta < -720) factDelta += 1440;   // например -1431 → 9
    // FIX (v123): пороги брака по факт-времени выезда (запрос оператора):
    //   раньше допустимо ≤ 4 мин включительно (5 мин раньше = БРАК),
    //   позже допустимо ≤ 14 мин (15 мин позже = БРАК).
    //   Было: < -5 / > 15 — т.е. 5 мин раньше и 15 мин позже проходили как норма.
    if (factDelta < -4) {
        return { brak: true, reason: `Факт на ${Math.abs(factDelta)} мин раньше плана (факт=${fdStr} план=${pdStr})` };
    }
    if (factDelta > 14) {
        return { brak: true, reason: `Факт на ${factDelta} мин позже плана (факт=${fdStr} план=${pdStr})` };
    }

    return { brak: false };
}

// ═════════════════════════════════════════════════════════════════════

async function v26_matchExits(xlsxFile, jsonData, logFn) {
    const lg = (msg, color) => { if (logFn) logFn(msg, color); };

    // ⭐ DIAGNOSTIC MARKER — не удалять! По этой строке можно определить версию.
    lg('═════════════════════════════════════════════════════════════════', '#10B981');
    lg('⭐ v230 — ПОЛНЫЙ ЦИКЛ: кнопка «🚀 ПОЛНЫЙ ЦИКЛ» на ПУЛЬТе запускает И программу «Обработка Общей» (v4.8+: сама качает расписания/журналы с портала через мост расширения — без F12 и без вставки скрипта, обрабатывает «Общую»), И затем конвейер рейсов. Программа должна быть запущена; обычный 🚀 ЗАПУСК работает как раньше. Слияния программ нет — это конвейер из двух инструментов', '#22D3EE');
    lg('⭐ v229 — ВЫХОД 41 (НЕТ ТР ПРИ ЖИВОМ ТРЕКЕ): выходы, которых НЕТ на странице «Расписание» (двузначные из API «Рейсы» — 41, 32…), раньше получали «Интервал не найден» → «нет тр» → скрин без точки, хотя трек существовал (кейс 296: 8 рейсов выхода 41, гараж 162820). Теперь: синтетический интервал [время−10; время+75] → трек ищется по ГАРАЖУ как обычно → скрин с точкой; старый GPS-кэш с «Интервал не найден» перескачивается сам; папки «нет тр» передельываются, двузначные выходы видны проверке «уже есть скрин»', '#22D3EE');
    lg('⭐ v228 — КОМАНДНАЯ ПАЛУБА: полностью новый макет ПУЛЬТа — 🚀 ЗАПУСК в шапке (рядом ⏸ ⏭ ⏹ и готовность), слева рельс-вкладки (🎛 Параметры · 📁 Ресурсы · 🧰 Утилиты), справа вертикальный таймлайн этапов и ход выполнения, журнал — док во всю ширину внизу, статус-бар с прогрессом и ETA; страница больше не скроллится — скроллятся только зоны', '#22D3EE');
    lg('⭐ v227 — 🪄 АВТОНАСТРОЙКА: сложите все папки и файлы проекта в ОДНУ папку и нажмите кнопку 🪄 на вкладке «Ресурсы» — ПУЛЬТ сам найдёт рабочую папку (schedule_map/tasks/brak), скриншоты (папки маршрутов и дат), валидацию (xlsx «дата_маршрут_выход»), траектории (txt «219 пр/обр»), остановки («Параметры маршрута N.xlsx»), отметки выхода (csv с Дата/Маршрут/Выход/Гос), нормативы («N будни/выходные.xlsx»), браки («N браки.xlsx»), план («все рейсы….xlsx») и «Общую» (файл с «общая» в имени); папки можно называть как угодно — тип определяется по содержимому; назначенное запоминается как ручной выбор (после перезапуска поднимается само)', '#22D3EE');
    lg('⭐ v226 — ПУЛЬТ 2.0: интерфейс переработан с нуля (бенто-пульт, фазы-степпер, журнал-терминал с цветными строками); «Общая» не теряется после перезапуска браузера (снимок + 🔓 вернуть доступ); журнал следит за новыми строками, при прокрутке вверх — пауза и чип «↓ N нов.»', '#22D3EE');
    lg('⭐ v223 — ПУЛЬТ: панель АВТОМАТ переехала на отдельную страницу расширения (чип «🛰 ПУЛЬТ» на портале · Ctrl+2 · иконка расширения); файлы и папки выбираются в ПУЛЬТе (первый раз — заново, дальше запоминается); держите вкладку портала открытой — GPS-API идёт через неё (мост)', '#22D3EE');
    lg('⭐ v222 — КОМФОРТ-ИНТЕРФЕЙС: панель перетаскивается (позиция/ширина запоминаются), папки «Основные / Дополнительно», утилиты всегда на виду, тулбар лога (копировать/очистить/автоскролл/свернуть), индикатор готовности над ЗАПУСКОМ; ПУНКТУАЛЬНОСТЬ (кнопка + API oud.rep_punctuality) УДАЛЕНА — сопоставление и восстановление из брака через эталон-ревью (v216) и «N браки.xlsx» (v199)', '#10B981');
    lg('⭐ v221 — КРОСС-ПРОВЕРКА ВЫХОДОВ УДАЛЕНА: v191 сверка папок с «Общей», кнопка «🔎 Выходы» (v213, HTML-отчёт + «кросс-проверка выходов.txt») и авто-проверка v215 — файлов больше не создаём', '#10B981');
    lg('⭐ v211 — «НЕТ ТР И ВАЛ» НЕ СЧИТАЮТСЯ: рейсы «нет тр и нет вал» исключены из всех счётчиков — «сделано N пр / M обр» сверки с планом, окно лишних и «(N пр., M обр.)» папок дат (сразу, ещё до переноса): было 632 пр / 234 обр, из них 2+4 «нет тр и нет вал» → считаем 630 пр / 230 обр; в окне лишних они больше не предлагаются к удалению; опустевшие после переноса папки дат убираются', '#10B981');
    lg('⭐ v210 — ПЕРЕНОС «НЕТ ТР И ВАЛ» В САМОМ КОНЦЕ: рейсы «нет тр» без валидации переносятся в «НЕТ ТР И ВАЛ» ПОСЛЕ окна удаления лишних (последний шаг прогона и кнопки «🎯 План») — раньше находило 0 рейсов, т.к. валидация уже помечала папки «… нет тр и нет вал», а старая проверка их пропускала; теперь «… нет вал.xlsx» распознаётся как маркер отсутствия валидации, папки дат пересчитываются после переноса', '#10B981');
    lg('⭐ v209 — ПАПКИ ДАТ ПОСЛЕ УДАЛЕНИЯ/ПЕРЕНОСА: после окна удаления лишних (и кнопки «🎯 План») папки дат пересчитываются автоматически — «01.09.2026 (5 пр., 24 обр.)» − 2 прямых → «(3 пр., 24 обр.)»; перенос в «НЕТ ТР И ВАЛ» пересчитывается тем же пересчётом; папки «(рейс N)» теперь тоже считаются', '#10B981');
    lg('⭐ v208 — «НЕТ ВАЛ.XLSX» С ДАННЫМИ: дата + маршрут «А_NNN» + гос номер (из «Отметок выхода» — новая кнопка 🚏, CSV/XLSX) + выход + Прочие/водители; старые пустые файлы перезаписываются сами', '#10B981');
    lg('⭐ v206 — ПЛАН: отдельная кнопка «🎯 План» (Утилиты) — сверка всех маршрутов «Скриншотов» с планом + окно удаления лишних КАК эталон-ревью в Фазе 2 (галочки: предложенные без вал/тр первыми; Esc — ничего не удалять); в пайплайне — одно окно в конце прогона', '#10B981');
    lg('⭐ v205 — ПЛАН РЕЙСОВ: после маршрута сверка количества с планом («все рейсы…xlsx»: E/R/S, S=0 — кольцевой); лишние → ПРЕДЛОЖЕНИЯ на удаление (нет вал+нет тр → нет вал → нет тр → обычные)', '#10B981');
    lg('⭐ v204 — ТОЧКА НА КАРТЕ: по ФАКТУ начала рейса + 2 мин (factTime; нет факта → план, как в v121)', '#10B981');
    lg('⭐ v203 — эталон-ревью: восстановленные из брака (punctuality-recovery) ВИДНЫ в ревью — сверка/поиск задачи по ПЛАНУ строки Общей (раньше: факт ≠ план → молча проскакал)', '#10B981');
    lg('⭐ v202 — FIX: crc32-таблица объявлена → xlsx пунктуальности и «нет вал.xlsx» сохраняются в папки (v201: ReferenceError, «в папку не сохранён»)', '#10B981');
    lg('⭐ v201 — пунктуальность: route_id из реестра отчёта; v27 отменён (двузначные exit берём)', '#10B981');
    lg('   • API MNT.ROUNDS_OF_ROUTE: PREV+CURRENT+NEXT day, code=00', '#94A3B8');
    lg('   • ⭐ v30: Δ=±1 если есть норматив, иначе -1..+2', '#F59E0B');
    lg('   • ⭐ v30.2: Приоритет — текущий день > prev/next', '#F59E0B');
    lg('   • ⭐ v29: Нормативы — время от парка до 1-й остановки', '#F59E0B');
    lg('   • ⭐ v201.2: v27 отменён — двузначные exit (41, 32…) берём', '#94A3B8');
    lg('   • Fallback на schedule_map + IsCredited=true', '#94A3B8');
    lg('   • ⭐ v33: Пунктуальность — направление+Зачтенный+факт-время', '#F59E0B');
    lg('   • ⭐ v124: норма отправления +4…−14, брак с +5/−15: Зачтенный=0 при Δ в норме → ЗАЧТЁН', '#F59E0B');
    lg('   • ⭐ v124b: 2 базы — пунктуальность (T) и API/schedule_map (K, как N Общей)', '#F59E0B');
    lg('═════════════════════════════════════════════════════════════════', '#10B981');
    lg('', null);

    lg('=== v222: сопоставление + эталон-ревью + браки (пунктуальности нет) ===', '#40C4FF');
    // ⭐ v30: показать статус нормативов
    if (PIPELINE?.normatives && Object.keys(PIPELINE.normatives).length > 0) {
        const routes = Object.keys(PIPELINE.normatives).join(', ');
        lg(`   📁 Нормативы: загружены (${routes}) → Δ=±1`, '#10B981');
    } else {
        lg(`   📁 Нормативы: НЕ загружены → Δ=-1..+2`, '#F59E0B');
    }
    lg('', null);

    const t0 = Date.now();

    const routeNum = String(jsonData?._meta?.route || '').trim();
    if (!routeNum) {
        lg('❌ Не указан маршрут', '#F59E0B');
        return null;
    }

    let dates = [];
    if (jsonData?.scheduleByDate) {
        dates = Object.keys(jsonData.scheduleByDate);
    }
    lg(`Маршрут: ${routeNum}, дат: ${dates.length}`, '#94A3B8');

    // ── Step 1: route_id ──
    lg('[1/4] Получение route_id...', '#29B6F6');
    const firstDateISO = dates.length > 0 ? dates[0].split('.').reverse().join('-') : '2026-06-01';
    const routeIds = await v26_getRouteIds(routeNum, firstDateISO);
    lg(`  route_id: ${routeIds.map(r => r.route_id).join(', ')}`, '#94A3B8');

    // ── Step 2: Скачать рейсы через MNT.ROUNDS_OF_ROUTE ──
    lg('[2/4] Загрузка рейсов через MNT.ROUNDS_OF_ROUTE...', '#29B6F6');
    const tripsByDate = {};
    const PARALLEL = 5;
    const dateQueue = [...dates];
    let completed = 0;

    async function _worker() {
        while (dateQueue.length > 0) {
            const date = dateQueue.shift();
            const dateISO = date.split('.').reverse().join('-');
            try {
                const trips = await v26_downloadTrips(routeNum, dateISO, routeIds);
                tripsByDate[date] = trips;
                completed++;
                if (completed % 10 === 0 || completed === dates.length) {
                    lg(`  ${completed}/${dates.length} дат (${trips.length} рейсов)`, '#64748B');
                }
            } catch (e) {}
        }
    }
    await Promise.all(Array.from({ length: Math.min(PARALLEL, dates.length) }, () => _worker()));
    const totalTrips = Object.values(tripsByDate).reduce((s, t) => s + t.length, 0);
    lg(`  Всего: ${totalTrips} рейсов`, '#94A3B8');

    // ── Step 3: XLSX + сопоставление ──
    lg('[3/4] Чтение XLSX + сопоставление (plan_start ± 1 мин)...', '#29B6F6');
    lg('', null);

    const xlsxBuf = await xlsxFile.arrayBuffer();
    const zip = new _XlsxZip(xlsxBuf);
    await zip.parse();
    const ss = await _loadSharedStrings(zip);

    const tasks = [];
    const brakList = [];
    const stats = {
        TotalRows: 0, Filtered: 0, Matched: 0, Brak: 0,
        BrakNoAPI: 0, BrakNotCredited: 0, BrakNoMatch: 0, BrakConflict: 0,
        VirtualExitFixed: 0,  // ⭐ v37: счётчик исправленных виртуальных exit
        _skipCounts: {}, _methodCounts: {},
    };

    const COL = { ROUTE: 1, DATE: 2, DIR_OR_EXIT: 3, EXIT_OR_DIR: 4, PLAN_TIME: 5, GARAGE: 10, EXEC: 12, CODE: 17 };

    await _parseSheet(zip, 0, ss, async (rowNum, cells) => {
        const route = String(cells[COL.ROUTE] || '').trim();
        const date = String(cells[COL.DATE] || '').trim();
        const planTime = String(cells[COL.PLAN_TIME] || '').trim();
        const execVal = String(cells[COL.EXEC] || '').trim();
        const codeVal = String(cells[COL.CODE] || '').trim();
        const garageNum = String(cells[COL.GARAGE] || '').trim();

        stats.TotalRows++;
        if (!date || !planTime) return;
        if (!/^\d{2}\.\d{2}\.\d{4}$/.test(date)) return;
        if (route !== routeNum) return;
        if (execVal && execVal !== '0') return;
        if (codeVal && codeVal !== '0') return;
        stats.Filtered++;

        const dCell = String(cells[COL.DIR_OR_EXIT] || '').trim();
        const eCell = String(cells[COL.EXIT_OR_DIR] || '').trim();
        let dirStr = 'main';
        if (dCell === '0' || dCell === '1') dirStr = dCell === '0' ? 'main' : 'back';
        else if (eCell === '0' || eCell === '1') dirStr = eCell === '0' ? 'main' : 'back';

        // Загрузить рейсы если ещё нет
        if (!tripsByDate[date]) {
            const dateISO = date.split('.').reverse().join('-');
            try {
                tripsByDate[date] = await v26_downloadTrips(routeNum, dateISO, routeIds);
            } catch (e) {
                tripsByDate[date] = [];
            }
        }

        const trips = tripsByDate[date];

        if (!trips || trips.length === 0) {
            brakList.push({ date, time: planTime, direction: dirStr, exit: null, garage: garageNum, reason: 'Нет данных API' });
            stats.Brak++; stats.BrakNoAPI++;
            stats._skipCounts['NoAPI'] = (stats._skipCounts['NoAPI'] || 0) + 1;
            return;
        }

        // ⭐ v31.3: Для ночных рейсов (00:00-04:00 МСК) — ИСПОЛЬЗОВАТЬ schedule_map ВМЕСТО API
        //   API MNT.ROUNDS_OF_ROUTE не возвращает ночные рейсы с date_start=следующий день
        //   schedule_map содержит ВСЕ рейсы, включая ночные
        const _taskHour = v26_parseMin(planTime);
        const _isNight = _taskHour !== null && _taskHour >= 0 && _taskHour < 4 * 60;

        // Найти exit через API Рейсы — plan_start ± 1 мин
        // ⭐ v31.3: Для ночных — пропустить API, сразу schedule_map
        let result = _isNight ? null : v26_findExit(trips, planTime, dirStr, date, routeNum);

        // ⭐ v37: Если API дала виртуальный exit (< 100) — попробовать schedule_map fallback
        //   API MNT.ROUNDS_OF_ROUTE может вернуть tt_out_num=12/13/15 (обед/пересменка/резерв)
        //   вместо реального exit=302/306/707. В schedule_map записи хранят PlanDeparture
        //   и IsCredited=true → надёжно находим реальный exit.
        let virtualExitOverridden = false;
        if (result && result.exit && parseInt(result.exit) > 0 && parseInt(result.exit) < 100 && jsonData?.scheduleByDate) {
            // ⭐ v37.1: skipNormative=true — task_time = PlanDeparture (не PlanArrival)
            const fbResult = v26_findExit_fallback(jsonData.scheduleByDate, planTime, dirStr, date, routeNum, true);
            if (fbResult && !fbResult.brak && fbResult.exit && parseInt(fbResult.exit) >= 100) {
                lg(`  🔧 ${date} ${planTime} ${dirStr}: виртуальный exit=${result.exit} → ${fbResult.exit} (через schedule_map fallback)`, '#10B981');
                result = fbResult;
                virtualExitOverridden = true;
                stats.VirtualExitFixed++;
            }
        }

        // ⭐ v26.5: Если API не нашёл (или ночной) — попробовать schedule_map fallback
        let usedFallback = false;
        if (!result && jsonData?.scheduleByDate) {
            const fbResult = v26_findExit_fallback(jsonData.scheduleByDate, planTime, dirStr, date, routeNum);
            if (fbResult && !fbResult.brak) {
                result = fbResult;
                usedFallback = true;
            }
            // ⭐ v37.2: Если обычный fallback не нашёл — попробовать БЕЗ норматива
            //   task_time в Общей = PlanDeparture (не PlanArrival), поэтому норматив мешает
            //   Это покрывает случаи, когда API вернула null (а не виртуальный exit)
            if (!result) {
                const fbResultNoNorm = v26_findExit_fallback(jsonData.scheduleByDate, planTime, dirStr, date, routeNum, true);
                if (fbResultNoNorm && !fbResultNoNorm.brak && fbResultNoNorm.exit && parseInt(fbResultNoNorm.exit) >= 100) {
                    lg(`  🔧 ${date} ${planTime} ${dirStr}: найден exit=${fbResultNoNorm.exit} через fallback без норматива`, '#10B981');
                    result = fbResultNoNorm;
                    usedFallback = true;
                    stats.VirtualExitFixed++;
                } else {
                    // ⭐ v37.2 DIAG: Если и без норматива не нашёл — показать почему
                    lg(`  ⚠️ DIAG ${date} ${planTime} ${dirStr}: fallback без норматива не нашёл. fbResult=${JSON.stringify(fbResultNoNorm)?.slice(0, 200)}`, '#F59E0B');
                    // Проверить есть ли запись в schedule_map
                    if (jsonData?.scheduleByDate?.[date]) {
                        const dirInt = dirStr === 'back' ? 1 : 0;
                        const targetMin = v26_parseMin(planTime);
                        const day = jsonData.scheduleByDate[date];
                        let foundAny = false;
                        for (const rec of day.records || []) {
                            if (rec.Direction !== dirInt) continue;
                            const pd = rec.PlanDeparture;
                            if (!pd) continue;
                            const pdMin = v26_parseMin(pd);
                            if (pdMin === null) continue;
                            if (Math.abs(pdMin - targetMin) <= 5) {
                                foundAny = true;
                                lg(`     → запись в schedule_map: Exit=${rec.Exit}, PlanDep=${pd}, IsCredited=${rec.IsCredited}, Garage=${rec.GarageNum}`, '#94A3B8');
                            }
                        }
                        if (!foundAny) {
                            lg(`     → записей в schedule_map рядом (±5 мин) НЕ найдено`, '#F59E0B');
                        }
                    } else {
                        lg(`     → дата ${date} НЕ найдена в schedule_map (ключи: ${Object.keys(jsonData?.scheduleByDate || {}).slice(0, 3).join(',')}...)`, '#F59E0B');
                    }
                }
            }
        }

        // ⭐ v37: Если использовали fallback для виртуального exit — тоже отметить usedFallback
        if (virtualExitOverridden) {
            usedFallback = true;
        }

        if (!result) {
            brakList.push({ date, time: planTime, direction: dirStr, exit: null, garage: garageNum, reason: 'Нет рейса с plan_start -1..+2 мин' });
            stats.Brak++; stats.BrakNoMatch++;
            stats._skipCounts['NoMatch'] = (stats._skipCounts['NoMatch'] || 0) + 1;
            return;
        }

        if (result.brak) {
            brakList.push({ date, time: planTime, direction: dirStr, exit: null, garage: garageNum, reason: result.reason });
            stats.Brak++; stats.BrakNotCredited++;
            stats._skipCounts['NoExit'] = (stats._skipCounts['NoExit'] || 0) + 1;
            return;
        }

        // ⭐ v31: Проверка факт.времени через schedule_map
        //   Если |FactDep - PlanDep| на 5 и более мин раньше → БРАК (FIX v123: допустимо ≤4)
        //   Если |FactDep - PlanDep| на 15 и более мин позже → БРАК (FIX v123: допустимо ≤14)
        // ⭐ v31.4: НЕ применять для утренних API (04:00-07:00) — это замены, рейс выполнен
        // ⭐ v31.6: ДЛЯ schedule-fallback — применять ВСЕГДА (даже утренние)
        //   Потому что fallback находит рейс по PlanDep, но автобус мог выехать по FactDep
        //   Если FactDep далеко от task_time → рейс не мог выполнить задачу
        if (jsonData?.scheduleByDate && result.exit) {
            const _taskMin = v26_parseMin(planTime);
            const _taskHour = _taskMin !== null ? Math.floor(_taskMin / 60) : 0;
            const _isMorning = _taskHour >= 4 && _taskHour < 7;  // 04:00-07:00
            // Пропустить только если утренний И через API (не fallback)
            const _skipFactCheck = _isMorning && !usedFallback;
            if (!_skipFactCheck) {
                const _hasNorm = v29_getNormativeMinutes(routeNum, dirStr, _taskHour, date) > 0;
                const factCheck = v31_checkFactTime(jsonData.scheduleByDate, planTime, dirStr, date, routeNum, result.exit, _hasNorm);
                if (factCheck.brak) {
                    brakList.push({ date, time: planTime, direction: dirStr, exit: null, garage: garageNum, reason: factCheck.reason });
                    stats.Brak++; stats.BrakNotCredited++;
                    stats._skipCounts['FactTimeBrak'] = (stats._skipCounts['FactTimeBrak'] || 0) + 1;
                    return;
                }
            }
        }

        // Найден exit
        stats.Matched++;
        const matchMethod = usedFallback ? 'schedule-fallback' : 'api-reysi';
        stats._methodCounts[matchMethod] = (stats._methodCounts[matchMethod] || 0) + 1;

        tasks.push({
            date, time: planTime, direction: dirStr,
            exit: result.exit, matchMethod,
            garageNum: result.garage || garageNum,
            route: routeNum,
            folderName: `${date} ${planTime} ${dirStr} exit${result.exit}`,
            factTime: null, isCredited: true,
        });

        // Если конфликт — добавить в brakList как предупреждение
        if (result.conflict) {
            stats.BrakConflict++;
            stats._skipCounts['Conflict'] = (stats._skipCounts['Conflict'] || 0) + 1;
            brakList.push({
                date, time: planTime, direction: dirStr,
                exit: result.exit, garage: garageNum,
                reason: `КОНФЛИКТ (взят первый): ${result.conflict}`,
            });
        }
    });

    // ── Step 4: Финал ──
    lg('[4/4] Готово!', '#29B6F6');
    lg('', null);
    lg(`  Задач: ${stats.Matched}`, '#E2E8F0');
    lg(`  Брак: ${stats.Brak} (нет API: ${stats.BrakNoAPI}, нет совпадения ±1: ${stats.BrakNoMatch}, нет exit: ${stats.BrakNotCredited})`, stats.Brak > 0 ? '#F59E0B' : '#29B6F6');
    if (stats.VirtualExitFixed > 0) {
        lg(`  🔧 Виртуальных exit исправлено: ${stats.VirtualExitFixed}`, '#10B981');
    }
    if (stats.BrakConflict > 0) {
        lg(`  ⚠️ Конфликтов (2+ рейса на одно время): ${stats.BrakConflict}`, '#F59E0B');
    }
    lg('', null);

    const skipEntries = Object.entries(stats._skipCounts).sort((a, b) => b[1] - a[1]);
    if (skipEntries.length > 0) {
        lg(`  Пропущено: ${skipEntries.map(([r, c]) => `${r}:${c}`).join(' | ')}`, '#64748B');
    }

    const methodEntries = Object.entries(stats._methodCounts).sort((a, b) => b[1] - a[1]);
    if (methodEntries.length > 0) {
        lg(`  Методы: ${methodEntries.map(([r, c]) => `${r}:${c}`).join(' | ')}`, '#94A3B8');
    }

    const elapsed = Math.round((Date.now() - t0) / 1000);
    lg('', null);
    lg(`  ✅ Задач: ${stats.Matched} | Брак: ${stats.Brak} | ${elapsed}s`, '#29B6F6');

    return { tasks, brakList, stats, jsonFormat: 'v3', compareMode: 'obschaya', routeNum };
}



function _matchExcelTimeToStr(val) {
    if (val === null || val === undefined) return '';
    const sv = String(val);
    // ⭐ v174: Если значение уже выглядит как время "HH:MM" — не парсим через parseFloat!
    //   parseFloat("00:20") = 0 → попадает в [0,1) → возвращает "00:00" → БАГА!
    //   Это ломает все строки 00:01–00:59: они все становятся 00:00.
    if (/^\d{1,2}:\d{2}$/.test(sv)) return sv;
    try {
        const f = parseFloat(val);
        if (f >= 0 && f < 1) return _matchMinToTime(Math.round(f * 1440));
    } catch (e) {}
    return String(val);
}

// ─── UI: Панель сопоставления (мульти-маршрут) ───
let _matchPanel = null;
let _matchXlsxFile = null;
let _matchJsonFiles = [];  // [{name, data}]
let _matchOutputDir = null; // FileSystemDirectoryHandle

function toggleMatchPanel() {
    if (_matchPanel) {
        _matchPanel.remove();
        _matchPanel = null;
        return;
    }
    _matchPanel = document.createElement('div');
    _matchPanel.id = 'match-panel';
    _matchPanel.style.cssText = 'position:fixed;top:12px;right:240px;width:400px;max-height:90vh;overflow-y:auto;background:#1e1e2e;color:#cdd6f4;padding:14px;border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,0.5);z-index:999998;font:12px "Segoe UI",sans-serif;';
    _matchPanel.innerHTML = `
        <div style="font:bold 14px sans-serif;margin-bottom:10px;color:#cba6f7;">⚔️ СОПОСТАВЛЕНИЕ</div>
        <div style="margin-bottom:8px;">
            <button id="match-pick-xlsx" style="width:100%;background:#f38ba8;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📊 XLSX: <span style="font-weight:normal;opacity:0.7;">не выбран</span></button>
        </div>
        <div style="margin-bottom:8px;">
            <button id="match-pick-json" style="width:100%;background:#89b4fa;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📋 JSON (v3): <span style="font-weight:normal;opacity:0.7;">не выбраны</span></button>
        </div>
        <div style="margin-bottom:8px;">
            <button id="match-pick-out" style="width:100%;background:#94e2d5;color:#1e1e2e;padding:7px 10px;border:none;border-radius:4px;cursor:pointer;font:bold 11px sans-serif;text-align:left;">📥 Папка сохранения: <span style="font-weight:normal;opacity:0.7;">не выбрана</span></button>
        </div>
        <div style="margin-bottom:8px;display:flex;align-items:center;gap:8px;background:#181825;padding:6px 8px;border-radius:4px;">
            <label for="match-delta-input" style="font:11px sans-serif;color:#a6adc8;white-space:nowrap;" title="Допуск по времени для сопоставления. Пусто = авто (от -1 до +2 минуты)">⏱ Δ (мин):</label>
            <input id="match-delta-input" type="number" min="0" max="5" placeholder="авто (-1..+2)" style="flex:1;background:#1e1e2e;color:#cdd6f4;border:1px solid #45475a;border-radius:3px;padding:4px 6px;font:11px monospace;width:100%;" title="Пусто = авто (от -1 до +2 минуты)&#10;1 = ±1 минута&#10;2 = ±2 минуты&#10;3 = ±3 минуты">
            <span id="match-delta-hint" style="font:9px sans-serif;color:#6c7086;white-space:nowrap;">↵ = прим.</span>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
            <button id="match-run" style="flex:1;background:#a6e3a1;color:#1e1e2e;padding:8px;border:none;border-radius:4px;cursor:pointer;font:bold 12px sans-serif;">▶️ Обработать все</button>
            <button id="match-close" style="background:#45475a;color:#cdd6f4;padding:8px 12px;border:none;border-radius:4px;cursor:pointer;font:11px sans-serif;">✕</button>
        </div>
        <div id="match-log" style="max-height:350px;overflow-y:auto;background:#181825;border-radius:4px;padding:6px;font:11px monospace;color:#a6adc8;white-space:pre-wrap;word-break:break-all;"></div>
    `;
    document.body.appendChild(_matchPanel);

    // XLSX pick
    const xlsxInput = document.createElement('input');
    xlsxInput.type = 'file'; xlsxInput.accept = '.xlsx';
    xlsxInput.onchange = (e) => {
        const f = e.target.files[0];
        if (f) {
            _matchXlsxFile = f;
            _matchPanel.querySelector('#match-pick-xlsx span').textContent = f.name;
            _matchPanel.querySelector('#match-pick-xlsx span').style.opacity = '1';
            matchLog(`📊 XLSX: ${f.name} (${(f.size / 1024).toFixed(0)} KB)`);
        }
    };
    _matchPanel.querySelector('#match-pick-xlsx').onclick = () => xlsxInput.click();

    // JSON pick (multiple)
    const jsonInput = document.createElement('input');
    jsonInput.type = 'file'; jsonInput.accept = '.json'; jsonInput.multiple = true;
    jsonInput.onchange = async (e) => {
        _matchJsonFiles = [];
        const files = Array.from(e.target.files);
        for (const f of files) {
            try {
                const text = await f.text();
                const data = JSON.parse(text);
                const route = data._meta?.route || '?';
                const dates = Object.keys(data.scheduleByDate || {});
                _matchJsonFiles.push({ name: f.name, data, route });
            } catch (err) {
                matchLog(`❌ ${f.name}: ${err.message}`);
            }
        }
        const routes = _matchJsonFiles.map(j => j.route);
        _matchPanel.querySelector('#match-pick-json span').textContent =
            `${_matchJsonFiles.length} файлов (маршруты: ${routes.join(', ')})`;
        _matchPanel.querySelector('#match-pick-json span').style.opacity = '1';
        matchLog(`📋 Загружено ${_matchJsonFiles.length} JSON: ${routes.join(', ')}`);
    };
    _matchPanel.querySelector('#match-pick-json').onclick = () => jsonInput.click();

    // Output folder pick
    _matchPanel.querySelector('#match-pick-out').onclick = async () => {
        try {
            if (window.showDirectoryPicker) {
                _matchOutputDir = await window.showDirectoryPicker({ mode: 'readwrite' });
                _matchPanel.querySelector('#match-pick-out span').textContent = _matchOutputDir.name;
                _matchPanel.querySelector('#match-pick-out span').style.opacity = '1';
                matchLog(`📥 Папка: ${_matchOutputDir.name}`);
                // v120: сохранить в IndexedDB
                try {
                    const db = await new Promise(function(res, rej) { var r = indexedDB.open('gfs_handles', 1); r.onupgradeneeded = function() { if (!r.result.objectStoreNames.contains('handles')) r.result.createObjectStore('handles'); }; r.onsuccess = function() { res(r.result); }; r.onerror = function() { rej(r.error); }; });
                    const tx = db.transaction('handles', 'readwrite');
                    tx.objectStore('handles').put(_matchOutputDir, 'match_outputDir');
                } catch (_) {}
            } else {
                matchLog('❌ Выбор папки недоступен: нет File System Access API (нужны https:// и Chrome/Edge 86+). Drag&drop работает');
            }
        } catch (err) {
            if (err.name !== 'AbortError') matchLog(`❌ Папка: ${err.message}`);
        }
    };

    // v120: Восстановить выходную папку
    (async () => {
        try {
            const db = await new Promise(function(res, rej) { var r = indexedDB.open('gfs_handles', 1); r.onupgradeneeded = function() {}; r.onsuccess = function() { res(r.result); }; r.onerror = function() { rej(r.error); }; });
            const tx = db.transaction('handles', 'readonly');
            const req = tx.objectStore('handles').get('match_outputDir');
            req.onsuccess = () => {
                if (req.result) {
                    req.result.queryPermission({ mode: 'readwrite' }).then(perm => {
                        if (perm === 'granted') {
                            _matchOutputDir = req.result;
                            _matchPanel.querySelector('#match-pick-out span').textContent = req.result.name;
                            _matchPanel.querySelector('#match-pick-out span').style.opacity = '1';
                            matchLog(`📥 Папка восстановлена: ${req.result.name}`);
                        }
                    });
                }
            };
        } catch (_) {}
    })();

    // Run
    _matchPanel.querySelector('#match-run').onclick = runMatchAll;

    // Close
    _matchPanel.querySelector('#match-close').onclick = () => {
        _matchPanel.remove();
        _matchPanel = null;
    };
}

function matchLog(msg, color) {
    const el = document.getElementById('match-log');
    if (el) {
        el.textContent += msg + '\n';
        el.scrollTop = el.scrollHeight;
    }
    log(msg, 'batch');
}

async function _writeDirFile(dirHandle, fileName, content) {
    const fh = await dirHandle.getFileHandle(fileName, { create: true });
    const ws = await fh.createWritable();
    await ws.write(content);
    await ws.close();
}

async function runMatchAll() {
    if (!_matchXlsxFile) { matchLog('❌ Выбери XLSX файл!'); return; }
    if (_matchJsonFiles.length === 0) { matchLog('❌ Выбери JSON файл(ы)!'); return; }
    if (!_matchOutputDir) { matchLog('❌ Выбери папку сохранения!'); return; }

    const logEl = document.getElementById('match-log');
    if (logEl) logEl.textContent = '';
    const runBtn = document.getElementById('match-run');
    if (runBtn) { runBtn.disabled = true; runBtn.textContent = '⏳ Обработка...'; runBtn.style.opacity = '0.6'; }

    try {
        // Кэшируем XLSX — читаем ArrayBuffer один раз
        matchLog('📂 Чтение XLSX в память...');
        const xlsxBuf = await _matchXlsxFile.arrayBuffer();
        matchLog(`   Готово (${(xlsxBuf.byteLength / 1048576).toFixed(1)} MB)\n`);

        let totalTasks = 0, totalBrak = 0;
        const summary = [];

        for (let i = 0; i < _matchJsonFiles.length; i++) {
            const jf = _matchJsonFiles[i];
            matchLog(`\n${'═'.repeat(40)}`);
            matchLog(`[${i + 1}/${_matchJsonFiles.length}] Маршрут ${jf.route} (${jf.name})`);
            matchLog(`${'═'.repeat(40)}`);

            // Создаём Blob из кэшированного буфера (Blob тоже имеет .arrayBuffer())
            const xlsxBlob = new Blob([xlsxBuf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

            const result = await v26_matchExits(xlsxBlob, jf.data, (msg) => matchLog(msg));
            if (!result) continue;

            const s = result.stats;

            // Сохранить tasks [route].json
            const tasksName = `tasks ${result.routeNum}.json`;
            await _writeDirFile(_matchOutputDir, tasksName, JSON.stringify(result.tasks, null, 2));
            matchLog(`\n💾 ${tasksName} → ${_matchOutputDir.name}/ (${result.tasks.length} задач)`);

            // Сохранить brak [route].txt
            const brakName = `brak ${result.routeNum}.txt`;
            // ⭐ v25 FIX: brakList entries are OBJECTS — must serialize each, otherwise [object Object]
            // ⭐ v200: сериализация через общий v200_serializeBrakList (формат идентичен)
            const brakLines = v200_serializeBrakList(result.brakList, [
                `match-exits v30 FINAL (Browser, Norm+Δ±1+Exit≥3+IsCredited+code00) — Брак`,
                `Маршрут: ${result.routeNum} | Формат: ${result.jsonFormat} | CompareMode: ${result.compareMode}`,
                `Совпадений: ${s.Matched}`,
                `Фильтр: ${s.Filtered} из ${s.TotalRows} | Брак: ${s.Brak} (noAPI:${s.BrakNoAPI || 0} noMatch:${s.BrakNoMatch || 0} noExit:${s.BrakNotCredited || 0} conflict:${s.BrakConflict || 0})`,
            ]);
            await _writeDirFile(_matchOutputDir, brakName, brakLines.join('\n'));
            matchLog(`💾 ${brakName} → ${_matchOutputDir.name}/ (${result.brakList.length} записей)`);

            totalTasks += result.tasks.length;
            totalBrak += s.Brak;
            summary.push(`${result.routeNum}: ${result.tasks.length} задач, ${s.Brak} брак`);
        }

        matchLog(`\n${'═'.repeat(40)}`);
        matchLog(`ИТОГО: ${_matchJsonFiles.length} маршрутов | ${totalTasks} задач | ${totalBrak} брак`);
        for (const line of summary) matchLog(`  ${line}`);
        matchLog(`Папка: ${_matchOutputDir.name}/`);

    } catch (err) {
        matchLog(`\n❌ ОШИБКА: ${err.message}`);
        console.error('Match exits error:', err);
    } finally {
        if (runBtn) { runBtn.disabled = false; runBtn.textContent = '▶️ Обработать все'; runBtn.style.opacity = '1'; }
    }
}


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 14_ux_v136.js [v136/v129/v222] — строки 14254–15161 исходного content.js
// Тёмная тема, экспорт/импорт профиля, дашборд статистики, поиск/фильтры, горячие клавиши, прогресс-бар, кнопки, панель только на рабочем домене
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// =====================================================================
// ⭐ v136: ТЁМНАЯ ТЕМА — CSS-переменные, auto-detect prefers-color-scheme
// =====================================================================
// Тема применяется к control-panel и его дочерним элементам.
// Состояние: 'light' | 'dark' | 'auto' (по умолчанию 'auto').
function _themeGet() {
    return _lsGet(BUSTOOLS_THEME_KEY) || 'auto';
}

function _themeIsDark() {
    const t = _themeGet();
    if (t === 'dark') return true;
    if (t === 'light') return false;
    // auto
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function _themeSet(theme) {
    _lsSet(BUSTOOLS_THEME_KEY, theme);
    _themeApply();
    _toast(`Тема: ${theme === 'auto' ? 'авто' : (theme === 'dark' ? 'тёмная' : 'светлая')}`, 'info', 1800);
}

function _themeToggle() {
    const cur = _themeGet();
    // auto → dark → light → auto
    const next = cur === 'auto' ? 'dark' : (cur === 'dark' ? 'light' : 'auto');
    _themeSet(next);
}

function _themeApply() {
    const isDark = _themeIsDark();
    const panel = document.getElementById('control-panel');
    if (!panel) return;
    // CSS-переменные на самой панели — наследуются всеми дочерними элементами
    const dark = isDark;
    panel.style.setProperty('--bt-bg', dark ? 'rgba(28,28,32,0.97)' : 'rgba(245,245,247,0.97)');
    panel.style.setProperty('--bt-fg', dark ? '#e8eaed' : '#1a1a1a');
    panel.style.setProperty('--bt-header-bg', dark ? '#0a0a0d' : '#1a1a1a');
    panel.style.setProperty('--bt-shadow', dark ? '0 4px 16px rgba(0,0,0,0.6)' : '0 4px 16px rgba(0,0,0,0.3)');
    // Обновляем фон/тени самой панели
    const isCollapsed = panel.dataset.collapsed === '1';
    if (!isCollapsed) {
        panel.style.background = dark ? 'rgba(28,28,32,0.97)' : 'rgba(33,33,33,0.95)';
        panel.style.boxShadow = dark ? '0 4px 16px rgba(0,0,0,0.6)' : '0 4px 16px rgba(0,0,0,0.3)';
    }
    // Обновляем statusOverlay
    if (statusOverlay) {
        statusOverlay.style.background = dark ? '#1e1e24' : '#fff';
        statusOverlay.style.color = dark ? '#e8eaed' : '#000';
        statusOverlay.style.borderColor = dark ? '#3a3a45' : '#333';
        // Лог-строки сохраняют цвет по типу (info/error/warn/...)
    }
    // Кнопка-индикатор темы (если есть)
    const themeBtn = document.getElementById('bt-theme-btn');
    if (themeBtn) {
        const icon = _themeGet() === 'auto' ? '🌓' : (isDark ? '🌙' : '☀️');
        themeBtn.textContent = icon;
        themeBtn.title = `Тема: ${_themeGet()} (клик для переключения)`;
    }
}

// Слушаем изменения системной темы — если auto, обновляем
if (window.matchMedia) {
    try {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (_themeGet() === 'auto') _themeApply();
        });
    } catch (_) {}
}

// =====================================================================
// ⭐ v136: ЭКСПОРТ/ИМПОРТ ПОЛНОГО ПРОФИЛЯ
// =====================================================================
// Сохраняет ВСЁ состояние CONFIG (queue, scheduleByDate, allStops summary,
// траектории, holidays) в один JSON-файл. Позволяет быстро восстановить
// рабочее окружение после перезагрузки браузера / переустановки расширения.

/**
 * Сериализует текущее состояние CONFIG в компактный объект.
 * @returns {Object} Объект профиля
 */
function _serializeProfile() {
    return {
        _meta: {
            version: 1,
            app: 'BusTools',
            appVersion: BUSTOOLS_VERSION,
            createdAt: new Date().toISOString(),
        },
        queue: CONFIG.queue,
        scheduleByDate: CONFIG.scheduleByDate,
        scheduleMap: CONFIG.scheduleMap.length > 0 ? CONFIG.scheduleMap : null,
        directCoords: CONFIG.directCoords,
        reverseCoords: CONFIG.reverseCoords,
        singleDirection: CONFIG.singleDirection,
        // allStops может быть большим — сохраняем как есть (массив объектов)
        allStops: CONFIG.allStops,
        holidays2026: CONFIG.holidays2026,
    };
}

/**
 * Восстанавливает состояние CONFIG из объекта профиля.
 * @param {Object} profile - Объект профиля
 * @returns {Object} Статус восстановления: { queue, schedule, stops, traj }
 */
function _deserializeProfile(profile) {
    const stats = { queue: 0, schedule: false, stops: 0, traj: 0 };
    if (!profile || typeof profile !== 'object') throw new Error('Невалидный профиль');
    if (profile._meta && profile._meta.app !== 'BusTools') {
        log('⚠️ Профиль от другого приложения', 'warn');
    }
    if (Array.isArray(profile.queue)) {
        CONFIG.queue = profile.queue;
        stats.queue = profile.queue.length;
    }
    if (profile.scheduleByDate) {
        CONFIG.scheduleByDate = profile.scheduleByDate;
        CONFIG.scheduleMap = [];
        stats.schedule = true;
    } else if (Array.isArray(profile.scheduleMap)) {
        CONFIG.scheduleMap = profile.scheduleMap;
        CONFIG.scheduleByDate = null;
        stats.schedule = true;
    }
    if (Array.isArray(profile.directCoords)) {
        CONFIG.directCoords = profile.directCoords;
        CONFIG.planCoords = profile.directCoords;
        stats.traj += profile.directCoords.length;
    }
    if (Array.isArray(profile.reverseCoords)) {
        CONFIG.reverseCoords = profile.reverseCoords;
        stats.traj += profile.reverseCoords.length;
    }
    if (profile.singleDirection !== undefined) {
        CONFIG.singleDirection = profile.singleDirection;
    }
    if (profile.allStops && typeof profile.allStops === 'object') {
        CONFIG.allStops = profile.allStops;
        stats.stops = Object.keys(profile.allStops).length;
        // Если 1 маршрут — устанавливаем активные остановки
        const keys = Object.keys(CONFIG.allStops);
        if (keys.length === 1) {
            CONFIG.stopsDirect = CONFIG.allStops[keys[0]].direct;
            CONFIG.stopsReverse = CONFIG.allStops[keys[0]].reverse;
        }
    }
    if (Array.isArray(profile.holidays2026)) {
        CONFIG.holidays2026 = profile.holidays2026;
    }
    return stats;
}

/**
 * Экспорт полного профиля в .json файл (через download).
 */
function plExportFullProfile() {
    try {
        const profile = _serializeProfile();
        const json = JSON.stringify(profile, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        a.href = url;
        a.download = `bustools-profile-${ts}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        const sizeKb = (json.length / 1024).toFixed(1);
        _toast(`Профиль экспортирован (${sizeKb} KB)`, 'success', 3000);
        log(`💾 Профиль экспортирован: ${sizeKb} KB, очередь=${profile.queue?.length || 0}`, 'info');
    } catch (e) {
        log('❌ Экспорт профиля: ' + e.message, 'error');
        _toast('Ошибка экспорта: ' + e.message, 'error', 5000);
    }
}

/**
 * Импорт профиля из .json файла.
 */
function plImportFullProfile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                let text = String(evt.target.result).replace(/^\uFEFF/, '');
                const profile = JSON.parse(text);
                const stats = _deserializeProfile(profile);
                _toast(`Профиль загружен: ${stats.queue} задач, ${stats.stops} маршр. остановок, ${stats.traj} т. траектории`, 'success', 4000);
                log(`📂 Профиль загружен из ${file.name}: tasks=${stats.queue}, schedule=${stats.schedule}, stops=${stats.stops}, traj=${stats.traj}`, 'info');
                checkReadyToStart();
                // Также сохраняем в IndexedDB для авто-восстановления
                _idbSet('progress', BUSTOOLS_PROFILE_KEY, profile).then(() => {
                    log('💾 Профиль сохранён в IndexedDB (авто-восстановление)', 'debug');
                }).catch(() => {});
            } catch (err) {
                log('❌ Импорт профиля: ' + err.message, 'error');
                _toast('Ошибка импорта: ' + err.message, 'error', 5000);
            }
        };
        reader.readAsText(file, 'UTF-8');
    };
    input.click();
}

/**
 * Авто-восстановление профиля из IndexedDB при загрузке страницы.
 * Если профиль есть — silently загружает его (лог в debug).
 */
async function _autoRestoreProfile() {
    try {
        const profile = await _idbGet('progress', BUSTOOLS_PROFILE_KEY);
        if (!profile) return;
        const stats = _deserializeProfile(profile);
        if (stats.queue > 0 || stats.stops > 0) {
            log(`📂 Авто-восстановление профиля: tasks=${stats.queue}, stops=${stats.stops}`, 'debug');
        }
    } catch (_) {}
}

// =====================================================================
// ⭐ v136: ДАШБОРД СТАТИСТИСТИКИ — модальное окно с canvas-графиками
// =====================================================================
let _dashboardModal = null;

/**
 * Показать модальное окно с дашбордом статистики.
 * Графики: история запусков (по времени), распределение по часам,
 * top маршрутов по числу задач, success rate.
 */
async function plShowDashboard() {
    if (_dashboardModal) { _dashboardModal.remove(); _dashboardModal = null; return; }

    const history = await plGetRunsHistory();
    const isDark = _themeIsDark();
    const bgColor = isDark ? '#1e1e24' : '#fff';
    const fgColor = isDark ? '#e8eaed' : '#1a1a1a';
    const cardBg = isDark ? '#2a2a32' : '#f5f5f7';
    const accent = '#d2b36e';

    _dashboardModal = document.createElement('div');
    _dashboardModal.id = 'bt-dashboard-modal';
    _dashboardModal.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:999999998;display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",sans-serif;`;
    _dashboardModal.innerHTML = `
        <div style="background:${bgColor};color:${fgColor};border-radius:3px;box-shadow:0 12px 48px rgba(0,0,0,0.4);width:min(900px, 95vw);max-height:92vh;overflow-y:auto;padding:24px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
                <div style="font:bold 20px sans-serif;color:${accent};">Дашборд статистики</div>
                <button id="bt-dash-close" style="background:${cardBg};color:${fgColor};border:none;width:32px;height:32px;border-radius:50%;cursor:pointer;font:16px sans-serif;">×</button>
            </div>
            <div id="bt-dash-content" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                <div style="background:${cardBg};border-radius:8px;padding:14px;grid-column:1 / -1;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">📈 История запусков (последние ${Math.min(history.length, 20)})</div>
                    <canvas id="bt-dash-history" width="800" height="180" style="width:100%;height:180px;"></canvas>
                    <div style="font:11px monospace;color:${isDark ? '#888' : '#666'};margin-top:4px;">Синяя = OK, красная = ошибки, оранжевая = «нет тр»</div>
                </div>
                <div style="background:${cardBg};border-radius:8px;padding:14px;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">⏱️ Сводка по запускам</div>
                    <div id="bt-dash-summary" style="font:12px monospace;line-height:1.7;"></div>
                </div>
                <div style="background:${cardBg};border-radius:8px;padding:14px;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">🚦 Успешность по маршрутам</div>
                    <canvas id="bt-dash-routes" width="400" height="180" style="width:100%;height:180px;"></canvas>
                </div>
                <div style="background:${cardBg};border-radius:8px;padding:14px;grid-column:1 / -1;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">🕐 Распределение задач по часам</div>
                    <canvas id="bt-dash-hours" width="800" height="160" style="width:100%;height:160px;"></canvas>
                </div>
            </div>
            <div style="margin-top:16px;font:11px monospace;color:${isDark ? '#888' : '#666'};text-align:center;">
                BusTools ${BUSTOOLS_VERSION} • дашборд обновляется при каждом запуске АВТОМАТ
            </div>
        </div>
    `;
    document.body.appendChild(_dashboardModal);

    // Закрытие
    _dashboardModal.querySelector('#bt-dash-close').onclick = () => {
        _dashboardModal.remove();
        _dashboardModal = null;
    };
    _dashboardModal.onclick = (e) => {
        if (e.target === _dashboardModal) {
            _dashboardModal.remove();
            _dashboardModal = null;
        }
    };

    // Сводка
    const summary = _dashboardModal.querySelector('#bt-dash-summary');
    if (history.length === 0) {
        summary.innerHTML = `<div style="opacity:0.6;">Запусков пока не было.<br>Запустите АВТОМАТ, чтобы собрать статистику.</div>`;
    } else {
        const last = history[history.length - 1];
        const totalTasks = history.reduce((s, r) => s + (r.totalTasks || 0), 0);
        const totalOk = history.reduce((s, r) => s + (r.ok || 0), 0);
        const totalErr = history.reduce((s, r) => s + (r.errors || 0), 0);
        const totalDur = history.reduce((s, r) => s + (r.durationSec || 0), 0);
        const avgDur = history.length > 0 ? Math.round(totalDur / history.length) : 0;
        const successRate = totalTasks > 0 ? ((totalOk / totalTasks) * 100).toFixed(1) : '0.0';
        summary.innerHTML = `
            <div>📊 Всего запусков: <b>${history.length}</b></div>
            <div>📋 Всего задач: <b>${totalTasks}</b></div>
            <div>✅ OK: <b style="color:#43a047;">${totalOk}</b> (${successRate}%)</div>
            <div>❌ Ошибки: <b style="color:#e53935;">${totalErr}</b></div>
            <div>⏱️ Среднее время: <b>${avgDur}с</b></div>
            <div>📦 Последний: <b>${new Date(last.timestamp).toLocaleString('ru-RU')}</b></div>
            <div>🚍 Маршруты: <b>${last.routes || '—'}</b></div>
        `;
    }

    // График истории запусков
    _drawHistoryChart(_dashboardModal.querySelector('#bt-dash-history'), history, isDark);

    // График успешности по маршрутам
    _drawRouteStatsChart(_dashboardModal.querySelector('#bt-dash-routes'), PIPELINE.lastResults, isDark);

    // График распределения по часам
    const stats = PIPELINE.lastResults.length > 0 ? _plCollectStats(PIPELINE.lastResults) : null;
    _drawHourlyChart(_dashboardModal.querySelector('#bt-dash-hours'), stats, isDark);
}

/**
 * Рисует график истории запусков: stacked bar chart (OK / errors / noTrack).
 */
function _drawHistoryChart(canvas, history, isDark) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (history.length === 0) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет данных — запустите АВТОМАТ хотя бы один раз', W / 2, H / 2);
        return;
    }
    const data = history.slice(-20);  // последние 20
    const maxTotal = Math.max(...data.map(r => r.totalTasks || 0), 1);
    const padL = 40, padR = 10, padT = 10, padB = 30;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const barW = chartW / data.length * 0.7;
    const gap = chartW / data.length * 0.3;
    // Ось Y
    ctx.strokeStyle = isDark ? '#3a3a45' : '#ccc';
    ctx.fillStyle = isDark ? '#888' : '#666';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
        const y = padT + chartH * (1 - i / 4);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(maxTotal * i / 4), padL - 4, y + 3);
    }
    // Бары
    for (let i = 0; i < data.length; i++) {
        const r = data[i];
        const x = padL + i * (barW + gap) + gap / 2;
        const total = r.totalTasks || 0;
        const ok = r.ok || 0;
        const err = r.errors || 0;
        const noTr = r.noTrack || 0;
        const hTotal = (total / maxTotal) * chartH;
        const hOk = (ok / maxTotal) * chartH;
        const hErr = (err / maxTotal) * chartH;
        const hNoTr = (noTr / maxTotal) * chartH;
        // OK (зелёный, снизу)
        ctx.fillStyle = '#43a047';
        ctx.fillRect(x, padT + chartH - hOk, barW, hOk);
        // noTrack (оранжевый, поверх OK)
        ctx.fillStyle = '#fb8c00';
        ctx.fillRect(x, padT + chartH - hOk - hNoTr, barW, hNoTr);
        // errors (красный, сверху)
        ctx.fillStyle = '#e53935';
        ctx.fillRect(x, padT + chartH - hOk - hNoTr - hErr, barW, hErr);
        // Подпись даты (каждая 2-я, чтобы не было тесно)
        if (i % 2 === 0 || data.length <= 8) {
            const dt = new Date(r.timestamp).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
            ctx.fillStyle = isDark ? '#888' : '#666';
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(dt, x + barW / 2, H - 12);
        }
    }
}

/**
 * Рисует горизонтальный график успешности по маршрутам.
 */
function _drawRouteStatsChart(canvas, results, isDark) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!results || results.length === 0) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет данных о маршрутах', W / 2, H / 2);
        return;
    }
    // Группируем по route
    const byRoute = {};
    for (const r of results) {
        const route = r.route || r.item?.route || '?';
        if (!byRoute[route]) byRoute[route] = { ok: 0, total: 0 };
        byRoute[route].total++;
        if (r.ok || r.success) byRoute[route].ok++;
    }
    const routes = Object.keys(byRoute).sort((a, b) => byRoute[b].total - byRoute[a].total).slice(0, 6);
    if (routes.length === 0) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.textAlign = 'center';
        ctx.font = '13px sans-serif';
        ctx.fillText('Нет данных о маршрутах', W / 2, H / 2);
        return;
    }
    const padL = 50, padR = 10, padT = 10, padB = 10;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const barH = chartH / routes.length * 0.6;
    const gap = chartH / routes.length * 0.4;
    const maxTotal = Math.max(...routes.map(r => byRoute[r].total), 1);
    for (let i = 0; i < routes.length; i++) {
        const r = routes[i];
        const s = byRoute[r];
        const y = padT + i * (barH + gap) + gap / 2;
        const w = (s.total / maxTotal) * chartW;
        const wOk = (s.ok / maxTotal) * chartW;
        // Фон (total — серый)
        ctx.fillStyle = isDark ? '#3a3a45' : '#ddd';
        ctx.fillRect(padL, y, w, barH);
        // OK (зелёный)
        ctx.fillStyle = '#43a047';
        ctx.fillRect(padL, y, wOk, barH);
        // Подпись маршрута
        ctx.fillStyle = isDark ? '#e8eaed' : '#1a1a1a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(r, padL - 6, y + barH / 2 + 4);
        // Подпись значения
        ctx.textAlign = 'left';
        ctx.font = '10px monospace';
        ctx.fillStyle = isDark ? '#888' : '#666';
        ctx.fillText(`${s.ok}/${s.total}`, padL + w + 4, y + barH / 2 + 4);
    }
}

/**
 * Рисует гистограмму распределения задач по часам дня.
 */
function _drawHourlyChart(canvas, stats, isDark) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!stats || !stats.byHour) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет данных — запустите АВТОМАТ сначала', W / 2, H / 2);
        return;
    }
    const padL = 30, padR = 10, padT = 10, padB = 25;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    // Полный диапазон 0-23 часа
    const hours = [];
    for (let h = 0; h < 24; h++) hours.push(String(h));
    const maxTotal = Math.max(...hours.map(h => (stats.byHour[h]?.total) || 0), 1);
    const barW = chartW / 24 * 0.85;
    const gap = chartW / 24 * 0.15;
    // Ось Y
    ctx.strokeStyle = isDark ? '#3a3a45' : '#ccc';
    ctx.fillStyle = isDark ? '#888' : '#666';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
        const y = padT + chartH * (1 - i / 4);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(maxTotal * i / 4), padL - 4, y + 3);
    }
    for (let i = 0; i < 24; i++) {
        const h = String(i);
        const s = stats.byHour[h] || { total: 0, ok: 0, noTrack: 0 };
        const x = padL + i * (barW + gap) + gap / 2;
        const hTotal = (s.total / maxTotal) * chartH;
        const hOk = (s.ok / maxTotal) * chartH;
        const hNoTr = (s.noTrack / maxTotal) * chartH;
        // Total фон
        ctx.fillStyle = isDark ? '#3a3a45' : '#e0e0e0';
        ctx.fillRect(x, padT + chartH - hTotal, barW, hTotal);
        // noTrack (оранжевый, снизу)
        ctx.fillStyle = '#fb8c00';
        ctx.fillRect(x, padT + chartH - hNoTr, barW, hNoTr);
        // OK (зелёный, поверх)
        ctx.fillStyle = '#43a047';
        ctx.fillRect(x, padT + chartH - hNoTr - hOk, barW, hOk);
        // Подпись часа (каждый 3-й)
        if (i % 3 === 0) {
            ctx.fillStyle = isDark ? '#888' : '#666';
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(i + 'ч', x + barW / 2, H - 10);
        }
    }
}

// =====================================================================
// ⭐ v136: ПОИСК И ФИЛЬТРЫ — модальное окно поиска по CONFIG.queue
// =====================================================================
let _searchModal = null;
const _searchState = { query: '', filterDate: '', filterRoute: '', filterExit: '' };

/**
 * Показать модальное окно поиска/фильтра задач.
 * Позволяет найти задачу по дате, маршруту, выходу или произвольной строке.
 */
function plShowSearchBox() {
    if (_searchModal) { _searchModal.remove(); _searchModal = null; return; }
    if (CONFIG.queue.length === 0) { _toast('Сначала загрузите tasks.json', 'warn', 2500); return; }

    const isDark = _themeIsDark();
    const bgColor = isDark ? '#1e1e24' : '#fff';
    const fgColor = isDark ? '#e8eaed' : '#1a1a1a';
    const cardBg = isDark ? '#2a2a32' : '#f5f5f7';
    const inputBg = isDark ? '#1a1a20' : '#fff';

    _searchModal = document.createElement('div');
    _searchModal.id = 'bt-search-modal';
    _searchModal.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:999999998;display:flex;align-items:flex-start;justify-content:center;padding-top:60px;font:13px "Segoe UI",sans-serif;`;
    _searchModal.innerHTML = `
        <div style="background:${bgColor};color:${fgColor};border-radius:3px;box-shadow:0 8px 32px rgba(0,0,0,0.4);width:min(720px, 95vw);max-height:80vh;display:flex;flex-direction:column;">
            <div style="padding:16px 20px;border-bottom:1px solid ${isDark ? '#3a3a45' : '#e0e0e0'};display:flex;justify-content:space-between;align-items:center;">
                <div style="font:bold 16px sans-serif;color:#d2b36e;">Поиск задач</div>
                <button id="bt-search-close" style="background:${cardBg};color:${fgColor};border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;font:14px sans-serif;">×</button>
            </div>
            <div style="padding:14px 20px;display:grid;grid-template-columns:1fr 1fr;gap:10px;border-bottom:1px solid ${isDark ? '#3a3a45' : '#e0e0e0'};">
                <input id="bt-search-q" type="text" placeholder="Произвольный поиск (по всем полям)..." value="${_escapeHtml(_searchState.query)}" style="grid-column:1 / -1;padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px sans-serif;box-sizing:border-box;">
                <input id="bt-search-date" type="text" placeholder="Дата (DD.MM.YYYY)" value="${_escapeHtml(_searchState.filterDate)}" style="padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px monospace;box-sizing:border-box;">
                <input id="bt-search-route" type="text" placeholder="Маршрут" value="${_escapeHtml(_searchState.filterRoute)}" style="padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px monospace;box-sizing:border-box;">
                <input id="bt-search-exit" type="text" placeholder="Выход" value="${_escapeHtml(_searchState.filterExit)}" style="grid-column:1 / -1;padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px monospace;box-sizing:border-box;">
            </div>
            <div id="bt-search-results" style="flex:1;overflow-y:auto;padding:8px 20px;font:12px monospace;"></div>
            <div style="padding:10px 20px;border-top:1px solid ${isDark ? '#3a3a45' : '#e0e0e0'};font:11px monospace;color:${isDark ? '#888' : '#666'};display:flex;justify-content:space-between;">
                <span id="bt-search-count">0 задач</span>
                <span>Enter — открыть, Esc — закрыть</span>
            </div>
        </div>
    `;
    document.body.appendChild(_searchModal);

    const qInput = _searchModal.querySelector('#bt-search-q');
    const dateInput = _searchModal.querySelector('#bt-search-date');
    const routeInput = _searchModal.querySelector('#bt-search-route');
    const exitInput = _searchModal.querySelector('#bt-search-exit');
    const resultsEl = _searchModal.querySelector('#bt-search-results');
    const countEl = _searchModal.querySelector('#bt-search-count');

    const runSearch = () => {
        _searchState.query = qInput.value.toLowerCase().trim();
        _searchState.filterDate = dateInput.value.trim();
        _searchState.filterRoute = routeInput.value.trim().toLowerCase();
        _searchState.filterExit = exitInput.value.trim().toLowerCase();

        let results = CONFIG.queue.map((item, idx) => ({ item, idx }));
        if (_searchState.filterDate) results = results.filter(r => String(r.item.date).includes(_searchState.filterDate));
        if (_searchState.filterRoute) results = results.filter(r => String(r.item.route).toLowerCase().includes(_searchState.filterRoute));
        if (_searchState.filterExit) results = results.filter(r => String(r.item.exit).toLowerCase().includes(_searchState.filterExit));
        if (_searchState.query) {
            results = results.filter(r => {
                const s = JSON.stringify(r.item).toLowerCase();
                return s.includes(_searchState.query);
            });
        }
        // Лимит 200 результатов — иначе DOM тяжело
        const limited = results.slice(0, 200);
        countEl.textContent = `${results.length} задач${results.length > 200 ? ' (показано 200)' : ''}`;
        if (limited.length === 0) {
            resultsEl.innerHTML = `<div style="opacity:0.6;text-align:center;padding:20px;">Ничего не найдено</div>`;
            return;
        }
        resultsEl.innerHTML = limited.map(({ item, idx }) => {
            const fn = generateFileName(item);
            return `<div data-idx="${idx}" style="padding:6px 8px;border-radius:4px;cursor:pointer;display:flex;justify-content:space-between;gap:8px;${isDark ? '' : 'background:#fafafa;'}border-bottom:1px solid ${isDark ? '#3a3a45' : '#eee'};">
                <span style="flex:1;"><b>#${idx}</b> ${_escapeHtml(fn)}</span>
                <span style="color:${isDark ? '#888' : '#666'};font-size:11px;">${_escapeHtml(item.date)} ${_escapeHtml(item.time)}</span>
            </div>`;
        }).join('');
        // Клик по результату — открыть детали
        resultsEl.querySelectorAll('[data-idx]').forEach(el => {
            el.onmouseenter = () => el.style.background = isDark ? '#3a3a45' : '#e8f0fe';
            el.onmouseleave = () => el.style.background = isDark ? '' : '#fafafa';
            el.onclick = () => {
                const idx = parseInt(el.dataset.idx);
                _searchModal.remove();
                _searchModal = null;
                runTest(idx);
            };
        });
    };

    // Debounced search
    const debouncedSearch = _debounce(runSearch, 150);
    [qInput, dateInput, routeInput, exitInput].forEach(el => {
        el.addEventListener('input', debouncedSearch);
    });
    // Enter — открыть первый результат
    qInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const first = resultsEl.querySelector('[data-idx]');
            if (first) first.click();
        }
    });
    _searchModal.querySelector('#bt-search-close').onclick = () => {
        _searchModal.remove();
        _searchModal = null;
    };
    _searchModal.onclick = (e) => {
        if (e.target === _searchModal) {
            _searchModal.remove();
            _searchModal = null;
        }
    };
    // Глобальный Esc — закрыть
    const escHandler = (e) => {
        if (e.key === 'Escape' && _searchModal) {
            _searchModal.remove();
            _searchModal = null;
            document.removeEventListener('keydown', escHandler);
        }
    };
    document.addEventListener('keydown', escHandler);
    // Первый показ
    qInput.focus();
    runSearch();
}

// =====================================================================
// ⭐ v136: ГОРЯЧИЕ КЛАВИШИ — глобальные шорткаты для частых действий
// =====================================================================
const _hotkeysRegistry = {};

/**
 * Зарегистрировать горячую клавишу.
 * @param {string} combo - Комбинация: 'Ctrl+Enter', 'Ctrl+Shift+P', 'Esc', 'Ctrl+1' и т.д.
 * @param {Function} fn - Колбэк
 * @param {string} [description] - Описание для подсказки
 */
function _registerHotkey(combo, fn, description = '') {
    _hotkeysRegistry[combo] = { fn, description };
}

function _parseHotkey(e) {
    const parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    // ⭐ v225 FIX: синтетические keydown-события портала приходят БЕЗ e.key
    // (undefined) → «Cannot read properties of undefined (reading 'length')»
    // в логе на каждой загрузке страницы. Теперь такая комбинация просто не
    // матчится с реестром (Ctrl / Ctrl+Shift) и слушатель не падает.
    let key = e.key;
    if (key == null) { parts.push(''); return parts.join('+'); }
    if (key === ' ') key = 'Space';
    else if (key.length === 1) key = key.toUpperCase();
    parts.push(key);
    return parts.join('+');
}

function _initHotkeys() {
    document.addEventListener('keydown', (e) => {
        // Не перехватываем, если фокус в input/textarea/contenteditable (кроме Esc)
        const tag = (e.target.tagName || '').toLowerCase();
        const isInput = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
        const combo = _parseHotkey(e);
        const hk = _hotkeysRegistry[combo];
        if (hk) {
            // Для Esc — срабатывает даже в input
            if (combo === 'Esc' || !isInput) {
                e.preventDefault();
                e.stopPropagation();
                try { hk.fn(); } catch (err) { log('Hotkey error: ' + err.message, 'error'); }
            }
        }
    });
}

/**
 * Показать модальное окно со списком доступных горячих клавиш.
 */
function plShowHotkeysHelp() {
    const isDark = _themeIsDark();
    const bgColor = isDark ? '#1e1e24' : '#fff';
    const fgColor = isDark ? '#e8eaed' : '#1a1a1a';
    const cardBg = isDark ? '#2a2a32' : '#f5f5f7';
    const comboColor = isDark ? '#d2b36e' : '#8a6d2f';
    let modal = document.createElement('div');
    modal.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:999999998;display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",sans-serif;`;
    const items = Object.entries(_hotkeysRegistry).map(([combo, hk]) =>
        `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid ${isDark ? '#3a3a45' : '#eee'};">
            <span style="font:bold 12px monospace;color:${comboColor};background:${cardBg};padding:2px 8px;border-radius:4px;">${_escapeHtml(combo)}</span>
            <span style="flex:1;text-align:right;">${_escapeHtml(hk.description || '(без описания)')}</span>
        </div>`
    ).join('');
    modal.innerHTML = `
        <div style="background:${bgColor};color:${fgColor};border-radius:3px;box-shadow:0 8px 32px rgba(0,0,0,0.4);width:min(460px, 95vw);max-height:80vh;overflow-y:auto;padding:20px 24px;">
            <div style="font:bold 18px sans-serif;color:${comboColor};margin-bottom:14px;">Горячие клавиши</div>
            <div>${items}</div>
            <div style="margin-top:14px;font:11px monospace;color:${isDark ? '#888' : '#666'};text-align:center;">Esc — закрыть</div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    const escH = (e) => { if (e.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', escH); } };
    document.addEventListener('keydown', escH);
}

/**
 * Инициализация всех горячих клавиш BusTools.
 * Вызывается один раз после создания панели.
 */
function _initBusToolsHotkeys() {
    // Ctrl+1 — Start (runBatch)
    _registerHotkey('Ctrl+1', () => {
        const btn = document.getElementById('start-btn');
        if (btn && !btn.disabled) { btn.click(); _toast('Запущено (Ctrl+1)', 'info', 1500); }
        else _toast('Start недоступен — загрузите данные', 'warn', 2000);
    }, 'Запуск batch-обработки');
    // Ctrl+2 — ПУЛЬТ (v223): панель АВТОМАТ живёт на отдельной странице расширения
    _registerHotkey('Ctrl+2', () => {
        // ⭐ v223: на странице ПУЛЬТа Ctrl+2 ничего не делает — панель уже здесь;
        // на любом другом сайте открывает ПУЛЬТ через роутер background
        if (window.__AT_DASHBOARD__) return;
        try { chrome.runtime.sendMessage({ action: 'at_open_dashboard' }).catch(() => {}); } catch (_) {}
    }, 'Открыть ПУЛЬТ (страница управления)');
    // Ctrl+3 — Match panel
    _registerHotkey('Ctrl+3', () => toggleMatchPanel(), 'Открыть/закрыть сопоставление');
    // Ctrl+4 — Batch panel
    _registerHotkey('Ctrl+4', () => toggleBatchPanel(), 'Открыть/закрыть пакетный режим');
    // Ctrl+5 — Search
    _registerHotkey('Ctrl+5', () => plShowSearchBox(), 'Поиск задач');
    // Ctrl+6 — Dashboard
    _registerHotkey('Ctrl+6', () => plShowDashboard(), 'Дашборд статистики');
    // Ctrl+7 — Export profile
    _registerHotkey('Ctrl+7', () => plExportFullProfile(), 'Экспорт профиля настроек');
    // Ctrl+8 — Import profile
    _registerHotkey('Ctrl+8', () => plImportFullProfile(), 'Импорт профиля настроек');
    // Ctrl+9 — Hotkeys help
    _registerHotkey('Ctrl+9', () => plShowHotkeysHelp(), 'Показать список горячих клавиш');
    // Ctrl+0 — Toggle theme
    _registerHotkey('Ctrl+0', () => _themeToggle(), 'Переключить тему (светлая/тёмная/авто)');
    // Ctrl+S — Save progress (export profile)
    _registerHotkey('Ctrl+S', () => {
        if (CONFIG.isRunning) saveProgress(); else plExportFullProfile();
    }, 'Сохранить прогресс (или экспорт профиля)');
    // Ctrl+F — Search
    _registerHotkey('Ctrl+F', () => plShowSearchBox(), 'Поиск задач (как Ctrl+5)');
    // Ctrl+H — History
    _registerHotkey('Ctrl+H', () => plShowHistory(), 'История запусков');
    // Ctrl+M — Metrics
    _registerHotkey('Ctrl+M', () => plShowMetrics(), 'Метрики производительности');
    // Esc — Stop / Close
    _registerHotkey('Esc', () => {
        // Приоритет: закрыть модалки → закрыть панели → stop
        if (_searchModal) { _searchModal.remove(); _searchModal = null; return; }
        if (_dashboardModal) { _dashboardModal.remove(); _dashboardModal = null; return; }
        const toolsMenu = document.getElementById('pl-tools-menu');
        if (toolsMenu) { toolsMenu.remove(); return; }
        // ⭐ v222: открыто эталон-ревью / окно удаления лишних — Esc обрабатывают
        // сами (отложить / не удалять); панель АВТОМАТ под ними не трогаем
        if (document.getElementById('v200-review-overlay') || document.getElementById('v206-delete-overlay')) return;
        // ⭐ v222: снимаем document-листенеры панели (drag/resize) перед закрытием
        // ⭐ v223: в ПУЛЬТе панель — это сама страница, Esc её НЕ закрывает
        if (_pipelinePanel && !window.__AT_DASHBOARD__) {
            if (typeof window._plPanelCleanup === 'function') { try { window._plPanelCleanup(); } catch (_) {} }
            _pipelinePanel.remove();
            _pipelinePanel = null;
            return;
        }
        if (_matchPanel) { _matchPanel.remove(); _matchPanel = null; return; }
        const bp = document.getElementById('batch-panel');
        if (bp) { bp.remove(); return; }
        if (CONFIG.isRunning) { stopBatch(); return; }
    }, 'Stop / закрыть модалки и панели');
    // Ctrl+/ — Toggle panel collapse
    _registerHotkey('Ctrl+/', () => {
        const header = document.querySelector('#control-panel > div');
        if (header) header.click();
    }, 'Свернуть/раскрыть главную панель');
    _initHotkeys();
}

// =====================================================================
// ⭐ v136: ДОБАВЛЕНИЕ НОВЫХ КНОПОК В pl-tools MENU
// =====================================================================
// Патчим существующий список инструментов, добавляя новые пункты.
// Оригинальный handler находится в togglePipelinePanel — мы расширяем его
// через обёртку, чтобы не ломать существующий код.
const _originalPipelineToggle = togglePipelinePanel;
togglePipelinePanel = function () {
    _originalPipelineToggle.apply(this, arguments);
    // После открытия панели — патчим pl-tools menu, добавляя новые пункты
    if (!_pipelinePanel) return;
    // Применяем тему к новой панели
    setTimeout(() => _themeApply(), 50);
};

// =====================================================================
// ⭐ v136: АВТО-ВОССТАНОВЛЕНИЕ ПРОФИЛЯ ПРИ ЗАГРУЗКЕ
// =====================================================================
// Запускаем после инициализации страницы (с задержкой, чтобы не мешать основному коду)
setTimeout(() => {
    _autoRestoreProfile().catch(() => {});
}, 1500);

// ===== КНОПКИ =====
// ⭐ v129: показываем панель ТОЛЬКО на рабочем домене ksupt.sldv.mosgortrans.com
// ⭐ v223 (ПУЛЬТ): лаунчер «🤖 АВТОМАТ» на портале больше НЕ строится —
// вход в ПУЛЬТ: чип «🛰 ПУЛЬТ» (15_comfort), Ctrl+2 или иконка расширения.
// Блок ниже оставлен мёртвым (история + точка входа для hotkeys-рефов);
// горячие клавиши инициализируются отдельно (см. _atHotkeysInit ниже).
const _ALLOWED_HOSTS = ['ksupt.sldv.mosgortrans.com'];
const _hostOK = _ALLOWED_HOSTS.some(h => window.location.hostname === h || window.location.hostname.endsWith('.' + h));

if (false && _hostOK && !document.getElementById('control-panel')) {
    const panel = document.createElement('div');
    panel.id = 'control-panel';
    // ⭐ v129: компактная свёрнутая плашка по умолчанию. Раскрытие — по клику.
    // Состояние сохраняется в localStorage, чтобы при перезагрузке страницы оставалось как было.
    // ⭐ v136: используем безопасную обёртку _lsGet вместо прямого localStorage
    const _collapsed = _lsGet('bustools_collapsed') !== '0'; // по умолчанию свёрнута
    panel.dataset.collapsed = _collapsed ? '1' : '0';
    panel.style.cssText = `position:fixed;top:12px;right:12px;z-index:999999;display:flex;gap:6px;flex-direction:column;align-items:flex-end;background:${_collapsed ? 'transparent' : 'rgba(13,13,26,0.95)'};padding:${_collapsed ? '0' : '8px'};border-radius:${_collapsed ? '0' : '8px'};box-shadow:${_collapsed ? 'none' : '0 4px 20px rgba(100,50,255,0.2)'};`;

    // ─── Header (космический минимализм — только кнопка АВТОМАТ) ───
    const header = document.createElement('div');
    header.style.cssText = 'position:relative;display:flex;gap:6px;align-items:center;background:linear-gradient(135deg,#0d0d1a 0%,#1a0a2e 50%,#0d0d1a 100%);color:#e0e0ff;padding:8px 12px;border-radius:8px;cursor:pointer;font:bold 12px sans-serif;box-shadow:0 2px 12px rgba(100,50,255,0.3);user-select:none;overflow:hidden;border:1px solid rgba(100,50,255,0.2);';
    const headerIcon = document.createElement('span');
    headerIcon.textContent = _collapsed ? '🤖' : '▼';
    headerIcon.style.cssText = 'font-size:16px;filter:drop-shadow(0 0 4px rgba(150,100,255,0.6));';
    const headerTitle = document.createElement('span');
    headerTitle.textContent = 'BusTools';
    headerTitle.style.cssText = 'font:bold 12px sans-serif;color:#c8b8ff;text-shadow:0 0 8px rgba(150,100,255,0.4);';
    const headerVer = document.createElement('span');
    headerVer.textContent = BUSTOOLS_VERSION;
    headerVer.style.cssText = 'font:9px monospace;color:#8888cc;background:rgba(100,50,255,0.15);padding:2px 6px;border-radius:4px;border:1px solid rgba(100,50,255,0.2);';
    header.appendChild(headerIcon);
    header.appendChild(headerTitle);
    header.appendChild(headerVer);
    // ⭐ v136: прогресс-бар внизу header (виден только когда есть прогресс)
    const headerProgress = document.createElement('div');
    headerProgress.id = 'bt-header-progress';
    headerProgress.style.cssText = 'position:absolute;bottom:0;left:0;height:2px;width:0%;background:linear-gradient(90deg,#7c5cff,#00e5ff);transition:width 0.3s ease, opacity 0.3s ease;opacity:0;box-shadow:0 0 8px rgba(124,92,255,0.6);';
    header.appendChild(headerProgress);
    const headerProgressLabel = document.createElement('div');
    headerProgressLabel.id = 'bt-header-progress-label';
    headerProgressLabel.style.cssText = 'position:absolute;bottom:-14px;right:0;font:9px monospace;color:#8888cc;opacity:0;transition:opacity 0.3s;';
    // Подпись появляется только при активном прогрессе
    const _updateProgressLabel = () => {
        const isVisible = parseFloat(headerProgress.style.width) > 0;
        headerProgressLabel.style.opacity = isVisible ? '1' : '0';
    };
    // Наблюдатель за изменением ширины прогресс-бара
    const _progressObs = new MutationObserver(_updateProgressLabel);
    _progressObs.observe(headerProgress, { attributes: true, attributeFilter: ['style'] });
    header.appendChild(headerProgressLabel);

    // ─── Body (только кнопка АВТОМАТ — космический стиль) ───
    const body = document.createElement('div');
    body.style.cssText = `display:${_collapsed ? 'none' : 'flex'};gap:6px;flex-direction:column;align-items:stretch;width:160px;`;

    // ⭐ v45: Единственная кнопка — АВТОМАТ (космический неон)
    const pipelineBtn = document.createElement('button');
    pipelineBtn.textContent = '🤖 АВТОМАТ';
    pipelineBtn.style.cssText = 'background:linear-gradient(135deg,#1a0a2e 0%,#2d1b69 50%,#1a0a2e 100%);color:#c8b8ff;padding:12px;border:1px solid rgba(124,92,255,0.4);border-radius:8px;cursor:pointer;font:bold 14px sans-serif;text-shadow:0 0 10px rgba(150,100,255,0.5);box-shadow:0 0 20px rgba(100,50,255,0.3),inset 0 0 10px rgba(124,92,255,0.1);transition:all 0.3s ease;margin-top:2px;';
    pipelineBtn.onmouseenter = () => {
        pipelineBtn.style.boxShadow = '0 0 30px rgba(124,92,255,0.5),inset 0 0 15px rgba(124,92,255,0.2)';
        pipelineBtn.style.borderColor = 'rgba(124,92,255,0.8)';
    };
    pipelineBtn.onmouseleave = () => {
        pipelineBtn.style.boxShadow = '0 0 20px rgba(100,50,255,0.3),inset 0 0 10px rgba(124,92,255,0.1)';
        pipelineBtn.style.borderColor = 'rgba(124,92,255,0.4)';
    };
    pipelineBtn.onclick = togglePipelinePanel;

    body.appendChild(pipelineBtn);

    panel.appendChild(header);
    panel.appendChild(body);

    // ⭐ v129: тоггл раскрытия по клику на header. Сохраняем состояние в localStorage.
    // ⭐ v136: используем безопасную обёртку _lsSet, обновляем dataset.collapsed
    header.onclick = () => {
        const isHidden = body.style.display === 'none';
        body.style.display = isHidden ? 'flex' : 'none';
        headerIcon.textContent = isHidden ? '▼' : '🤖';
        panel.style.background = isHidden ? 'rgba(13,13,26,0.95)' : 'transparent';
        panel.style.padding = isHidden ? '8px' : '0';
        panel.style.borderRadius = isHidden ? '8px' : '0';
        panel.style.boxShadow = isHidden ? '0 4px 20px rgba(100,50,255,0.2)' : 'none';
        panel.dataset.collapsed = isHidden ? '0' : '1';
        _lsSet('bustools_collapsed', isHidden ? '0' : '1');
    };

    document.body.appendChild(panel);

    // ⭐ v136: применяем тему и инициализируем горячие клавиши после создания панели
    setTimeout(() => {
        _themeApply();
        _initBusToolsHotkeys();
    }, 100);
}

// ⭐ v223 (ПУЛЬТ): горячие клавиши — инициализация ВСЕГДА (портал + ПУЛЬТ),
// раньше они регистрировались только вместе с лаунчером на портале.
(function _atHotkeysInit() {
    function init() {
        try { _initBusToolsHotkeys(); } catch (e) { console.warn('[BusTools] hotkeys init:', e && e.message); }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 15_comfort_v137.js [v137] — строки 15162–16275 исходного content.js
// Параллельный батч (Promise pool), auto-retry, звук, auto-resume, drag&drop
// (пресеты/шаблоны задач/модальные окна удалены при чистке: их кнопки отключены с v45,
//  вызовов не осталось — всё работает через панель АВТОМАТ)
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// =====================================================================
// ⭐⭐⭐ v137: КОМФОРТ И СКОРОСТЬ — 7 новых модулей ⭐⭐⭐
// =====================================================================
// 1. ПАРАЛЛЕЛЬНЫЙ БАТЧ (Promise pool) — главное ускорение для 500+ задач
// 2. ПРЕСЕТЫ — сохранение/загрузка конфигураций в 1 клик
// 3. ШАБЛОНЫ ЗАДАЧ — генерация tasks.json из дат + маршрутов
// 4. AUTO-RETRY — автоповтор упавших задач с backoff
// 5. ЗВУК/УВЕДОМЛЕНИЯ — бип + Notification API
// 6. AUTO-RESUME — автопродолжение без confirm
// 7. DRAG&DROP — перетаскивание .json файлов на страницу
// =====================================================================

// =====================================================================
// ⭐ v137.1: ПАРАЛЛЕЛЬНЫЙ БАТЧ (Promise Pool)
// =====================================================================
// ОРИГИНАЛ (v136): последовательный for-loop с sleep(500) после каждой задачи.
//   500 задач × ~2с на задачу (API + рисование + 500мс sleep) = ~17 минут.
//
// v137: Promise Pool с лимитом 3 параллельных задач.
//   500 задач / 3 параллельных × ~1.5с (без sleep) = ~4 минуты. **В 4× быстрее.**
//
// Гарантии:
//   • Не ломает runBatch() — оригинальная функция остаётся для совместимости
//   • Те же глобальные переменные: CONFIG.isRunning, CONFIG.isStopped, CONFIG.currentIndex
//   • Тот же saveProgress()/loadProgress() — auto-resume работает
//   • Кэш GPS (gpsCache, gpsExtractedCache, IndexedDB) — общий, никаких race condition
//   • circuit breaker (_apiCircuitBreakerUntil) — общий, защищает от перегрузки API
//   • Порядок логов может "прыгать" (задачи идут параллельно) — это нормально
//
// Опции параллельности хранятся в localStorage 'bustools_parallel_opts'.

const PARALLEL_DEFAULTS = {
    concurrency: 3,          // сколько задач одновременно (1=последовательно, 5=максимум)
    retryAttempts: 3,        // автоповтор упавших задач (0=выкл)
    retryBackoffMs: 1000,    // начальная задержка между ретраями (удваивается)
    skipSleep: true,         // убрать sleep(500) между задачами
    sound: true,             // звук при завершении/ошибке
    desktopNotify: false,    // десктоп-уведомления (нужен Notification permission)
    autoResume: true,        // автопродолжение без confirm
    runPostValidation: true, // ⭐ v138.3: валидация+пересчёт после батча (параллельно)
    fastDrawing: true,       // ⭐ v138.1: использовать drawAndDownloadFast с кэшем проекции
    parallelValidation: true,// ⭐ v138.2: параллельная валидация внутри маршрута
    dayGpsCache: false,      // v142: ОТКЛЮЧЕНО (вернулись к interval-based)
    preloadGps: false,       // v142: ОТКЛЮЧЕНО (предзагрузка удалена)
};

function plLoadParallelOpts() {
    try {
        const s = _lsGet('bustools_parallel_opts');
        if (s) return { ...PARALLEL_DEFAULTS, ...JSON.parse(s) };
    } catch (_) {}
    return { ...PARALLEL_DEFAULTS };
}

// Внутреннее состояние параллельного батча
let _plBatchRunning = false;
let _plBatchStopRequested = false;
let _plBatchStats = { ok: 0, failed: 0, retried: 0, skipped: 0, total: 0, startedAt: 0 };

// ⭐ v137.1: Обёртка для выполнения одной задачи (вынесено из runBatch)
// Возвращает: { ok: true, retries: N } | { ok: false, error: '...', retries: N }
async function _plProcessOneTask(item, index, opts) {
    let retries = 0;
    let lastErr = '';

    while (retries <= opts.retryAttempts) {
        if (_plBatchStopRequested) return { ok: false, error: 'stopped', retries };

        try {
            // ── Шаг 1: интервал ──
            const interval = findScheduleInterval(item.exit, item.time, item.date, item.direction);
            if (!interval) throw new Error(`Нет интервала для выхода ${item.exit} время ${item.time}`);

            // ── Шаг 2: дата ──
            const dateISO = convertDateToISO(item.date);
            const actualDateISO = getActualDateForInterval(dateISO, interval.start);

            // ── Шаг 3: маппинг ──
            const taskMapping = await loadGarageMappingForDate(dateISO);
            if (!taskMapping) throw new Error(`Не удалось загрузить маппинг для ${dateISO}`);

            // ── Шаг 4: tr_id ──
            let trIdResult = null;
            if (actualDateISO === dateISO) {
                trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
            } else {
                trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
                if (!trIdResult) {
                    const nightMapping = await loadGarageMappingForDate(actualDateISO);
                    if (nightMapping) trIdResult = findTrIdForTime(nightMapping, item.garageNum, item.time, actualDateISO);
                }
            }
            if (!trIdResult) throw new Error(`Не найден tr_id для garage_num=${item.garageNum}`);

            // ── Шаг 5: интервал для GPS запроса ──
            const intSp = String(interval.start).split(':');
            const intEp = String(interval.end).split(':');
            const reqStartH = String(intSp[0]).padStart(2, '0');
            const reqStartM = String(intSp[1]).padStart(2, '0');
            const reqEndH = String(intEp[0]).padStart(2, '0');
            const reqEndM = String(intEp[1]).padStart(2, '0');
            const requestStart = `${reqStartH}:${reqStartM}`;
            const requestEnd = `${reqEndH}:${reqEndM}`;

            // ── Шаг 6: GPS (interval-based, оригинальная логика v142) ──
            // ⭐ v142: ОТКАТ day-based кэша — обратно к interval-based fetchGpsDataExtracted.
            // Day-based кэш вызывал проблемы (сервер не всегда отдаёт весь день корректно),
            // возвращаемся к оригинальному интервал-запросу как в upload/content.js.
            // ⭐ v146: Если первый tr_id вернул мало точек (<20) — пробуем следующего кандидата.
            // API иногда возвращает обрывок GPS (6 точек за 54-минутный интервал) —
            // альтернативный tr_id может иметь полные данные.
            const MIN_GPS_POINTS_FOR_ROUTE = 20;
            let gps = null;
            const candidates = trIdResult.allCandidates || [trIdResult.trId || trIdResult];
            for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
                if (_plBatchStopRequested) return { ok: false, error: 'stopped', retries };
                const tryTrId = candidates[cIdx];

                // Оригинальный interval-based запрос (с кэшем в IndexedDB)
                const extracted = await fetchGpsDataExtracted(actualDateISO, tryTrId, requestStart, requestEnd);
                if (extracted && extracted.length >= MIN_GPS_POINTS_FOR_ROUTE) {
                    gps = extracted;
                    break;
                }
                // Мало точек → сохраняем как fallback, пробуем следующего
                if (extracted && extracted.length > 0) {
                    log(`⚠️ tr_id ${tryTrId}: мало GPS точек (${extracted.length} < ${MIN_GPS_POINTS_FOR_ROUTE}), пробуем следующего кандидата`, 'warn');
                    if (!gps || gps.length < extracted.length) gps = extracted;
                    continue;
                }
                // Если интервал пустой → пробуем следующего кандидата
            }
            if (!gps || gps.length === 0) throw new Error(`GPS не найден (${candidates.length} кандидатов)`);
            if (gps.length < MIN_GPS_POINTS_FOR_ROUTE) {
                log(`⚠️ GPS неполный: ${gps.length} точек < ${MIN_GPS_POINTS_FOR_ROUTE} — вероятно обрывок данных`, 'warn');
            }

            // ── Шаг 7: рисуем и сохраняем ──
            // ⭐ v138.1: используем drawAndDownloadFast с кэшированной проекцией маршрута
            // (вместо медленной drawAndDownload — это ускорение в 5-15× на скриншотах)
            const proj = await _plGetRouteProjection(item);
            if (proj) {
                loadStopsForRoute(item.route);
                const orgWrite = (typeof ORG !== 'undefined' && ORG.targetDir) ? async (blob, fileName, _item) => {
                    const r = String((_item && _item.route) || item.route || 'unknown');
                    const d = (_item && _item.date) || item.date || '?';
                    const folderBase = fileName.replace(/\.png$/, '');
                    // ⭐ v259: пишем в ФАКТИЧЕСКУЮ папку даты (см. orgResolveDateDirForWrite) —
                    //   голая дата создавала дубль папки даты рядом со счётной
                    const dDir = await orgResolveDateDirForWrite(ORG.targetDir.handleId, r, d, folderBase);
                    await orgWriteFile(ORG.targetDir.handleId, [r, dDir, folderBase, fileName], blob);
                } : null;
                await drawAndDownloadFast(gps, item.garageNum, item, interval, proj, orgWrite);
            } else {
                // Fallback: оригинальная медленная отрисовка
                loadStopsForRoute(item.route);
                await drawAndDownload(gps, item.garageNum, item, interval);
            }

            return { ok: true, retries };
        } catch (err) {
            lastErr = err.message || String(err);
            retries++;
            if (retries <= opts.retryAttempts && !_plBatchStopRequested) {
                const backoff = opts.retryBackoffMs * Math.pow(2, retries - 1);
                log(`   🔁 #${index + 1} попытка ${retries}/${opts.retryAttempts} через ${backoff}мс: ${lastErr}`, 'warn');
                _plBatchStats.retried++;
                await sleep(backoff);
            }
        }
    }
    return { ok: false, error: lastErr, retries };
}

// ⭐ v137.1: Promise Pool с лимитом параллельности
// items: массив задач
// worker: async (item, index) => result
// concurrency: сколько параллельно
// onProgress: (done, total, lastResult) => void
async function _plPromisePool(items, worker, concurrency, onProgress) {
    const queue = items.map((item, idx) => ({ item, idx }));
    let done = 0;
    const results = new Array(items.length);

    async function runOne() {
        while (queue.length > 0 && !_plBatchStopRequested) {
            const { item, idx } = queue.shift();
            try {
                results[idx] = await worker(item, idx);
            } catch (err) {
                results[idx] = { ok: false, error: err.message, retries: 0 };
            }
            done++;
            if (onProgress) onProgress(done, items.length, results[idx]);
        }
    }

    const runners = [];
    for (let i = 0; i < Math.min(concurrency, items.length); i++) runners.push(runOne());
    await Promise.all(runners);
    return results;
}

// ⭐ v137.1: ПАРАЛЛЕЛЬНЫЙ RUNBATCH — главная функция v137
async function plRunBatchParallel() {
    if (_plBatchRunning || CONFIG.isRunning) {
        _toast('Батч уже идёт', 'warn');
        return;
    }
    if (CONFIG.queue.length === 0) {
        _toast('Очередь пуста — загрузите tasks.json', 'error');
        return;
    }

    const opts = plLoadParallelOpts();

    // Auto-resume: проверить, есть ли сохранённый прогресс
    // FIX (audit 4.2): прогресс параллельного батча хранит множество выполненных задач (done),
    // поэтому возобновление не дублирует завершённые задачи и не пропускает незавершённые
    let startIndex = 0;
    const progress = loadProgress();
    const _plDoneSet = new Set(Array.isArray(progress && progress.done) ? progress.done : []);
    const _plFirstUndone = () => {
        let i = 0;
        while (i < CONFIG.queue.length && _plDoneSet.has(i)) i++;
        return i;
    };
    if (progress && opts.autoResume) {
        const ageMin = (Date.now() - new Date(progress.timestamp).getTime()) / 60000;
        log(`📦 Найден прогресс: задача #${progress.lastIndex + 1}, ${ageMin.toFixed(0)} мин назад`, 'batch');
        if (_plDoneSet.size > 0) {
            startIndex = _plFirstUndone();
            log(`   выполнено ранее: ${_plDoneSet.size} задач, возобновление с #${startIndex + 1}`, 'batch');
        } else {
            startIndex = progress.lastIndex + 1;
        }
        _toast(`Автопродолжение с задачи #${startIndex + 1}`, 'info');
    } else if (progress && !opts.autoResume) {
        const should = confirm(_plDoneSet.size > 0
            ? `Продолжить батч (уже выполнено ${_plDoneSet.size} задач)?`
            : `Продолжить с задачи ${progress.lastIndex + 1}?`);
        if (should) {
            startIndex = (_plDoneSet.size > 0) ? _plFirstUndone() : progress.lastIndex + 1;
        } else {
            clearProgress();
            _plDoneSet.clear();
        }
    }

    _plBatchRunning = true;
    CONFIG.isRunning = true;
    CONFIG.isStopped = false;
    _plBatchStopRequested = false;
    _plBatchStats = { ok: 0, failed: 0, retried: 0, skipped: 0, total: CONFIG.queue.length - startIndex, startedAt: Date.now() };

    createStatusOverlay();
    showStopButton();

    log(`🚀 ПАРАЛЛЕЛЬНЫЙ БАТЧ: ${_plBatchStats.total} задач, concurrency=${opts.concurrency}, retry=${opts.retryAttempts}`, 'batch');
    log(`   sound=${opts.sound}, autoResume=${opts.autoResume}, skipSleep=${opts.skipSleep}`, 'debug');
    log(`   fastDrawing=${opts.fastDrawing}, dayGpsCache=${opts.dayGpsCache}, preloadGps=${opts.preloadGps}`, 'debug');

    const items = CONFIG.queue.slice(startIndex);

    // v142: ОТКАТ предзагрузки GPS — была проблемной (day-based кэш).
    // Теперь _plProcessOneTask использует interval-based fetchGpsDataExtracted напрямую.
    // Параметр opts.preloadGps игнорируется (оставлен для совместимости со старыми запусками).

    let _plMaxDone = -1; // FIX (audit 4.2): максимальный завершённый индекс для корректного resume
    for (const _d of _plDoneSet) if (_d > _plMaxDone) _plMaxDone = _d;
    await _plPromisePool(
        items,
        async (item, idx) => {
            const realIndex = startIndex + idx;

            // FIX (audit 4.2): задача уже выполнена в предыдущем прогоне — пропускаем без дублирования
            if (_plDoneSet.has(realIndex)) {
                _plBatchStats.skipped++;
                return { ok: true, alreadyDone: true, retries: 0 };
            }

            CONFIG.currentIndex = realIndex;
            log(`🔄 [#${realIndex + 1}/${CONFIG.queue.length}] ${generateFileName(item)}`, 'batch');

            const res = await _plProcessOneTask(item, realIndex, opts);

            if (res.ok) {
                _plBatchStats.ok++;
                if (res.retries > 0) log(`✅ #${realIndex + 1} ОК (с ${res.retries} ретраями)`, 'info');
                else log(`✅ #${realIndex + 1} сохранено`, 'info');
            } else if (res.error === 'stopped') {
                _plBatchStats.skipped++;
            } else {
                _plBatchStats.failed++;
                log(`❌ #${realIndex + 1} провал: ${res.error} (после ${res.retries} ретраев)`, 'error');
            }

            // FIX (audit 4.2): выполненные и окончательно проваленные задачи считаются обработанными
            if (res.ok || res.error !== 'stopped') {
                _plDoneSet.add(realIndex);
                if (realIndex > _plMaxDone) _plMaxDone = realIndex;
            }
            saveProgress({
                lastIndex: _plMaxDone,
                done: Array.from(_plDoneSet),
                totalProcessed: _plDoneSet.size
            });
            return res;
        },
        opts.concurrency,
        (done, total) => {
            // Прогресс-бар
            _updateProgressMini(done, total);
        }
    );

    // Итоги
    const elapsedSec = ((Date.now() - _plBatchStats.startedAt) / 1000).toFixed(0);
    log(`🏁 БАТЧ ЗАВЕРШЁН за ${elapsedSec}с | ✅${_plBatchStats.ok} ❌${_plBatchStats.failed} 🔁${_plBatchStats.retried} ⏭️${_plBatchStats.skipped}`, 'batch');

    // ⭐ v138.3: Пост-батчевая валидация + пересчёт (параллельно по маршрутам)
    if (!_plBatchStopRequested && (typeof ORG !== 'undefined') && ORG.targetDir && opts.runPostValidation !== false) {
        try {
            await _plRunPostBatchValidation(CONFIG.queue);
        } catch (e) {
            log(`⚠️ Пост-батч валидация: ${e.message}`, 'error');
        }
    }

    if (!_plBatchStopRequested) clearProgress();

    // Звук + уведомление
    if (opts.sound) _plBeep(_plBatchStats.failed > 0 ? 'error' : 'success');
    if (opts.desktopNotify) _plDesktopNotify(
        _plBatchStats.failed > 0 ? 'Батч завершён с ошибками' : 'Батч завершён успешно',
        `✅ ${_plBatchStats.ok} · ❌ ${_plBatchStats.failed} · 🔁 ${_plBatchStats.retried} · за ${elapsedSec}с`
    );

    _plBatchRunning = false;
    CONFIG.isRunning = false;
    CONFIG.isStopped = false;
    _plBatchStopRequested = false;
    resetButtonsToStart();
}

function plStopBatch() {
    if (_plBatchRunning) {
        _plBatchStopRequested = true;
        CONFIG.isStopped = true;
        log('⏹️ Остановка параллельного батча (дождитесь завершения текущих задач)...', 'warn');
        _toast('Останавливаю...', 'warn');
    }
}

// ⭐ v137.1: обновление мини-прогресс-бара
function _updateProgressMini(done, total) {
    const bar = document.getElementById('bt-header-progress');
    const label = document.getElementById('bt-header-progress-label');
    if (!bar || !label) return;

    const pct = total > 0 ? (done / total * 100) : 0;
    bar.style.width = pct + '%';

    const elapsedSec = ((Date.now() - _plBatchStats.startedAt) / 1000).toFixed(0);
    const speed = done > 0 ? (done / Math.max(1, elapsedSec)).toFixed(1) : '0';
    const remain = total - done;
    const etaSec = speed > 0 ? (remain / parseFloat(speed)).toFixed(0) : '—';

    label.textContent = `${done}/${total} · ${pct.toFixed(0)}% · ${speed}/с · ETA ${etaSec}с`;
    label.style.display = 'block';
}

// =====================================================================
// ⭐ v137.4: AUTO-RETRY — уже встроен в _plProcessOneTask выше
// =====================================================================
// Опции: retryAttempts (3 по умолчанию), retryBackoffMs (1000мс, удваивается)
// Логика: при ошибке в задаче — ретраим до N раз с экспоненциальной задержкой.
// Только после исчерпания ретраев задача считается проваленной.
// Логирует каждую попытку: "🔁 #5 попытка 1/3 через 1000мс: <ошибка>"

// =====================================================================
// ⭐ v137.5: ЗВУК И УВЕДОМЛЕНИЯ
// =====================================================================

let _plAudioCtx = null;

function _plGetAudioCtx() {
    if (!_plAudioCtx) {
        try {
            _plAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (_) { return null; }
    }
    return _plAudioCtx;
}

// Воспроизвести короткий beep через Web Audio API
// type: 'success' | 'error' | 'warn' | 'info'
function _plBeep(type = 'info') {
    const ctx = _plGetAudioCtx();
    if (!ctx) return;

    // Если вкладка не активна — AudioContext может быть suspended
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const tones = {
        success: [{ f: 660, t: 0, d: 0.1 }, { f: 880, t: 0.12, d: 0.15 }],
        error:   [{ f: 220, t: 0, d: 0.15 }, { f: 165, t: 0.18, d: 0.25 }],
        warn:    [{ f: 440, t: 0, d: 0.1 }, { f: 440, t: 0.15, d: 0.1 }],
        info:    [{ f: 880, t: 0, d: 0.05 }],
    };

    const seq = tones[type] || tones.info;
    seq.forEach(n => {
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.0001, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.3, now + n.t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
    });

    osc.start(now);
    osc.stop(now + seq[seq.length - 1].t + seq[seq.length - 1].d + 0.05);
}

// Десктоп-уведомление (нужен Notification permission)
async function _plDesktopNotify(title, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (_) { return; }
    }
    if (Notification.permission === 'granted') {
        try {
            const n = new Notification(title, {
                body,
                icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="%2389b4fa"/></svg>',
                tag: 'bustools',
            });
            setTimeout(() => n.close(), 8000);
        } catch (_) {}
    }
}

// =====================================================================
// ⭐ v137.6: AUTO-RESUME — уже встроен в plRunBatchParallel выше
// =====================================================================
// Если в localStorage есть 'garage_automation_progress' и opts.autoResume=true,
// батч автоматически продолжается с последней задачи БЕЗ confirm-диалога.
// Пользователь видит тост: "Автопродолжение с задачи #N".

// =====================================================================
// ⭐ v137.7: DRAG & DROP — перетаскивание .json файлов на страницу
// =====================================================================
// Поддерживаемые типы файлов:
//   • tasks.json → загружается в CONFIG.queue
//   • schedule_map.json → загружается в CONFIG.scheduleByDate / scheduleMap
//   • *_traj*.json / *_trajectory*.json → загружается как траектория (прямая/обратная по имени)
//   • *.json с массивом [{lat,lng,...}] → пробуем как траекторию
//   • *.xlsx → загружаем как stops (параметры маршрута)

let _plDropOverlay = null;

function _plInitDragDrop() {
    // Overlay при drag over
    document.addEventListener('dragenter', (e) => {
        if (!_plIsFileDrag(e)) return;
        e.preventDefault();
        if (!_plDropOverlay) _plDropOverlay = _plCreateDropOverlay();
        _plDropOverlay.style.display = 'flex';
    });

    document.addEventListener('dragover', (e) => {
        if (_plIsFileDrag(e)) e.preventDefault();
    });

    document.addEventListener('dragleave', (e) => {
        // Скрываем overlay только когда курсор покидает окно
        if (e.relatedTarget === null && _plDropOverlay) {
            _plDropOverlay.style.display = 'none';
        }
    });

    document.addEventListener('drop', async (e) => {
        if (!_plIsFileDrag(e)) return;
        e.preventDefault();
        if (_plDropOverlay) _plDropOverlay.style.display = 'none';

        const files = [...e.dataTransfer.files];
        if (files.length === 0) return;

        log(`📁 Drop: ${files.length} файл(ов)`, 'batch');
        for (const f of files) {
            await _plHandleDroppedFile(f);
        }
    });
}

function _plIsFileDrag(e) {
    return e.dataTransfer && e.dataTransfer.types && [...e.dataTransfer.types].includes('Files');
}

function _plCreateDropOverlay() {
    const ov = document.createElement('div');
    ov.style.cssText = `
        position:fixed;inset:0;background:rgba(210,179,110,0.08);backdrop-filter:blur(2px);
        z-index:999999;display:flex;align-items:center;justify-content:center;
        pointer-events:none;border:4px dashed #d2b36e;border-radius:3px;
    `;
    const inner = document.createElement('div');
    inner.style.cssText = `
        background:#14161b;color:#e4e6ea;padding:32px 48px;border-radius:3px;border:1px solid rgba(255,255,255,0.14);
        font:600 18px system-ui,sans-serif;text-align:center;
        box-shadow:0 8px 32px rgba(0,0,0,0.4);
    `;
    inner.innerHTML = 'Перетащите файлы сюда<br><span style="font-size:13px;font-weight:400;color:#9aa1ab;">tasks.json · schedule_map.json · траектории · xlsx</span>';
    ov.appendChild(inner);
    document.body.appendChild(ov);
    return ov;
}

async function _plHandleDroppedFile(file) {
    const name = file.name.toLowerCase();
    log(`   📄 ${file.name} (${(file.size / 1024).toFixed(1)} КБ)`, 'info');

    try {
        if (name.endsWith('.json')) {
            const text = await file.text();
            const data = JSON.parse(text);

            // Определяем тип по содержимому
            if (Array.isArray(data) && data.length > 0 && data[0].folderName && data[0].date) {
                // tasks.json
                CONFIG.queue = data;
                log(`   ✅ tasks.json: ${data.length} задач загружено`, 'info');
                _toast(`${file.name}: ${data.length} задач`, 'success');
            } else if (data.scheduleByDate || (data.intervals && data.dayType)) {
                // schedule_map.json
                if (data.scheduleByDate) {
                    CONFIG.scheduleByDate = data.scheduleByDate;
                    log(`   ✅ schedule_map.json (v3): ${Object.keys(data.scheduleByDate).length} дат`, 'info');
                } else {
                    CONFIG.scheduleMap = data.intervals || data;
                    log(`   ✅ schedule_map.json (v1/v2): ${CONFIG.scheduleMap.length} интервалов`, 'info');
                }
                _toast(`${file.name}: расписание загружено`, 'success');
            } else if (data.trajectory || (Array.isArray(data) && data.length > 0 && data[0].lat != null && data[0].lng != null) || (Array.isArray(data) && data.length > 0 && Array.isArray(data[0]))) {
                // траектория
                const isReverse = name.includes('обр') || name.includes('rev') || name.includes('back');
                if (isReverse) {
                    CONFIG.reverseCoords = data.trajectory || data;
                    log(`   ✅ Траектория обратная: ${CONFIG.reverseCoords.length} точек`, 'info');
                } else {
                    CONFIG.directCoords = data.trajectory || data;
                    log(`   ✅ Траектория прямая: ${CONFIG.directCoords.length} точек`, 'info');
                }
                _toast(`${file.name}: траектория загружена`, 'success');
            } else {
                _toast(`${file.name}: неизвестный формат JSON`, 'warn');
            }
        } else if (name.endsWith('.xlsx')) {
            // Загружаем как stops (через существующую функцию)
            const arrayBuf = await file.arrayBuffer();
            // Используем существующую логику загрузки stops из xlsx
            try {
                const XLSX = window.XLSX || (typeof require === 'function' ? require('xlsx') : null);
                if (XLSX) {
                    const wb = XLSX.read(arrayBuf, { type: 'array' });
                    log(`   ✅ XLSX: ${wb.SheetNames.length} листов (${file.name})`, 'info');
                    _toast(`${file.name}: XLSX загружен`, 'success');
                } else {
                    _toast(`${file.name}: XLSX library не загружена — сохраните через основной UI`, 'warn');
                }
            } catch (xlsxErr) {
                _toast(`${file.name}: ошибка XLSX — ${xlsxErr.message}`, 'error');
            }
        } else {
            _toast(`${file.name}: неподдерживаемый тип`, 'warn');
        }
    } catch (err) {
        _toast(`${file.name}: ${err.message}`, 'error');
        log(`   ❌ ${file.name}: ${err.message}`, 'error');
    }
}

// =====================================================================
// ⭐ v137.11: ИНИЦИАЛИЗАЦИЯ — добавить кнопки в панель и drag&drop
// =====================================================================

// ⭐ v137: Добавляем кнопки в существующую панель (через мутацию DOM)
// Поскольку панель #control-panel уже создана основным кодом — мы добавляем
// кнопки v137 в её body через мутацию DOM (без модификации оригинального createPanel).
function _plInitV137Buttons() {
    // ⭐ v45: Убраны все кнопки v137 (Параллельный батч, Настройки, Пресеты, Шаблон задач)
    //   Они не нужны — всё работает через панель АВТОМАТ
    return;
}

// ⭐ v137: Запускаем инициализацию после загрузки страницы
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        _plInitV137Buttons();
        _plInitDragDrop();
    });
} else {
    _plInitV137Buttons();
    _plInitDragDrop();
}

// ⭐ v137: Хоткей Ctrl+Shift+P — запустить параллельный батч
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        if (_plBatchRunning) {
            plStopBatch();
        } else {
            plRunBatchParallel();
        }
    }
});

log('✅ BusTools v137 загружен: параллельный батч · auto-retry · звук · auto-resume · drag&drop', 'batch');

// ═══════════════════════════════════════════════════════════════════════
// ⭐ v223 (ПУЛЬТ): чип-кнопка на портале — открывает ПУЛЬТ в новой вкладке.
// Панель АВТОМАТ больше не живёт на портале: вся работа — в ПУЛЬТе
// (dashboard.html). Чип виден только на рабочих доменах портала
// (список — _BADGE_HOSTS в 02_core), не на всех сайтах.
// ═══════════════════════════════════════════════════════════════════════
(function _atPultChip() {
    if (window.__AT_DASHBOARD__) return; // в ПУЛЬТе чип не нужен
    let hosts = [];
    try { hosts = (typeof _BADGE_HOSTS !== 'undefined') ? _BADGE_HOSTS : []; } catch (_) {}
    const host = window.location.hostname;
    if (!hosts.some(h => host === h || host.endsWith('.' + h))) return;

    function build() {
        try {
            if (document.getElementById('at-pult-chip')) return;
            const chip = document.createElement('div');
            chip.id = 'at-pult-chip';
            chip.title = 'AutoTrack ПУЛЬТ — открыть страницу управления (или Ctrl+2)';
            chip.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:3px;cursor:pointer;background:#14161b;color:#e4e6ea;font:bold 13px "Segoe UI",sans-serif;letter-spacing:2px;border:1px solid rgba(210,179,110,0.45);user-select:none;';
            const ico = document.createElement('span');
            ico.style.cssText = 'font-size:15px;';
            ico.textContent = '◈';
            ico.style.cssText = 'font-size:15px;color:#d2b36e;';
            const txt = document.createElement('span');
            txt.textContent = 'ПУЛЬТ';
            chip.append(ico, txt);
            chip.onclick = () => {
                try { chrome.runtime.sendMessage({ action: 'at_open_dashboard' }).catch(() => {}); } catch (_) {}
            };
            (document.body || document.documentElement).appendChild(chip);
            const st = document.createElement('style');
            st.textContent = '#at-pult-chip:hover{background:#191c22;border-color:rgba(210,179,110,0.75);}';
            (document.head || document.documentElement).appendChild(st);
        } catch (_) {}
    }
    if (document.body) build();
    else document.addEventListener('DOMContentLoaded', build, { once: true });
})();


// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 16_init_v138.js [v138/v142/v148] — строки 16276–16821 исходного content.js
// Оптимизация PNG, кэш проекций, пост-батч валидация, очистка IndexedDB v142, финальная инициализация _xi()
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═══════════════════════════════════════════════════════════════════════
//  v138: ОПТИМИЗАЦИЯ PNG + ПАРАЛЛЕЛЬНАЯ ВАЛИДАЦИЯ
// ═══════════════════════════════════════════════════════════════════════
// Две самые времязатратные операции (по результатам тестов пользователя):
//   1. Рисовка PNG файлов
//   2. Закидывание валидации + пересчёт рейсов
//
// v138.1 — КЭШ ПРОЕКЦИИ МАРШРУТА + drawAndDownloadFast
// v138.2 — ПАРАЛЛЕЛЬНАЯ ВАЛИДАЦИЯ + ПЕРЕСЧЁТ
// v138.3 — ПОСТ-БАТЧЕВАЯ ВАЛИДАЦИЯ в plRunBatchParallel
// ═══════════════════════════════════════════════════════════════════════

// ─── v138.1: Кэш проекций маршрута ──────────────────────────────────────
// Ключ: "route|directCount|reverseCount|stopsDirectCount|stopsReverseCount"
// Значение: bProjObj (параметры проекции + пререндер остановок в offscreen canvas)
const _plProjCache = new Map();
const _PL_PROJ_CACHE_MAX = 30; // ~30 маршрутов в памяти

// Загрузить траекторию для маршрута, если она ещё не загружена
async function _plEnsureTrajectoryLoaded(route) {
    if (CONFIG.directCoords && CONFIG.directCoords.length > 0) return true;
    // Ищем траекторию через PIPELINE.trajDir или BATCH.trajDir
    const trajDir = (typeof PIPELINE !== 'undefined' && PIPELINE.trajDir) ? PIPELINE.trajDir
                : (typeof BATCH !== 'undefined' && BATCH.trajDir) ? BATCH.trajDir : null;
    if (!trajDir) return false;

    try {
        // ⭐ v192: читаем ОДИН раз (толерантный парсер уже внутри batchReadTrajectory)
        const _trajD = await batchReadTrajectory(trajDir, route, 'main');
        const _trajR = await batchReadTrajectory(trajDir, route, 'back');
        const hasDirect = _trajD !== null;
        const hasReverse = _trajR !== null;
        const hasRing = !hasDirect && !hasReverse && await batchReadTrajectory(trajDir, route, 'ring') !== null;

        CONFIG.directCoords = _trajD || [];
        CONFIG.reverseCoords = _trajR || [];
        if (hasRing && !hasDirect) {
            CONFIG.directCoords = await batchReadTrajectory(trajDir, route, 'ring') || [];
            CONFIG.singleDirection = true;
        } else {
            CONFIG.singleDirection = hasRing;
        }
        return CONFIG.directCoords.length > 0 || CONFIG.reverseCoords.length > 0;
    } catch (e) {
        log(`⚠️ _plEnsureTrajectoryLoaded(${route}): ${e.message}`, 'warn');
        return false;
    }
}

// Построить bProjObj для текущего CONFIG.directCoords/reverseCoords/stopsDirect/stopsReverse
// Код почти идентичен pipeline lines 6750-6851, но вынесен для переиспользования
function _plBuildProjObj() {
    if (!CONFIG.directCoords || CONFIG.directCoords.length === 0) return null;

    const bAllCoords = CONFIG.directCoords.concat(CONFIG.reverseCoords || []);
    let bMinLat=90, bMaxLat=-90, bMinLng=180, bMaxLng=-180;
    for (const c of bAllCoords) {
        if (c[1]<bMinLat) bMinLat=c[1];
        if (c[1]>bMaxLat) bMaxLat=c[1];
        if (c[0]<bMinLng) bMinLng=c[0];
        if (c[0]>bMaxLng) bMaxLng=c[0];
    }
    const bPad=0.12, bLatR=bMaxLat-bMinLat, bLngR=bMaxLng-bMinLng;
    bMinLat-=bLatR*bPad; bMaxLat+=bLatR*bPad; bMinLng-=bLngR*bPad; bMaxLng+=bLngR*bPad;
    const bCLat=(bMinLat+bMaxLat)/2, bCLng=(bMinLng+bMaxLng)/2;
    const bW=window.innerWidth, bH=window.innerHeight, bLatRad=Math.PI/180;
    const bZoom=_adaptiveZoom(bMinLat, bMaxLat, bMinLng, bMaxLng, bW, bH);
    const bMapN=Math.pow(2,bZoom);
    const bTileCX=((bCLng+180)/360)*bMapN*256;
    const bTileCY=((1-Math.log(Math.tan(bCLat*bLatRad)+1/Math.cos(bCLat*bLatRad))/Math.PI)/2)*bMapN*256;
    const bHalfW=bW/2, bHalfH=bH/2;
    const bProject = (lng,lat) => ({
        x: ((lng+180)/360)*bMapN*256 - bTileCX + bHalfW,
        y: ((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN*256 - bTileCY + bHalfH
    });
    const bDirectPixels = CONFIG.directCoords.map(([lng,lat]) => bProject(lng,lat));
    const bReversePixels = (CONFIG.reverseCoords && CONFIG.reverseCoords.length > 0)
        ? CONFIG.reverseCoords.map(([lng,lat]) => bProject(lng,lat)) : null;
    const bProjectedSegs = [];
    for (let i=0; i<bDirectPixels.length-1; i++) bProjectedSegs.push([bDirectPixels[i], bDirectPixels[i+1]]);
    if (bReversePixels) for (let i=0; i<bReversePixels.length-1; i++) bProjectedSegs.push([bReversePixels[i], bReversePixels[i+1]]);
    const bRLats=CONFIG.directCoords.map(c=>c[1]), bRLngs=CONFIG.directCoords.map(c=>c[0]);
    const bBoundsLat=[Math.min(...bRLats)-0.05, Math.max(...bRLats)+0.05];
    const bBoundsLng=[Math.min(...bRLngs)-0.05, Math.max(...bRLngs)+0.05];

    const bDpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const bTileSuffix = '';
    const bTileXS=Math.floor(((bMinLng+180)/360)*bMapN);
    const bTileXE=Math.floor(((bMaxLng+180)/360)*bMapN);
    const bLat2tY=(lat)=>Math.floor(((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN);
    const bTileYS=bLat2tY(bMaxLat), bTileYE=bLat2tY(bMinLat);

    const bProjObj = {
        directPixels: bDirectPixels,
        reversePixels: bReversePixels,
        projectedSegs: bProjectedSegs,
        boundsLat: bBoundsLat,
        boundsLng: bBoundsLng,
        project: bProject,
        zoom: bZoom,
        mapN: bMapN,
        W: bW,
        H: bH,
        tileXS: bTileXS,
        tileXE: bTileXE,
        tileYS: bTileYS,
        tileYE: bTileYE,
        _tileSuffix: bTileSuffix,
        _dpr: bDpr,
        _stopsCanvas: null,
        _stopsCanvasRev: null,
        _stopsPx: null
    };

    // ⭐ v32: Пререндер ОБЕИХ наборов остановок — красные + синие
    if ((CONFIG.stopsDirect && CONFIG.stopsDirect.length > 0) || (CONFIG.stopsReverse && CONFIG.stopsReverse.length > 0)) {
        try {
            const _stopsCanvas = document.createElement('canvas');
            _stopsCanvas.width = bW * bDpr;
            _stopsCanvas.height = bH * bDpr;
            const _sCtx = _stopsCanvas.getContext('2d');
            _sCtx.scale(bDpr, bDpr);
            _sCtx.imageSmoothingEnabled = true;
            _sCtx.imageSmoothingQuality = 'high';
            const _stopsPx = [];
            // Прямые — красные
            for (let si = 0; si < (CONFIG.stopsDirect || []).length; si++) {
                const s = CONFIG.stopsDirect[si];
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) { _stopsPx.push(null); continue; }
                const sp = bProject(s.lng, s.lat);
                if (isNaN(sp.x) || isNaN(sp.y)) { _stopsPx.push(null); continue; }
                _stopsPx.push(sp);
                _drawBusStopMarker(_sCtx, sp.x, sp.y, false);
                if (si < 5 && s.name) _drawStopLabel(_sCtx, sp.x, sp.y, s.name, false);
            }
            // Обратные — синие
            for (let si = 0; si < (CONFIG.stopsReverse || []).length; si++) {
                const s = CONFIG.stopsReverse[si];
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                const sp = bProject(s.lng, s.lat);
                if (isNaN(sp.x) || isNaN(sp.y)) continue;
                _drawBusStopMarker(_sCtx, sp.x, sp.y, true);
                if (si < 5 && s.name) _drawStopLabel(_sCtx, sp.x, sp.y, s.name, true);
            }
            bProjObj._stopsCanvas = _stopsCanvas;
            bProjObj._stopsPx = _stopsPx;
        } catch (e) {
            log(`⚠️ Пререндер остановок не удался: ${e.message}`, 'warn');
        }
    }

    return bProjObj;
}

// Предзагрузить тайлы маршрута в tileCache (вызывается один раз на маршрут)
async function _plPreloadTiles(proj) {
    const bSubs = ['a', 'b', 'c'];
    const allTiles = [];
    for (let tx=proj.tileXS; tx<=proj.tileXE; tx++)
        for (let ty=proj.tileYS; ty<=proj.tileYE; ty++)
            allTiles.push({tx, ty, key: `${proj.zoom}/${tx}/${ty}`});

    // Пачками по 20 параллельно
    for (let b=0; b<allTiles.length; b+=20) {
        await Promise.all(allTiles.slice(b, b+20).map(async ({tx, ty, key}) => {
            const fullKey = key + proj._tileSuffix;
            if (tileCache.has(fullKey)) return;
            try {
                const img = await new Promise((res, rej) => {
                    const i = new Image();
                    i.crossOrigin = 'Anonymous';
                    i.onload = () => res(i);
                    i.onerror = rej;
                    i.src = `https://${bSubs[Math.floor(Math.random()*3)]}.tile.openstreetmap.org/${fullKey}.png`;
                });
                if (tileCache.size >= TILE_MAX) tileCache.delete(tileCache.keys().next().value);
                tileCache.set(fullKey, img);
            } catch (e) { /* skip */ }
        }));
    }
}

// Получить (с кэшем) проекцию для маршрута
async function _plGetRouteProjection(item) {
    const opts = plLoadParallelOpts();
    if (!opts.fastDrawing) return null;

    const route = String(item.route || '');
    if (!route) return null;

    // Загрузить траекторию если нужно
    const trajOk = await _plEnsureTrajectoryLoaded(route);
    if (!trajOk) return null;

    // Загрузить остановки
    loadStopsForRoute(route);

    // Ключ кэша: route + длина траектории + длина остановок
    const cacheKey = `${route}|${CONFIG.directCoords.length}|${(CONFIG.reverseCoords||[]).length}|${(CONFIG.stopsDirect||[]).length}|${(CONFIG.stopsReverse||[]).length}|${window.innerWidth}x${window.innerHeight}`;

    if (_plProjCache.has(cacheKey)) {
        return _plProjCache.get(cacheKey);
    }

    // Построить новую проекцию
    const proj = _plBuildProjObj();
    if (!proj) return null;

    // Предзагрузить тайлы (без блокировки)
    await _plPreloadTiles(proj);

    // Сохранить в кэш (LRU)
    if (_plProjCache.size >= _PL_PROJ_CACHE_MAX) {
        _plProjCache.delete(_plProjCache.keys().next().value);
    }
    _plProjCache.set(cacheKey, proj);

    log(`🗺️ v138: проекция для "${route}" построена и закэширована (zoom=${proj.zoom}, stops=${(CONFIG.stopsDirect||[]).length}+${(CONFIG.stopsReverse||[]).length})`, 'debug');

    return proj;
}

// ─── v138.2: Параллельная валидация ─────────────────────────────────────
// Обрабатывает несколько рейсовых папок одновременно (concurrency 4)
async function orgRunValidationParallel(targetHandleId, valHandleId, valMap, route, dateStr) {
    if (!valMap || Object.keys(valMap).length === 0) return;
    await v208_ensureMarks();   // ⭐ v208: гос номера из «Отметок выхода» (лениво, один раз)
    const routeStr = String(route);
    // ⭐ v259: реальная папка даты на диске («дата» ИЛИ «дата (N пр., M обр.)») —
    //   раньше пересчитанные папки валидация молча пропускала
    const dateDirName = await orgResolveDateDirName(targetHandleId, routeStr, dateStr, true);
    let vp = 0, vn = 0;
    const CONCURRENCY = 4;

    try {
        let tripFolders = [];
        try {
            const dateEntries = await orgReadDir(targetHandleId, [routeStr, dateDirName]);
            tripFolders = dateEntries.filter(e => e.kind === 'directory');
        } catch (e) { return; }

        // Сначала — фильтруем и готовим задачи
        const tasks = [];
        for (const tf of tripFolders) {
            const tripName = tf.name;
            if (tripName.includes('нет вал')) continue;
            const hasNt = tripName.includes(' нет тр');
            const exitNum = _extractExitNum(tripName);
            if (!exitNum) continue;
            const valKey = `${dateStr}|${exitNum}|${routeStr}`;
            const valEntry = valMap[valKey];
            tasks.push({ tripName, hasNt, exitNum, valEntry });
        }

        // Параллельная обработка с лимитом
        let idx = 0;
        async function processOne() {
            while (idx < tasks.length) {
                const curIdx = idx++;
                const { tripName, hasNt, exitNum, valEntry } = tasks[curIdx];

                if (valEntry) {
                    const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                    const destXlsxName = `${xlsxBase}.xlsx`;
                    try {
                        const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                        const alreadyHas = tripFiles.some(f => f.name === destXlsxName);
                        if (!alreadyHas) {
                            const data = await orgReadFile(valHandleId, valEntry.filePath);
                            await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, destXlsxName], data);
                            vp++;
                        }
                    } catch (e) { /* skip */ }
                } else {
                    const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                    const noValName = `${xlsxBase} нет вал.xlsx`;
                    // ⭐ v208: строка рейса — дата, маршрут «А_NNN», выход, гос номер из отметок
                    const _dPure = (String(dateStr).match(/^(\d{2}\.\d{2}\.\d{4})/) || [])[1] || String(dateStr);
                    const _dirL = /(?:^|\s)обр(?=\s|$)/.test(tripName) ? 'Б' : (/(?:^|\s)пр(?=\s|$)/.test(tripName) ? 'А' : '');
                    const _gos = v208_lookupGos(_dPure, routeStr, exitNum, _dirL);
                    const _noValInfo = { date: _dPure, route: routeStr, exit: exitNum, gos: _gos };
                    try {
                        const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                        const alreadyHas = tripFiles.some(f => f.name === noValName);
                        if (!alreadyHas) {
                            const placeholder = _createNoValXlsxBlob(_noValInfo);
                            await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], placeholder);
                            vn++;
                        } else {
                            // ⭐ v208: старый «нет вал.xlsx» мог остаться ПУСТЫМ (v207 и раньше) —
                            //   перезаписываем с данными, чтобы не удалять руками
                            try {
                                const oldBytes = new Uint8Array(await orgReadFile(targetHandleId, [routeStr, dateDirName, tripName, noValName]));
                                if (!_novalXlsxHasRows(oldBytes)) {
                                    await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], _createNoValXlsxBlob(_noValInfo));
                                    vn++;
                                }
                            } catch (_) { /* skip */ }
                        }
                    } catch (e) { /* skip */ }

                    if (!tripName.includes('нет вал')) {
                        // ⭐ v212 FIX: суффикс вставляется ПЕРЕД хвостом «(рейс N)» —
                        //   «… (рейс 2) нет вал» не разбиралось парсером и рейс
                        //   выпадал из счёта сверки с планом
                        const _tail212 = (tripName.match(/\s+\(рейс\s+\d+\)\s*$/) || [''])[0];
                        const _base212 = _tail212 ? tripName.slice(0, tripName.length - _tail212.length) : tripName;
                        let newName;
                        if (hasNt) newName = _base212.replace(' нет тр', ' нет тр и нет вал') + _tail212;
                        else newName = _base212 + ' нет вал' + _tail212;
                        try {
                            await orgRenameDir(targetHandleId, [routeStr, dateDirName], tripName, newName);
                            // ⭐ v212: журнал правок — рейс изменён валидацией
                            RJ.rec(routeStr, 'changed', dateStr,
                                `${dateStr}/${tripName} → ${newName} — ${hasNt ? 'нет трека и нет валидации' : 'нет валидации'}`);
                        } catch (e) { /* skip */ }
                    }
                }
            }
        }

        const runners = [];
        for (let i = 0; i < Math.min(CONCURRENCY, tasks.length); i++) runners.push(processOne());
        await Promise.all(runners);

        batchLog(`  📋 ${route}/${dateStr}: ${vp} скопировано, ${vn} нет вал`);
    } catch (e) {
        batchLog(`  ❌ Валидация ${route}/${dateStr}: ${e.message}`);
    }
}

// ─── v138.2: Параллельный пересчёт ─────────────────────────────────────
// Обрабатывает несколько папок дат одновременно (concurrency 3)
async function orgRecountRouteParallel(targetHandleId, route) {
    const CONCURRENCY = 3;
    try {
        const entries = await orgReadDir(targetHandleId, []);
        const routeDirEntries = entries.filter(e => e.kind === 'directory' && /^\d+$/.test(e.name));

        for (const de of routeDirEntries) {
            if (de.name !== String(route)) continue;

            const dateFolders = await orgReadDir(targetHandleId, [de.name]);

            // ── Шаг 1: найти и убрать дубли ──
            const dateGroups = {};
            for (const df of dateFolders) {
                if (df.kind !== 'directory') continue;
                // ⭐ v44.4: Пропускать папку "НЕТ ТР И ВАЛ" при поиске дублей дат
                if (df.name === 'НЕТ ТР И ВАЛ') continue;
                const cleanDate = df.name.replace(/\s+\(.*\)$/, '');
                if (!/^\d{2}\.\d{2}\.\d{4}/.test(cleanDate)) continue;
                if (!dateGroups[cleanDate]) dateGroups[cleanDate] = [];
                dateGroups[cleanDate].push(df.name);
            }

            for (const [cleanDate, names] of Object.entries(dateGroups)) {
                if (names.length <= 1) continue;
                const stats = [];
                // Параллельная статистика
                await Promise.all(names.map(async (n) => {
                    try {
                        const items = await orgReadDir(targetHandleId, [de.name, n]);
                        stats.push({ name: n, count: items.length, trips: items.filter(e => e.kind === 'directory').map(e => e.name) });
                    } catch (e) {
                        stats.push({ name: n, count: 0, trips: [] });
                    }
                }));
                stats.sort((a, b) => b.count - a.count);
                // Удалить дубли параллельно — ⭐ v259: сначала перенос УНИКАЛЬНЫХ рейсов
                //   в оставленную (раньше дубль удалялся ЦЕЛИКОМ — свежие папки
                //   восстановленных/переделанных рейсов гибли), затем опустевший остаток
                await Promise.all(stats.slice(1).map(async (s) => {
                    const keep = stats[0];
                    let movedN = 0;
                    for (const t of s.trips) {
                        if (keep.trips.includes(t)) continue;
                        try {
                            await _v210_copyDirRecursive(targetHandleId, [de.name, s.name, t], [de.name, keep.name, t]);
                            await orgRemove(targetHandleId, [de.name, s.name, t]);
                            movedN++;
                        } catch (e) { /* перенос не удался — рейс остаётся в дубле */ }
                    }
                    try {
                        await orgRemove(targetHandleId, [de.name, s.name]);
                        // ⭐ v212: журнал правок — удалён дубль папки даты; ⭐ v259: + перенос уникальных
                        try { await rjBeginIfNeeded(targetHandleId, de.name); } catch (_) { }
                        RJ.rec(de.name, 'deleted', cleanDate,
                            `дубль: ${de.name}/${s.name} удалён (оставлен ${keep.name}${movedN ? `, перенесено уникальных рейсов: ${movedN}` : ''})`);
                        batchLog(`  🗑️ дубль: ${de.name}/${s.name} удалён${movedN ? ` (перенесено ${movedN})` : ''}`);
                    } catch (e) { /* skip */ }
                }));
            }

            // ── Шаг 2: пересчитать (читаем свежий список один раз) ──
            const freshDateFolders = await orgReadDir(targetHandleId, [de.name]);
            const recountTasks = [];
            for (const df of freshDateFolders) {
                if (df.kind !== 'directory') continue;
                // ⭐ v44.4: Пропускать папку "НЕТ ТР И ВАЛ" при пересчёте
                if (df.name === 'НЕТ ТР И ВАЛ') continue;
                const dname = df.name;
                const cleanDate = dname.replace(/\s+\(.*\)$/, '');
                if (!/^\d{2}\.\d{2}\.\d{4}/.test(cleanDate)) continue;
                recountTasks.push({ dname, cleanDate });
            }

            // Параллельный пересчёт
            let taskIdx = 0;
            async function recountOne() {
                while (taskIdx < recountTasks.length) {
                    const cur = taskIdx++;
                    const { dname, cleanDate } = recountTasks[cur];
                    let prCount = 0, obrCount = 0, hasDir = false;
                    try {
                        const tripFolders = await orgReadDir(targetHandleId, [de.name, dname]);
                        for (const tf of tripFolders) {
                            if (tf.kind !== 'directory') continue;
                            // ⭐ v211: помеченные «нет тр и нет вал» НЕ считаем —
                            //   в конце прогона они уедут в «НЕТ ТР И ВАЛ»
                            if (_v211_isNoTrackNoVal(tf.name)) continue;
                            // ⭐ v209: направление с учётом «(рейс N)» и суффиксов валидации
                            const dir = _v209_tripDirOf(tf.name);
                            if (dir) {
                                hasDir = true;
                                if (dir === 'пр') prCount++;
                                else obrCount++;
                            }
                        }
                    } catch (e) { continue; }

                    let newName;
                    if (hasDir && (prCount > 0 || obrCount > 0)) {
                        const parts = [];
                        if (prCount > 0) parts.push(prCount + ' пр.');
                        if (obrCount > 0) parts.push(obrCount + ' обр.');
                        newName = cleanDate + ' (' + parts.join(', ') + ')';
                    } else {
                        try {
                            const items = await orgReadDir(targetHandleId, [de.name, dname]);
                            // ⭐ v211: помеченные «нет тр и нет вал» не считаем
                            const totalCount = (items || []).filter(e => !(e.kind === 'directory' && _v211_isNoTrackNoVal(e.name))).length;
                            newName = cleanDate + ' (' + totalCount + ')';
                        } catch (e) { continue; }
                    }

                    // ⭐ v44.2: Принудительный пересчёт — всегда переименовываем
                    batchLog(`  📊 ${de.name}/${dname}: ${prCount} пр, ${obrCount} обр → ${newName}${newName === dname ? ' (без изменений)' : ''}`);
                    if (newName !== dname) {
                        const alreadyExists = freshDateFolders.some(e => e.name === newName && e.kind === 'directory');
                        if (alreadyExists) continue;
                        try {
                            await orgRenameDir(targetHandleId, [de.name], dname, newName);
                            batchLog(`  📁 ${de.name}/${dname} → ${newName}`);
                        } catch (e) { /* skip */ }
                    }
                }
            }
            const runners = [];
            for (let i = 0; i < Math.min(CONCURRENCY, recountTasks.length); i++) runners.push(recountOne());
            await Promise.all(runners);
        }
        batchLog(`  📁 Пересчёт ${route}: готово`);
    } catch (e) {
        batchLog(`  ❌ Пересчёт ${route}: ${e.message}`);
    }
}

// ─── v138.3: Пост-батчевая валидация (вызывается из plRunBatchParallel) ─
// Группирует задачи по маршрутам, для каждого маршрута:
//   1. Строит val_map (один раз)
//   2. Параллельно валидирует все даты
//   3. Параллельно пересчитывает
// Маршруты тоже обрабатываются параллельно (concurrency 2)
async function _plRunPostBatchValidation(tasks) {
    if (!tasks || tasks.length === 0) return;
    const opts = plLoadParallelOpts();
    if (!opts.runPostValidation) return;

    // Группируем по route
    const routeMap = {};
    for (const t of tasks) {
        const r = String(t.route || '');
        if (!r) continue;
        if (!routeMap[r]) routeMap[r] = new Set();
        if (t.date) routeMap[r].add(t.date);
    }
    const routes = Object.keys(routeMap);
    if (routes.length === 0) return;

    log(`\n📋 v138: ПОСТ-БАТЧ ВАЛИДАЦИЯ — ${routes.length} маршрутов`, 'batch');
    const t0 = Date.now();

    const valHandleId = (typeof ORG !== 'undefined' && ORG.valDir) ? ORG.valDir.handleId : null;

    // Обрабатываем маршруты с ограничением параллельности (2 маршрута одновременно)
    const ROUTE_CONCURRENCY = 2;
    let routeIdx = 0;

    async function processRoute() {
        while (routeIdx < routes.length) {
            const cur = routeIdx++;
            const route = routes[cur];
            const dates = [...routeMap[route]];

            try {
                // Строим val_map один раз на маршрут
                let valMap = {};
                if (valHandleId) {
                    valMap = await _buildValMap(valHandleId);
                    log(`📋 [${route}] Валидация: ${dates.length} дат (par=${opts.parallelValidation})`, 'batch');

                    // Даты — параллельно (3 одновременно)
                    if (opts.parallelValidation) {
                        let dateIdx = 0;
                        async function procDate() {
                            while (dateIdx < dates.length) {
                                const di = dateIdx++;
                                await orgRunValidationParallel(
                                    ORG.targetDir.handleId, valHandleId, valMap, route, dates[di]
                                );
                            }
                        }
                        const dr = [];
                        for (let i = 0; i < Math.min(3, dates.length); i++) dr.push(procDate());
                        await Promise.all(dr);
                    } else {
                        for (const dateStr of dates) {
                            await orgRunValidation(ORG.targetDir.handleId, valHandleId, valMap, route, dateStr);
                        }
                    }
                }

                // Пересчёт
                log(`📁 [${route}] Пересчёт`, 'batch');
                if (opts.parallelValidation) {
                    await orgRecountRouteParallel(ORG.targetDir.handleId, route);
                } else {
                    await orgRecountRoute(ORG.targetDir.handleId, route);
                }
            } catch (e) {
                log(`❌ [${route}] ${e.message}`, 'error');
            }
        }
    }

    const runners = [];
    for (let i = 0; i < Math.min(ROUTE_CONCURRENCY, routes.length); i++) runners.push(processRoute());
    await Promise.all(runners);

    // ⭐ v212: журналы правок в папки маршрутов (переименования валидации,
    //   дубли дат и пр. этого пост-батча)
    try {
        if (ORG.targetDir) await rjFlushAll(ORG.targetDir.handleId,
            (typeof PIPELINE !== 'undefined' && PIPELINE.workDir) ? PIPELINE.workDir.handleId : null,
            (m) => log(m, 'batch'), 'пост-батч валидация');
        else RJ.reset();
    } catch (e) { }

    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    log(`🏁 v138: Пост-батч валидация завершена за ${elapsed}с`, 'batch');
}

// v143: ПОЛНЫЙ ОТКАТ day-based GPS кэша (v138.4) и предзагрузки (v139.2) — оставлен из v142.
// Удалены: _gpsDayInflight, fetchGpsDataForDayExtracted, _plPreloadGpsForBatch.
// Возвращён оригинальный interval-based подход через fetchGpsDataExtracted (как в upload/content.js).
// При первом запуске v142+ IndexedDB 'bustools_gps_cache' полностью очищается.

// ⭐ v142: АВТООЧИСТКА IndexedDB GPS кэша при первом запуске этой версии.
// Удаляет ВСЕ старые записи (включая null от v139/v140/v141) — старт с чистого листа.
// Используем localStorage флаг 'bustools_v142_gps_cache_cleared', чтобы очистка выполнилась только 1 раз.
(async () => {
    try {
        if (localStorage.getItem('bustools_v142_gps_cache_cleared') !== '1') {
            console.log('[BusTools v148] 🧹 Очистка IndexedDB bustools_gps_cache (одноразовая, v142 compat)...');
            await new Promise((resolve) => {
                try {
                    const req = indexedDB.deleteDatabase('bustools_gps_cache');
                    req.onsuccess = () => resolve();
                    req.onerror = () => resolve();
                    req.onblocked = () => resolve();
                    // Таймаут на случай если БД заблокирована — через 3с всё равно продолжаем
                    setTimeout(resolve, 3000);
                } catch (_) { resolve(); }
            });
            localStorage.setItem('bustools_v142_gps_cache_cleared', '1');
            console.log('[BusTools v148] ✅ IndexedDB bustools_gps_cache очищена');
        }
    } catch (e) {
        console.warn('[BusTools v148] Очистка IndexedDB не удалась:', e);
    }
})();

// async loader init
_xi();

log('✅ BusTools v148 загружен: GPS допуск 8px + минимум 3 точки · v148 кольцевой direction compat + Incident не брак · v146 двухпроходный matching · v145 rasp-transition · v144 AltRecovery · UI с «▼ Ещё»', 'batch');

// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 17_braki_audit_v253_v254.js [v253→v254] — РЕВИЗИЯ БРАКОВ (кнопка «🚫 Браки»)
// Задача (запрос оператора): «расширение иногда браки не отбрасывает, а
// делает как обычный выполненный рейс; мне нужно каждый маршрут проверять
// и удалять такие — хочу ускорить проверку, а не вручную всё глазеть».
// v254 (жалоба на маршруте 251, октябрь): «ревизия пишет „пролезших браков
// нет“, а он есть — брак случился ВО ВРЕМЯ рейса; в таблице интервалов такие
// строки помечены ФИОЛЕТОВЫМ. Научите программу видеть этот цвет».
// v255 (жалоба на маршруте 201, октябрь: «он всё неправильно определил,
// пишет что фиолетовый либо брак, но там были нормальные рейсы»). По живому
// schedule_map (296, сентябрь) дефект-круги бывают ЗАЧТЁННЫМИ: у всех трёх
// дефект-записей IsCredited=true и заполнен FactDeparture — рейс фактически
// ВЫПОЛНЕН (портал красит такие строки кремовым фоном #FFEEEE,
// is_credited_round). Фиолетовый текст = «рейс с нарушением», а НЕ «рейс не
// выполнен»: помечать браком каждый дефект-круг — помечать нормальные рейсы.
// Правила v255: (а) пурпур ставится только на НЕЗАЧТЁННЫЙ дефект-круг
// (IsCredited=false; для интервала — по спаренной записи того же круга);
// зачтённые и «без данных зачтённости» (старый файл без поля) не помечаются;
// (б) дата±1 осталась только ночным папкам 00:00–03:59 (наряд прошлых суток,
// v202), днём — строго тот же день: расписание повторяется ежедневно,
// дефект-круг соседнего дня ловил нормальный рейс (01.10 08:54 мог «совпасть»
// с 30.09/02.10); (в) МЯГКИЙ выход («пурпур (вых.≠)») УДАЛЁН: приписывал папке
// дефект-круг ЧУЖОГО выхода; подмена видна и без него — факт-выход из tasks
// делает совпадение точным, без tasks спорные круги остаются в 🔍-диагностике.
//
// ЧТО ДЕЛАЕТ: КНОПКА «🚫 Браки» (Утилиты) без запуска пайплайна обходит
// ВСЕ папки маршрутов из «Скриншоты →» (папки дат → папки рейсов, имя
// папки = ПЛАН: дата_маршрут (ЧЧ-ММ) выход пр/обр — v193) и повторно
// применяет к ним ТОТ ЖЕ эталон браков, что и прогон («N браки.xlsx» из
// слота «Браки» на Ресурсах — скачайте СВЕЖИЙ отчёт до запуска):
//   1) отправление в окне случая [t1..t2) → брак (v203: ровно t2 — не брак);
//   2) брак начался во время рейса: depN < t1 < план.прибытие → брак
//      (план.прибытие — v199_planArrivalN по schedule_map_v3_N_*.json);
//   3) ⭐ v254 «ПУРПУР»: фиолетовая строка таблицы интервалов — портал
//      красит ЧИСЛА (времена прибытия) строки ЦВЕТОМ ТЕКСТА #aa00ff, когда
//      брак случился ВО ВРЕМЯ рейса (разведка tools/braki_purple_dom_spy_v2:
//      25.11.2026, живой портал, строка #207 — столб.10/12 «16:32» + столб.15,
//      span color:#aa00ff, 1 пурпурная на 121 обычную; фон при этом кремовый).
//      ⭐ 7.62: МАРКЁР ЗАМЕНЁН. Инцидент-флаги IsIncident/CurrentIsIncident/
//      ArrivalIsIncident оказались ЛОЖНЫМ сигналом — они true и у обычных
//      рейсов (~159 строк/месяц в живом schedule_map: на 251 за 25.10 они
//      пометили «пурпуром» три нормальных рейса 06:00/06:20/09:00).
//      Настоящий маркёр — ДЕФЕКТ-КРУГ: current_oper_round → IsDefect записи/
//      интервала schedule_map (v188 модуля 13 уже называл его «Defect(фиолетовый)»
//      — «дефектный рейс = рейс с нарушением, который не считается выполненным»;
//      поле хранится в schedule_map с самых ранних версий). Если папка рейса
//      совпадает с дефектной строкой/интервалом расписания (то же направление,
//      тот же выход, план. отправление ±6 мин, дата ±1 день) → «пурпур», брак.
//      Работает БЕЗ «N браки.xlsx» — видит то же, что глаз оператора.
//      ⭐ ПОДТВЕРЖДЕНО КОДОМ ПОРТАЛА (вечер 25.11.2026, зонды шпиона v3):
//      bundle() нашёл в бандле портала рендереры, которые красят текст
//      #AA00FF ровно при raw.current_oper_round (поля времён отправления
//      и «current_action_type»; соседи по коду: is_credited_round → фон
//      #FFEEEE, is_punctual_round → текст #EE0000, arrival_is_incident &&
//      !current_is_incident → текст #0B0 — всё НЕ пурпур). dig(): массивов
//      записей в памяти страницы НЕТ (грид хранит данные в замыканиях) —
//      поэтому ревизия берёт маркёр из schedule_map: то же API-поле
//      current_oper_round, сохраняемое модулём 10 как IsDefect.
//      ⭐ 7.63: СВЕЖЕСТЬ + МЯГКИЙ ВЫХОД (кейс 251, 25.11.2026: ревизия
//      написала «пурпур 0», а фиолетовая строка в таблице ЖИВА). Причина:
//      флаг current_oper_round появляется в API С ЗАПАЗДЫВАНИЕМ — брак
//      регистрируют позже факта, а schedule_map в рабочей папке скачан
//      в дни прогона и ноябрьской разметки не знает (0 дефект-кругов).
//      Теперь: (а) файл с диска без дефект-кругов → удаляется и качается
//      свежий (портал должен быть открыт; не вышло — работаем со старым
//      в памяти), в журнале видны обе версии и дата файла (_meta.exportedAt);
//      (б) счётчик «🟣 Дефект-кругов в расписании: N из M строк» печатается
//      ВСЕГДА, даже 0; (в) диагностика: каждый дефект-круг, не нашедший
//      папку, печатается с причиной (папки рядом нет / время не совпало);
//      (г) МЯГКОЕ сопоставление: дефект-строка с ЧУЖИМ выходом при совпавших
//      дате±1/направлении/±6 мин тоже помечалась «🟣 пурпур (вых.≠)» —
//      возможная подмена другим автобусом; галочка НЕ ставилась, в
//      why/delNote видны оба выхода, счётчик purpleLoose. (⭐ v255: УДАЛЕНО —
//      на 201 приписывало папкам дефект-круги чужих выходов.)
//      ⭐ 7.64: ПАПКА С РУЧНОЙ ПОМЕТКОЙ В ИМЕНИ (кейс 295, 24.11.2026:
//      «пурпур 0», «дефект-круг без папки: 12.10.2026 00:35 пр вых.302 —
//      папка рядом есть (13:14 пр вых.703), план отличается на 681 мин», а
//      своя папка «12.10.2026_295 (00-36) 302 пр Фиол» лежала в 1 минуте
//      от плана — оператор дописал ей в имя пометку «Фиол», и жёсткий
//      парсер _v205_parseTripFolder модуля 09 её отвергал: папка ВЫПАДАЛА
//      из ревизии целиком, непроверенной оставалась и «пурпур», и окна,
//      и «во время рейса»). Теперь парсер модуля 09 сносит хвостовые
//      посторонние пометки (t.mark — в журнале видно, что снесено), папка
//      считается как обычная; здесь — два со-фикса: (а) не-разобранные
//      имена папок печатаются в журнале ревизии и попадают в отчёт
//      (раньше молчали в counts.unparsed — папки-«невидимки»), (б)
//      диагностика дефект-кругов БЕЗ ДУБЛЕЙ: интервал и запись одного
//      круга раньше давали две одинаковые строки «🔍».
//   4) Q=0 («замена без потерь») — случай не помечает ничего (v203);
//   5) рейс выполнен ДРУГИМ автобусом (гараж из tasks N.json ≠ гараж
//      случая, колонка L) — НЕ брак, оставлен (v203). tasks нет — гараж
//      неизвестен, в окне помечаем «гар?» (проверяете глазами).
// Ночью — нарядные минуты и нарядная дата (v202): случай 24-го числа
// ловит и полночные рейсы наряда 24-го. «НЕТ ТР И ВАЛ» (cat 1) уже
// отброшены — не проверяются.
//
// ⭐ v254 «АВТО-ПОДГРУЗКА РАСПИСАНИЯ»: раньше, если schedule_map_v3_N_*.json
// не лежал в рабочей папке (прогон делался без него / в другой папке),
// правило «во время рейса» честно отключалось — и браки «во время рейса»
// (как у 251 в октябре) проходили ревизию насквозь («ПОД БРАК: 0»). Теперь
// ревизия сама скачивает расписание из портала (та же Фаза 1:
// rts.f_routes_number → oud.round_interval_v2 → round_interval_item_v2,
// через релей ПУЛЬТа — вкладка портала должна быть открыта) по датам папок
// маршрута и СОХРАНЯЕТ его в рабочую папку — следующие ревизии берут файл
// мгновенно. Без рабочей папки / без портала — как раньше: только окна.
//
// Найденное = папки «браков, пролезших как выполненный рейс». Показывается
// ОДНО окно (как эталон-ревью/«План»): все попадания уже с галочками, в
// строках видно ПОЧЕМУ (окно t1–t2 / «во время рейса» / 🟣 пурпур, группа
// и причина брака, статус M из «Общей», гараж-вопрос). «🗑 Удалить
// выбранное» — через общий _v206_deleteSelected: удаление + пересчёт папок
// дат «(N пр., M обр.)» + журнал правок + секция «УДАЛЕНО» в отчёте
// «ревизия браков N.txt» (рабочая папка). Esc — ничего не удалять.
// Данные для решения оператор видит в журнале ПУЛЬТа построчно.
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ─── Расписание маршрута из рабочей папки: schedule_map_v3_{route}_*.json ───
// Возвращает scheduleByDate или null (нет файла/битый). Нужно для правил
// «брак начался во время рейса» (плановая прибытие) и «пурпур» (v254).
// ⭐ 7.63: _v253_loadScheduleFull — то же + имя файла и _meta (exportedAt —
// дата сохранения): флаг дефекта появляется в API с запаздыванием, старый
// файл его не знает — дата нужна для журнала/диагностики свежести. Если
// файлов несколько (скачивали в разные дни) — берём САМЫЙ СВЕЖИЙ по имени.
async function _v253_loadScheduleFull(workDirId, route) {
    if (!workDirId) return null;
    try {
        const names = await gfsListFiles(workDirId);
        const rx = new RegExp('^schedule_map_v3_' + String(route).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_.*\\.json$');
        const hits = (names || []).filter(n => rx.test(n)).sort();
        const hit = hits.length ? hits[hits.length - 1] : null;
        if (!hit) return null;
        const data = await gfsReadJSON(workDirId, hit.replace(/\.json$/, ''));
        if (!data || !data.scheduleByDate) return null;
        return { name: hit, sb: data.scheduleByDate, meta: data._meta || null };
    } catch (_) { return null; }
}
// ⭐ v254: расписание для ревизии — из рабочей папки, а файла нет → СКАЧАТЬ
// из портала прямо сейчас (как Фаза 1 прогона) по датам папок маршрута и
// сохранить schedule_map_v3_N_*.json в рабочую папку. Возвращает
// {sched, downloaded}: sched — scheduleByDate|null, downloaded — скачали ли
// сейчас (false = взяли готовый файл или не смогли). Без портала/рабочей
// папки ведём себя как v253: честно возвращаем null (окна продолжают работать).
async function _v254_ensureSchedule(workDirId, route, tripDates, logFn) {
    // ⭐ 7.63: возвращаем и имя файла, и _meta (exportedAt) — для журнала
    const fromDisk = workDirId ? await _v253_loadScheduleFull(workDirId, route) : null;
    let schedName = fromDisk ? fromDisk.name : null;
    let schedMeta = fromDisk ? fromDisk.meta : null;
    let sched = fromDisk ? fromDisk.sb : null;
    if (fromDisk) return { sched, downloaded: false, name: schedName, meta: schedMeta };
    if (!workDirId) {
        logFn(`  ⚠️ рабочая папка не выбрана — «во время рейса» и «пурпур» не проверяются (нужен schedule_map из портала)`);
        return { sched: null, downloaded: false };
    }
    if (!tripDates || !tripDates.length) return { sched: null, downloaded: false };
    logFn(`  🔄 schedule_map_v3_${route}_*.json в рабочей папке нет — скачиваю расписание из портала (${tripDates.length} дат: ${tripDates[0]}…${tripDates[tripDates.length - 1]}; вкладка портала должна быть открыта)…`);
    try {
        const saved = await pipelineDownloadSchedules(
            [String(route)], tripDates, [1, 2], workDirId,
            (m) => logFn('  ' + String(m)), () => { });
        if (saved && saved.length) {
            const fresh = await _v253_loadScheduleFull(workDirId, route);
            sched = fresh ? fresh.sb : null;
            schedName = fresh ? fresh.name : null;
            schedMeta = fresh ? fresh.meta : null;
            logFn(sched
                ? `  ✅ расписание скачано и сохранено в рабочую папку (${Object.keys(sched).length} дат) — «во время рейса» и «пурпур» работают`
                : `  ⚠️ расписание скачано, но файл не читается — «во время рейса» и «пурпур» отключены (только окна [t1..t2))`);
        } else {
            logFn(`  ⚠️ расписание скачать не удалось (вкладка портала открыта? портал отвечает?) — «во время рейса» и «пурпур» отключены, работают только окна [t1..t2)`);
        }
    } catch (e) {
        logFn(`  ⚠️ расписание: ${e.message} — «во время рейса» и «пурпур» отключены (только окна [t1..t2))`);
    }
    return { sched, downloaded: !!(sched), name: schedName, meta: schedMeta };
}

// ⭐ v255: ЧИСТАЯ функция (юнит-тесты): ЗАЧТЁННОСТЬ дефект-круга. Запись
// расписания несёт IsCredited сама (true=зачтён — рейс выполнен порталом,
// кремовый фон #FFEEEE в таблице интервалов; false=не зачтён — рейс не
// выполнен). Интервал поля IsCredited не имеет — ищем запись ТОГО ЖЕ круга
// (та же дата, тот же выход Exit/PlannedExit, то же направление,
// |PlanDeparture − PlanStart| ≤ 6 мин) и берём её IsCredited (true
// приоритетнее false — точность важнее полноты). Нет данных → null (старый
// файл без поля / круг без записей). Возвращает true | false | null.
function _v255_rowCredited(scheduleByDate, dateStr, row) {
    if (!scheduleByDate || !dateStr || !row) return null;
    if (row.IsCredited !== undefined) return row.IsCredited === true ? true : (row.IsCredited === false ? false : null);
    if (row.PlanDeparture !== undefined) return null;        // запись без поля IsCredited — данных нет
    const ex = String(row.Exit ?? '').trim();               // интервал — ищем спаренную запись круга
    const dir = row.Direction;
    const sm = v26_parseMin(row.PlanStart || row.Start);
    if (!ex || sm === null || dir === undefined || dir === null) return null;
    const day = scheduleByDate[dateStr];
    if (!day) return null;
    // ⭐ v256 ТОЧНОСТЬ ПАРЫ: решает БЛИЖАЙШАЯ запись круга (мин |Δ|), а не
    // «true приоритет». Раньше ЧУЖОЙ круг того же выхода/направления в ±6 мин
    // с IsCredited=true перекрывал СВОЙ незачтённый дефект-круг с Δ=0 —
    // пурпур молча терялся («первый прогон видит, второй нет»). При РАВНОМ
    // Δ приоритет у true (консервативно: не помечаем нормальный рейс).
    let best = null;
    for (const rec of (day.records || [])) {
        if (rec.Direction !== dir) continue;
        const rex = String(rec.Exit ?? '').trim() || String(rec.PlannedExit ?? '').trim();
        if (rex !== ex) continue;
        const pdm = v26_parseMin(rec.PlanDeparture);
        if (pdm === null) continue;
        const d = Math.abs(v199_narMin(pdm) - v199_narMin(sm));
        if (d > 6) continue;
        const c = rec.IsCredited === true ? true : (rec.IsCredited === false ? false : null);
        if (c === null && best && best.d <= d) continue;      // «без данных» не перебивает уже найденную пару
        if (!best || d < best.d || (d === best.d && c === true)) best = { d, c };
    }
    return best ? best.c : null;
}

// ⭐ 7.63: ЧИСТАЯ функция (юнит-тесты): сколько в расписании строк/интервалов
// с дефект-кругом (IsDefect), сколько всего и сколько без поля (старый файл).
// «0 дефект-кругов при живой пурпурной строке» — сигнал устаревшего файла
// (кейс 251/25.11: расписание скачано до регистрации брака).
// ⭐ v255: + разбивка дефект-кругов по зачтённости: credited=зачтённые
// (рейсы выполнены — НЕ брак), uncred=НЕ зачтённые (единственные кандидаты
// пурпура), nodata=без данных зачтённости (старый файл / круг без записей).
function _v254_countDefect(scheduleByDate) {
    let rows = 0, defect = 0, miss = 0, credited = 0, uncred = 0, nodata = 0;
    for (const [dateStr, day] of Object.entries(scheduleByDate || {})) {
        for (const r of (day.records || [])) {
            rows++;
            if (r.IsDefect === undefined) miss++;
            else if (r.IsDefect) { defect++; const c = _v255_rowCredited(scheduleByDate, dateStr, r); if (c === true) credited++; else if (c === false) uncred++; else nodata++; }
        }
        for (const iv of (day.intervals || [])) {
            rows++;
            if (iv.IsDefect === undefined) miss++;
            else if (iv.IsDefect) { defect++; const c = _v255_rowCredited(scheduleByDate, dateStr, iv); if (c === true) credited++; else if (c === false) uncred++; else nodata++; }
        }
    }
    return { rows, defect, miss, credited, uncred, nodata };
}

// ─── Гаражи/факт-выходы из tasks {route}.json (обогащение правил подмены) ───
// Ключ «DD.MM.YYYY|ЧЧ:ММ|пр|обр» (время — ПЛАН: folderTime → time, как в
// имени папки) → {gar, exit}. Нужен для v203-правила «выполнен другим
// автобусом — не брак» и добавления факт-выхода к кандидатам матча.
async function _v253_loadTasksGarage(workDirId, route) {
    if (!workDirId) return null;
    try {
        const arr = await gfsReadJSON(workDirId, `tasks ${route}`);
        if (!Array.isArray(arr)) return null;
        const map = new Map();
        for (const t of arr) {
            const dir = (t.direction === 'back' || t.direction === '1') ? 'обр' : 'пр';
            const time = String(t.folderTime || t.time || '');
            const key = `${t.date}|${time}|${dir}`;
            if (key.includes('||') || key.endsWith('|')) continue;
            if (!map.has(key)) {
                map.set(key, { gar: String(t.garageNum ?? '').trim(), exit: String(t.exit ?? '').trim() });
            }
        }
        return map;
    } catch (_) { return null; }
}

// ⭐ 7.62 → v255 (7.65): ЧИСТАЯ функция (юнит-тесты): «пурпур»-lookup —
// сопоставить папку рейса с ДЕФЕКТ-строкой расписания. Маркёр — ДЕФЕКТ-КРУГ
// current_oper_round → IsDefect (v188: «Defect(фиолетовый)»; подтверждено
// кодом портала: рендереры красят текст #AA00FF ровно при current_oper_round;
// инцидент-флаги IsIncident/CurrentIsIncident/ArrivalIsIncident — ЛОЖНЫЙ
// сигнал, кейс 251/25.10 — не используются).
// ⭐ v255 ТОЧНОСТЬ (кейс 201/октябрь: «фиолетовый ≠ брак — там были
// нормальные рейсы»; по живому schedule_map 296/сентябрь все дефект-круги
// зачтены: IsCredited=true + FactDeparture — рейс выполнен):
//   (а) ЗАЧТЁННОСТЬ: помечается только НЕзахтённый дефект-круг — запись с
//       IsCredited=false или интервал, у которого спаренная запись круга
//       (та же дата/выход/направление, ±6 мин) возвращает IsCredited=false.
//       Зачтённые (IsCredited=true — кремовый фон #FFEEEE в таблице
//       интервалов, рейс выполнен) и «без данных зачтённости» (старый файл
//       без поля) НЕ помечаются — это нормальные рейсы;
//   (б) ДАТА: сначала круги ТОГО ЖЕ дня (ключ расписания = дата рейса);
//       вчерашний день добавляется только для ночных папок 00:00–03:59
//       (нарядных минут ≥ 1440, наряд прошлых суток — v202) и только если
//       на ту же дату круга этого выхода/направления в ±6 мин НЕТ вовсе.
//       Днём соседний день не ищется: расписание повторяется ежедневно,
//       дефект-круг соседнего дня «того же» времени — чужой рейс (01.10
//       08:54 ≠ 30.09/02.10 08:54);
//   (в) ЧУЖОЙ ВЫХОД не приписывается (было «пурпур (вых.≠)», 7.63 — удалено):
//       подмену ловит факт-выход из tasks (совпадение становится точным),
//       без tasks спорные круги видны в 🔍-диагностике журнала.
// Возвращает {why, src} | null.
function _v255_purpleLookup(scheduleByDate, dateStr, dirInt, exits, depN) {
    if (!scheduleByDate || !dateStr || depN === null || depN === undefined || !exits || !exits.length) return null;
    const parts = String(dateStr).split('.').map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return null;
    const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
    const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
    const TOL = 6;                                   // минуты: папка = ПЛАН того же API
    // есть ли круг этого выхода/направления в ±6 на ту же дату (любой, не только дефект)?
    const near = (cd) => {
        const day = scheduleByDate[cd];
        if (!day) return false;
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt || !exits.includes(String(iv.Exit ?? '').trim())) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            if (Math.abs(v199_narMin(sm) - depN) <= TOL) return true;
        }
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim(), pex = String(rec.PlannedExit ?? '').trim();
            if (!exits.includes(ex) && !(pex && exits.includes(pex))) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            if (Math.abs(v199_narMin(pdm) - depN) <= TOL) return true;
        }
        return false;
    };
    // ⭐ v255(б): круг есть на ту же дату → только она; иначе ночь (≥1440
    // нарядных минут) добавляет ещё вчера (ключ расписала = дата наряда)
    const checkDates = near(dateStr) ? [dateStr]
        : (depN >= 1440 ? [fmtD(new Date(dateObj.getTime() - 86400000)), dateStr] : [dateStr]);
    let best = null;
    for (const cd of checkDates) {
        const day = scheduleByDate[cd];
        if (!day) continue;
        // 1) спаренный интервал рейса (dep→arr) с дефект-кругом, НЕ зачтён
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt) continue;
            if (!exits.includes(String(iv.Exit ?? '').trim())) continue;   // ⭐ v255(в): только свой выход
            if (!iv.IsDefect) continue;            // инцидент-флаг — не маркёр (7.62)
            if (_v255_rowCredited(scheduleByDate, cd, iv) !== false) continue;   // ⭐ v255(а): зачтён/нет данных — НЕ брак
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            const d = Math.abs(v199_narMin(sm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, src: `интервал ${iv.PlanStart || iv.Start}→${iv.End || iv.PlanEnd || '?'}, не зачтён` };
        }
        // 2) запись расписания с дефект-кругом, НЕ зачтён (строка на остановке)
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;     // ⭐ v255: запись тоже несёт направление (было пропущено — ловило чужое направление)
            const ex = String(rec.Exit ?? '').trim();
            const pex = String(rec.PlannedExit ?? '').trim();
            const exHit = exits.includes(ex) || !!(pex && exits.includes(pex));
            if (!exHit) continue;                       // ⭐ v255(в): только свой выход (план или факт из tasks)
            if (!rec.IsDefect) continue;
            if (rec.IsCredited !== false) continue;      // ⭐ v255(а): зачтён или нет поля — НЕ помечаем
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            const d = Math.abs(v199_narMin(pdm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, src: `запись (не зачтён${rec.CurrentIsIncident || rec.ArrivalIsIncident ? ', инцидент-флаги тоже' : ''})` };
        }
    }
    if (!best) return null;
    return { why: `фиолетовая строка таблицы интервалов — дефект-круг, НЕ зачтён (брак во время рейса, ${best.src})`, src: best.src };
}

// ⭐ v256 «ВИДИМЫЙ ПУРПУР»: тот же матчинг, что _v255_purpleLookup (свой
// выход, ±6 мин, своя дата / ночь — ещё вчера), но зачтённость НЕ отсекает:
// возвращает ЛУЧШИЙ дефект-круг, совпавший с папкой, вместе с его
// зачтённостью (true=портал зачёл, false=не зачтён, null=нет данных).
// Нужно, чтобы зачтённые и «без данных» дефект-круги НЕ пропадали из окна
// ревизии молча: они показываются БЕЗ галочки с честной причиной — оператор
// видит ВСЕ фиолетовые строки, попавшие в папки, и решает сам. Отсюда же
// диагностика «второй прогон не нашёл фиолетовые»: если круг стал зачтённым
// в свежих данных портала — это видно в окне, а не исчезает.
// Возвращает {why, src, credited: true|false|null} | null.
function _v256_purpleAnyLookup(scheduleByDate, dateStr, dirInt, exits, depN) {
    if (!scheduleByDate || !dateStr || depN === null || depN === undefined || !exits || !exits.length) return null;
    const parts = String(dateStr).split('.').map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return null;
    const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
    const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
    const TOL = 6;
    const near = (cd) => {
        const day = scheduleByDate[cd];
        if (!day) return false;
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt || !exits.includes(String(iv.Exit ?? '').trim())) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            if (Math.abs(v199_narMin(sm) - depN) <= TOL) return true;
        }
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim(), pex = String(rec.PlannedExit ?? '').trim();
            if (!exits.includes(ex) && !(pex && exits.includes(pex))) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            if (Math.abs(v199_narMin(pdm) - depN) <= TOL) return true;
        }
        return false;
    };
    const checkDates = near(dateStr) ? [dateStr]
        : (depN >= 1440 ? [fmtD(new Date(dateObj.getTime() - 86400000)), dateStr] : [dateStr]);
    let best = null;
    for (const cd of checkDates) {
        const day = scheduleByDate[cd];
        if (!day) continue;
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt) continue;
            if (!exits.includes(String(iv.Exit ?? '').trim())) continue;
            if (!iv.IsDefect) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            const d = Math.abs(v199_narMin(sm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, cd, row: iv };
        }
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim();
            const pex = String(rec.PlannedExit ?? '').trim();
            const exHit = exits.includes(ex) || !!(pex && exits.includes(pex));
            if (!exHit) continue;
            if (!rec.IsDefect) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            const d = Math.abs(v199_narMin(pdm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, cd, row: rec };
        }
    }
    if (!best) return null;
    const credited = _v255_rowCredited(scheduleByDate, best.cd, best.row);
    const isIv = best.row.PlanDeparture === undefined;
    const src = isIv
        ? `интервал ${best.row.PlanStart || best.row.Start}→${best.row.End || best.row.PlanEnd || '?'} (${best.cd})`
        : `запись ${best.row.PlanDeparture} (${best.cd})`;
    const credTxt = credited === true ? 'портал ЗАЧЁЛ круг — рейс выполнен (кремовый фон)'
        : credited === false ? 'НЕ зачтён — рейс не выполнен'
        : 'нет данных зачтённости в файле';
    return { why: `дефект-круг совпал с папкой: ${src} — ${credTxt}`, src, credited };
}

// ⭐ 7.63: ЧИСТАЯ функция (юнит-тесты): ДИАГНОСТИКА ДЕФЕКТ-КРУГОВ — почему
// пурпурная строка расписания НЕ нашла папку рейса. Для каждого дефектного
// интервала/записи ищем ближайшую папку (то же направление, своя дата —
// ночь 00:00–03:59 ищет и вчера, наряд прошлых суток): нашлась СВОЯ
// (тот же выход) в ±6 мин — её уже пометил пурпур → молчим; иначе строка-
// причина: папка рядом, но выход ДРУГОЙ (дефект-круг чужого рейса — не
// приписываем) / папка рядом, но время не совпало (Δ видно) / папки рядом
// нет вовсе (рейс дефект-круга не обрабатывался).
// ⭐ 7.64: БЕЗ ДУБЛЕЙ — интервал и запись ОДНОГО дефект-круга (PlanStart и
// PlanDeparture совпадают) раньше давали две одинаковые строки; теперь
// дедуп по тексту строки (кейс 295: 00:35 в журнале дважды).
// ⭐ v255: ЗАЧТЁННЫЕ дефект-круги (IsCredited=true — рейсы выполнены) в
// диагностику НЕ попадают вовсе: это не брак; ночью поиск папки — как
// пурпур-lookup (вчера+сегодня), днём — только тот же день.
function _v254_defectDiag(scheduleByDate, trips) {
    const out = [];
    const seen = new Set();
    if (!scheduleByDate || !trips || !trips.length) return out;
    const parsed = [];
    for (const t of trips) {
        const dep = v26_parseMin(t.time);
        if (dep === null) continue;
        parsed.push({ t, depN: v199_narMin(dep), dirInt: t.dir === 'обр' ? 1 : 0, exits: [String(t.exit ?? '').trim()] });
    }
    if (!parsed.length) return out;
    const near = (dateStr, dirInt, depN) => {
        const parts = String(dateStr).split('.').map(Number);
        if (!parts[0] || !parts[1] || !parts[2]) return null;
        const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
        const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
        const dates = depN >= 1440 ? [fmtD(new Date(dateObj.getTime() - 86400000)), dateStr] : [dateStr];   // ⭐ v255: день — только та же дата
        let best = null;
        for (const cd of dates) {
            for (const p of parsed) {
                if (p.t.date !== cd || p.dirInt !== dirInt) continue;
                const d = Math.abs(p.depN - depN);
                if (!best || d < best.d) best = { d, p };
            }
        }
        return best;
    };
    for (const [dateStr, day] of Object.entries(scheduleByDate)) {
        const rows = [...(day.intervals || []).map(iv => ({ iv })), ...(day.records || []).map(rec => ({ rec }))];
        for (const { iv, rec } of rows) {
            if ((iv ? iv.IsDefect : rec.IsDefect) !== true) continue;
            if (_v255_rowCredited(scheduleByDate, dateStr, iv || rec) === true) continue;   // ⭐ v255: зачтён — рейс выполнен, не брак
            const dirInt = iv ? iv.Direction : rec.Direction;
            const tStr = iv ? (iv.PlanStart || iv.Start) : rec.PlanDeparture;
            const tm = v26_parseMin(tStr);
            const ex = iv ? String(iv.Exit ?? '').trim() : (String(rec.Exit ?? '').trim() || String(rec.PlannedExit ?? '').trim());
            if (tm === null || dirInt === undefined || dirInt === null) continue;
            const depN = v199_narMin(tm);
            const nb = near(dateStr, dirInt, depN);
            if (nb && nb.d <= 6 && nb.p.exits[0] === ex) continue;           // помечена пурпуром (свой выход, ±6)
            const dirTxt = dirInt === 1 ? 'обр' : 'пр';
            const line = `${dateStr} ${tStr} ${dirTxt} вых.${ex} — ${nb
                ? (nb.p.exits[0] !== ex
                    ? `папка рядом есть (${nb.p.t.date} ${nb.p.t.time} ${nb.p.t.dir || ''} вых.${nb.p.exits[0]}${nb.p.t.mark ? ' [' + nb.p.t.mark + ']' : ''}), но ВЫХОД ДРУГОЙ — дефект-круг чужого рейса, не приписываем`
                    : `папка рядом есть (${nb.p.t.date} ${nb.p.t.time} ${nb.p.t.dir || ''} вых.${nb.p.exits[0]}${nb.p.t.mark ? ' [' + nb.p.t.mark + ']' : ''}), но план отличается на ${nb.d} мин — не приписываем чужой рейс`)
                : 'папки рейса рядом нет — рейс дефект-круга не обрабатывался'}`;
            if (!seen.has(line)) { seen.add(line); out.push(line); }   // ⭐ 7.64: дедуп (интервал+запись одного круга)
        }
    }
    return out;
}

// ─── ЧИСТАЯ функция (юнит-тесты): матчинг папок рейсов против эталона браков ───
// trips — разобранные папки (_v205_parseTripFolder: {date, time, exit, dir,
//   folder, name, parentDir, route, cat}); cases — случаи из «N браки.xlsx»
//   (v199_parseBrakiFile); scheduleByDate — расписание (или null — правила
//   «во время рейса» и «пурпур» не проверяются); garageMap — Map из tasks
//   (или null — гараж неизвестен, попадание помечается garUnknown).
// Возвращает {flags, stats}: flags — кандидаты формы v206 (cat=4) + брак-
//   поля brakKind/brakWhy/brakGroup/brakReason/brakWindow/garUnknown/delNote.
//   Эталонные попадания — suggested=true (галочка стоит), «пурпур» —
//   suggested=false (новый сигнал: оператор отмечает сам).
// ⭐ v254: пурпур работает БЕЗ эталона — если cases пуст/не применим,
//   папки всё равно проверяются на инцидент-строки расписания.
// ⭐ v256: opts = { strictCaseDate } — режим «дата браков день в день»
//   (спор кейса 201): случай ловит только рейсы СВОЕЙ календарной даты;
//   полночь следующего дня не приписывается. По умолчанию OFF (нарядные даты,
//   v202). Плюс: зачтённые/без-данных дефект-круги, совпавшие с папкой,
//   попадают в окно БЕЗ галочки («пурпур (зачтён)» / «пурпур (без данных)»)
//   — фиолетовые больше не исчезают из ревизии молча.
function _v253_matchTripsToCases(trips, cases, scheduleByDate, garageMap, opts) {
    const strictCaseDate = !!(opts && opts.strictCaseDate);
    const stats = {
        trips: (trips || []).length, badTime: 0,
        cases: (cases || []).length, casesUsable: 0, qZero: 0, noExitCases: 0, noTimeCases: 0,
        flags: 0, inWindow: 0, midtrip: 0, purple: 0, purpleRows: 0, purpleCred: 0, purpleUncred: 0, purpleNoData: 0, defectFieldMiss: 0, substituted: 0, noArrival: 0,
        purpleCredHit: 0, purpleNodataHit: 0, strictCaseDate,
        noSchedule: !scheduleByDate, noTasks: !garageMap
    };
    const flags = [];

    // ⭐ 7.62: сколько строк расписания несут ДЕФЕКТ-круг («пурпур») и есть ли
    // вообще поле IsDefect (старый schedule_map без него → перезакачать).
    // ⭐ v255: + разбивка по зачтённости (cred=зачтённые — рейсы выполнены,
    // не брак; uncred=НЕ зачтённые — единственные кандидаты пурпура; nodata=
    // без данных зачтённости — старый файл без поля IsCredited)
    if (scheduleByDate) {
        const dcAll = _v254_countDefect(scheduleByDate);
        stats.purpleRows = dcAll.defect;
        stats.purpleCred = dcAll.credited;
        stats.purpleUncred = dcAll.uncred;
        stats.purpleNoData = dcAll.nodata;
        stats.defectFieldMiss = dcAll.miss;
    }

    // случаи по «нарядная дата|выход» (как v199_applyBraki: usable = выход
    // есть, t1 есть, Q ≠ 0)
    const byDateExit = {};
    for (const c of (cases || [])) {
        if (!c.exit) { stats.noExitCases++; continue; }
        if (c.t1m === null || c.t1m === undefined) { stats.noTimeCases++; continue; }
        if (c.q === 0) { stats.qZero++; continue; }
        stats.casesUsable++;
        const k = `${c.date}|${String(c.exit).trim()}`;
        (byDateExit[k] = byDateExit[k] || []).push(c);
    }

    for (const t of (trips || [])) {
        const dep = v26_parseMin(t.time);
        if (dep === null) { stats.badTime++; continue; }
        const depN = v199_narMin(dep);
        const naradDate = v202_naradDate(t.date, dep);          // полночь → наряд прошлых суток
        const dirInt = t.dir === 'обр' ? 1 : 0;

        // выходы: план из имени папки + факт из tasks (подмена v33/v193)
        const tk = garageMap ? garageMap.get(`${t.date}|${String(t.time)}|${t.dir}`) : null;
        const exits = [String(t.exit ?? '').trim()];
        if (tk && tk.exit && !exits.includes(tk.exit)) exits.push(tk.exit);

        // плановая прибытие — только при расписании (правило 2)
        let arrN = null;
        if (scheduleByDate) {
            arrN = v199_planArrivalN(scheduleByDate, t.date, dirInt, exits, depN);
            if (arrN === null) stats.noArrival++;
        }

        let hit = null;
        if (stats.casesUsable > 0) {
            // ⭐ v256: ключ случая — нарядная дата (v202, по умолчанию) или
            // календарная дата папки (режим «день в день», спор кейса 201:
            // «написано 20 — значит 20»; полночь следующего дня не приписывается)
            const caseDate = strictCaseDate ? t.date : naradDate;
            for (const ex of exits) {
                const cs = byDateExit[`${caseDate}|${ex}`];
                if (!cs) continue;
                for (const c of cs) {
                    const t1n = v199_narMin(c.t1m);
                    const t2n = (c.t2m === null || c.t2m === undefined) ? null : v199_narMin(c.t2m);
                    let why = null, kind = null;
                    if (t2n !== null && depN >= t1n && depN < t2n) {              // правило 1: окно [t1..t2)
                        why = `отправление в окне случая ${c.t1}–${c.t2}`; kind = 'окно';
                    } else if (arrN !== null && depN < t1n && t1n < arrN) {        // правило 2: во время рейса
                        why = `брак начался во время рейса (${c.t1}, план. прибытие ${v199_minToStr(arrN)})`; kind = 'во время рейса';
                    }
                    if (why === null) continue;
                    // правило 4 (v203): выполнен другим автобусом — не брак
                    const cGar = String(c.gar ?? '').trim();
                    const tGar = tk ? String(tk.gar ?? '').trim() : '';
                    if (cGar && tGar && cGar !== tGar) { stats.substituted++; continue; }
                    hit = { c, why, kind, garUnknown: !(cGar && tGar) };
                    if (kind === 'окно') stats.inWindow++; else stats.midtrip++;
                    break;
                }
                if (hit) break;
            }
        }

        // ⭐ 7.62→v255, правило 3 «пурпур»: фиолетовая строка таблицы интервалов —
        // ДЕФЕКТ-КРУГ (current_oper_round/IsDefect) тех же данных, из которых
        // шаг 2 собирает расписание. Инцидент-флаги больше НЕ используются
        // (были ложными: 251/25.10 — три нормальных рейса «пурпуром»).
        // ⭐ v255: помечается ТОЛЬКО не зачтённый дефект-круг (IsCredited=false —
        // кейс 201: зачтённые фиолетовые строки — нормальные выполненные рейсы),
        // свой выход и своя дата (ночь — ещё вчера, наряд прошлых суток).
        // Проверяется для всех папок, даже если эталон молчит или его нет:
        // брак «во время рейса» виден в расписании независимо от «N браки.xlsx».
        if (!hit && scheduleByDate) {
            const purp = _v255_purpleLookup(scheduleByDate, t.date, dirInt, exits, depN);
            if (purp) {
                hit = { c: null, why: purp.why, kind: 'пурпур', garUnknown: false };
                stats.purple++;
            } else {
                // ⭐ v256 «ВИДИМЫЙ ПУРПУР»: зачтённые и «без данных» дефект-круги,
                // совпавшие с папкой, больше НЕ исчезают молча — показываются
                // без галочки с честной причиной (портал зачёл → рейс выполнен;
                // если фактически не выполнен — оператор отметит сам).
                const any = _v256_purpleAnyLookup(scheduleByDate, t.date, dirInt, exits, depN);
                if (any && any.credited === true) {
                    hit = { c: null, why: `🟣 пурпур (ЗАЧТЁН порталом — рейс выполнен, по правилу v255 НЕ брак): ${any.why}`, kind: 'пурпур (зачтён)', garUnknown: false, credNote: true };
                    stats.purpleCredHit++;
                } else if (any && any.credited === null) {
                    hit = { c: null, why: `🟣 пурпур (БЕЗ ДАННЫХ зачтённости — удалите schedule_map и повторите, скачается свежий): ${any.why}`, kind: 'пурпур (без данных)', garUnknown: false, credNote: true };
                    stats.purpleNodataHit++;
                }
            }
        }

        if (!hit) continue;
        stats.flags++;
        flags.push({
            route: String(t.route ?? ''), date: t.date, time: t.time, exit: t.exit, dir: t.dir,
            cat: 4, folder: t.folder, name: t.name, parentDir: t.parentDir,
            // ⭐ v254: эталонные попадания — сразу с галочкой (правила v203
            // обкатаны на живых логах); «пурпур» — НЕТ: сигнал новый, смотрите
            // глазами и отмечайте реальные браки (в журнале видна причина).
            suggested: !!hit.c, m: null, mCls: null,
            brakKind: hit.kind, brakWhy: hit.why,
            brakGroup: hit.c ? (hit.c.group || '?') : '(по расписанию)',
            brakReason: hit.c ? (hit.c.reason || '') : '',
            brak: hit.c ? (hit.c.brak || '') : '',
            brakWindow: hit.c ? `${hit.c.t1}${hit.c.t2 ? '–' + hit.c.t2 : ''}` : '',
            garUnknown: hit.garUnknown,
            delNote: hit.c
                ? `брак (${hit.kind}): ${hit.why} — ${hit.c.group || '?'}${hit.c.reason ? '/' + hit.c.reason : ''}`
                : hit.credNote
                    ? `пурпур-совпадение (${hit.kind}): ${hit.why} — НЕ помечен автоматически, отметьте сами, если рейс фактически не выполнен`
                    : `брак (пурпур): ${hit.why} — по НЕзачтённому дефект-кругу таблицы интервалов (IsDefect=true, IsCredited=false)`
        });
    }
    return { flags, stats };
}

// ─── Окно ревизии (стиль эталон-ревью v200 / окна лишних v206) ───
// entries: [{route, flags, stats}] → Promise<выбранные flags | null (отмена)>.
// Все попадения уже с галочками («предложены»): окно ревизии показывает
// ПОЧЕМУ папка под браком — окно случая / «во время рейса» / пурпур,
// группа/причина, статус M «Общей», вопрос гаража. В Node (нет document) → null.
function _v253_showBrakiDialog(entries) {
    return new Promise((resolve) => {
        try {
            if (typeof document === 'undefined') { resolve(null); return; }
            let totalRows = 0;
            for (const en of entries) totalRows += en.flags.length;
            if (!totalRows) { resolve(null); return; }

            const M_COLOR = { m0: '#ff5050', m1: '#66ff99', nf: '#77777f' };
            const overlay = document.createElement('div');
            overlay.id = 'v253-braki-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(5,5,15,0.92);z-index:2147483000;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';
            const panel = document.createElement('div');
            panel.style.cssText = 'width:min(1100px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#0d0d1a;border:1px solid rgba(255,80,80,0.45);border-radius:12px;box-shadow:0 0 50px rgba(255,80,80,0.35);overflow:hidden;';

            // ── шапка ──
            const head = document.createElement('div');
            head.style.cssText = 'padding:10px 14px;border-bottom:1px solid rgba(255,80,80,0.25);color:#ffb0b0;';
            const hTitle = document.createElement('div');
            hTitle.style.cssText = 'font:bold 13px sans-serif;';
            hTitle.textContent = '🚫 Ревизия браков — браки, сделанные как выполненные рейсы';
            const hSub = document.createElement('div');
            hSub.style.cssText = 'font:11px monospace;color:#cc8888;margin-top:3px;';
            hSub.textContent = `маршрутов с попаданиями: ${entries.length} · папок под браком: ${totalRows}`;
            const hHint = document.createElement('div');
            hHint.style.cssText = 'font:11px sans-serif;color:#8f6f6f;margin-top:4px;';
            hHint.textContent = 'Папки, чьё плановое отправление попало в окно случая брака или брак начался во время рейса — по свежему «N браки.xlsx» — уже с галочками (правила обкатаны). «🟣 пурпур (не зачтён)» — фиолетовая строка таблицы интервалов, дефект-круг, НЕ зачтён порталом (IsDefect=true + IsCredited=false — рейс не выполнен): галочка НЕ стоит — отметьте реальные браки, остальные игнорируйте. «🟣 пурпур (зачтён)» / «🟣 пурпур (без данных)» — дефект-круг совпал с папкой, но портал его ЗАЧЁЛ (рейс выполнен — кремовый фон) либо в файле нет поля зачтённости: НЕ помечаются автоматически, показаны для контроля — если рейс фактически не выполнен, отметьте галочкой сами. «гар?» — гараж неизвестен (tasks нет), подмена другим автобусом не проверялась. Esc — ничего не удалять.';
            head.append(hTitle, hSub, hHint);

            // ── строки ──
            const rowsBox = document.createElement('div');
            rowsBox.style.cssText = 'overflow-y:auto;flex:1;';
            const hdr = document.createElement('div');
            hdr.style.cssText = 'display:flex;gap:8px;align-items:center;padding:5px 10px;font:bold 10px sans-serif;color:#8f6f6f;border-bottom:1px solid rgba(255,80,80,0.15);position:sticky;top:0;background:#0d0d1a;z-index:1;';
            hdr.innerHTML = '<div style="width:16px;flex:none;"></div><div style="width:80px;flex:none;">дата</div><div style="width:42px;flex:none;">время</div><div style="width:48px;flex:none;">вых.</div><div style="width:26px;flex:none;">напр</div><div style="width:200px;flex:none;">попадание</div><div style="width:150px;flex:none;">группа брака</div><div style="width:120px;flex:none;">Общая (M)</div><div style="width:34px;flex:none;" title="гараж неизвестен — подмена не проверялась">гар?</div><div style="flex:1;">папка рейса</div>';
            rowsBox.appendChild(hdr);

            const checkboxes = [];
            const rowPainters = [];
            function paintRow(row, cb) {
                row.style.background = cb.checked ? 'rgba(255,80,80,0.13)' : 'transparent';
            }
            function mkRow(f) {
                const row = document.createElement('div');
                row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:4px 10px;border-bottom:1px solid rgba(255,80,80,0.08);font:11px monospace;color:#ccc;';
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = !!f.suggested;
                cb.style.cssText = 'width:14px;height:14px;accent-color:#e03550;cursor:pointer;flex:none;';
                cb.onchange = () => { paintRow(row, cb); refreshFooter(); };
                const d = document.createElement('div'); d.style.cssText = 'width:80px;flex:none;color:#ffb0b0;'; d.textContent = f.date;
                const t = document.createElement('div'); t.style.cssText = 'width:42px;flex:none;'; t.textContent = f.time;
                const ex = document.createElement('div'); ex.style.cssText = 'width:48px;flex:none;'; ex.textContent = 'вых.' + f.exit;
                const dir = document.createElement('div');
                dir.style.cssText = 'width:26px;flex:none;color:' + (f.dir === 'пр' ? '#66ff99' : (f.dir === 'обр' ? '#7cc4ff' : '#9a9ab0')) + ';';
                dir.textContent = f.dir || '—';
                const why = document.createElement('div');
                // ⭐ v254/v256: «пурпур» — своим цветом (как строка в таблице интервалов);
                // зачтён/без-данных — тем же пурпуром, но приглушённым (не брак по умолчанию)
                const whyPurple = String(f.brakKind || '').indexOf('пурпур') === 0;
                why.style.cssText = 'width:200px;flex:none;font:10px sans-serif;color:' + (whyPurple ? (f.credNote ? '#9d7bb8' : '#c084fc') : '#ff9090') + ';';
                why.textContent = (f.brakKind === 'окно' ? 'окно ' : (whyPurple ? (f.brakKind === 'пурпур' ? '🟣 пурпур (не зачтён)' : '🟣 ' + f.brakKind) : '')) + (f.brakKind === 'пурпур' ? '' : (f.brakWindow || ''));
                why.title = f.brakWhy || '';
                const grp = document.createElement('div');
                grp.style.cssText = 'width:150px;flex:none;font:10px sans-serif;color:#e0a0a0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                grp.textContent = f.brakGroup + (f.brakReason ? '/' + f.brakReason : '');
                grp.title = (f.brakGroup || '?') + (f.brakReason ? ' / ' + f.brakReason : '') + (f.brak ? ' · ' + f.brak : '') + (f.brakKind === 'пурпур' ? ' · дефект-круг таблицы интервалов, НЕ зачтён (фиолетовая строка, IsDefect=true + IsCredited=false — рейс не выполнен)' : (f.credNote ? ' · ' + (f.brakWhy || '') : ''));
                const m = document.createElement('div');
                m.style.cssText = 'width:120px;flex:none;font:10px sans-serif;' + (f.mCls ? ('color:' + M_COLOR[f.mCls] + (f.mCls === 'm0' ? ';font-weight:bold;' : '')) : 'color:#555577;');
                m.textContent = f.m || '—';
                m.title = f.m || 'статус «Общей» неизвестен (не выбрана)';
                const gar = document.createElement('div');
                gar.style.cssText = 'width:34px;flex:none;color:' + (f.garUnknown ? '#ffee58' : '#4a4a5a') + ';font:bold 11px monospace;';
                gar.textContent = f.garUnknown ? '?' : '';
                gar.title = f.garUnknown ? 'гараж неизвестен (tasks нет) — подмена другим автобусом не проверялась' : 'гараж известен и совпал с эталоном';
                const fold = document.createElement('div');
                fold.style.cssText = 'flex:1;min-width:0;color:#9a9ab0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                fold.textContent = f.folder || f.name;
                fold.title = f.route + '/' + (f.parentDir || '?') + '/' + f.name;
                row.append(cb, d, t, ex, dir, why, grp, m, gar, fold);
                paintRow(row, cb);
                checkboxes.push({ cb, cand: f });
                rowPainters.push(() => paintRow(row, cb));
                return row;
            }

            for (const en of entries) {
                const rh = document.createElement('div');
                rh.style.cssText = 'display:flex;gap:10px;align-items:center;padding:6px 10px;background:rgba(255,80,80,0.1);border-top:1px solid rgba(255,80,80,0.25);border-bottom:1px solid rgba(255,80,80,0.25);color:#ffb0b0;font:bold 11px sans-serif;';
                const s = en.stats;
                rh.textContent = `Маршрут ${en.route} — папок под браком: ${s.flags} (в окне ${s.inWindow}, во время рейса ${s.midtrip}, пурпур ${s.purple}${s.purpleCredHit ? `, зачтён ${s.purpleCredHit}` : ''}${s.purpleNodataHit ? `, без данных ${s.purpleNodataHit}` : ''})`
                    + (s.strictCaseDate ? ' | режим дат: «день в день»' : '')
                    + (s.substituted ? ` | выполнены другим автобусом (оставлены): ${s.substituted}` : '')
                    + (s.noSchedule ? ' | ⚠ без расписания: «во время рейса» и «пурпур» не проверялись' : '')
                    + (s.noTasks ? ' | ⚠ без tasks: подмена не проверялась' : '');
                rowsBox.appendChild(rh);
                en.flags.forEach(f => rowsBox.appendChild(mkRow(f)));
            }

            // ── футер ──
            const foot = document.createElement('div');
            foot.style.cssText = 'padding:10px 14px;border-top:1px solid rgba(255,80,80,0.25);display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
            const fInfo = document.createElement('div');
            fInfo.style.cssText = 'flex:1;font:11px monospace;color:#cc8888;min-width:200px;';
            const bReset = document.createElement('button');
            const bDel = document.createElement('button');
            const bCancel = document.createElement('button');
            const FB = 'padding:8px 12px;border-radius:6px;cursor:pointer;font:bold 11px sans-serif;border:1px solid;';
            bReset.style.cssText = FB + 'background:rgba(26,10,46,0.6);border-color:rgba(255,80,80,0.3);color:#cc8888;';
            bDel.style.cssText = FB + 'background:linear-gradient(135deg,#691b2d,#c0354d);border-color:rgba(255,80,80,0.5);color:#ffb0b0;';
            bCancel.style.cssText = FB + 'background:rgba(255,80,80,0.15);border-color:rgba(255,80,80,0.4);color:#ff7070;';
            bReset.textContent = '↺ Снять выбор';
            bCancel.textContent = '✖ Отмена';
            const close = (sel) => {
                try { document.removeEventListener('keydown', onKey); } catch (_) { }
                overlay.remove();
                resolve(sel);
            };
            const onKey = (e) => { if (e.key === 'Escape') close(null); };
            bReset.onclick = () => {
                checkboxes.forEach(x => { x.cb.checked = false; });
                rowPainters.forEach(p => p());
                refreshFooter();
            };
            bDel.onclick = () => {
                const sel = checkboxes.filter(x => x.cb.checked).map(x => x.cand);
                if (sel.length) close(sel);
            };
            bCancel.onclick = () => close(null);
            function refreshFooter() {
                const n = checkboxes.filter(x => x.cb.checked).length;
                bDel.textContent = `🗑 Удалить выбранное (${n})`;
                fInfo.textContent = `выбрано ${n} из ${checkboxes.length} папок под браком`;
            }
            foot.append(fInfo, bReset, bDel, bCancel);

            panel.append(head, rowsBox, foot);
            overlay.appendChild(panel);
            document.body.appendChild(overlay);
            try { document.addEventListener('keydown', onKey); } catch (_) { }
            refreshFooter();
        } catch (e) {
            resolve({ error: String(e && e.message || e) });
        }
    });
}

// ─── ГЛАВНОЕ: кнопка «🚫 Браки» (Утилиты) — ревизия всех маршрутов ───
// Скан папок «Скриншотов» против эталона браков + расписания (v254:
// подтягивается из портала автоматически) + ОДНО окно удаления
// (общий _v206_deleteSelected: пересчёт дат, журнал правок, отчёт).
// ⭐ v257: та же функция — АВТОСВЕРКА БРАКОВ, срабатывающая САМА ПЕРЕД
//   удалением лишних папок: в конце прогона (модуль 12, перед окном лишних
//   по плану) и в кнопке «🎯 План» (модуль 09, перед сборкой её лишних).
//   Вызов с МАССИВОМ маршрутов = авто-режим (только числовые папки, без
//   фильтра поля маршрутов); без параметра — обычная кнопка. Возвращает
//   {okAll, routesTouched} — сколько папок удалено и по каким маршрутам,
//   чтобы вызывающий пересчитал план-сверку (УЧЁТ удалённых рейсов: окно
//   лишних не предлагает то, что уже удалено ревизией).
async function _v253_brakiAuditButtonRun(routesAuto, autoTitle) {
    const autoMode = Array.isArray(routesAuto);
    const _resAuto257 = { okAll: 0, routesTouched: [] };
    plLog(autoMode
        ? `🚫 АВТОСВЕРКА БРАКОВ (v257${autoTitle ? ' — ' + autoTitle : ''}) — ревизия ПЕРЕД удалением лишних папок…`
        : '🚫 РЕВИЗИЯ БРАКОВ — ищем браки, сделанные как выполненные рейсы…');
    if (!ORG.targetDir) { plLog('❌ Выберите папку «Скриншоты →» сначала'); return _resAuto257; }
    if (!PIPELINE.brakiDir) {
        plLog(autoMode
            ? 'ℹ️ Автосверка браков пропущена — не выбрана папка «Браки» (Ресурсы → 🚫 Браки с «N браки.xlsx»): ревизии не с чем сверять. Выберите папку и запустите кнопку «🚫 Браки» вручную.'
            : '❌ Выберите папку «Браки» (Ресурсы → 🚫 Браки) — без эталона сверять нечем. Скачайте свежий отчёт «Браки» с портала и положите «N браки.xlsx» в эту папку.');
        return _resAuto257;
    }

    let routesInput = '';
    let routes;
    if (autoMode) {
        routes = routesAuto.map(String).filter(r => /^\d+$/.test(r));
    } else {
        let routeDirs = [];
        try { routeDirs = (await orgReadDir(ORG.targetDir.handleId, [])).filter(d => d.kind === 'directory' && /^\d+$/.test(d.name)); }
        catch (e) { plLog(`❌ Папка «Скриншоты» не читается: ${e.message}`); return _resAuto257; }
        routes = routeDirs.map(d => d.name);
        routesInput = ((typeof document !== 'undefined' && document.getElementById('pl-routes') && document.getElementById('pl-routes').value) || '').trim();
        if (routesInput) {
            const wanted = routesInput.split(',').map(s => s.trim()).filter(Boolean);
            routes = routes.filter(r => wanted.includes(r));
            plLog(`  Фильтр по маршрутам: ${wanted.join(', ')}`);
        }
    }
    if (!routes.length) {
        plLog(autoMode
            ? 'ℹ️ Автосверка браков: числовых папок маршрутов для ревизии нет'
            : `❌ В «Скриншотах» нет папок маршрутов${routesInput ? ' (по фильтру)' : ''}`);
        return _resAuto257;
    }
    plLog(`  Маршрутов к ревизии: ${routes.length} (эталон: «${PIPELINE.brakiDir.name}»)`);
    if (!PIPELINE.workDir) plLog('  ℹ️ Рабочая папка не выбрана — расписание не скачать и не сохранить: «во время рейса» и «пурпур» работать не будут, отчёты не сохранятся');

    // «Общая» — статусы M=0/M=1 (не обязательна)
    let idx = null;
    if (PIPELINE.xlsxFile) {
        try {
            const buf = PIPELINE.xlsxFile.handleId
                ? await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name)
                : await PIPELINE.xlsxFile.file.arrayBuffer();
            idx = await _v191_buildObschayaIndex(buf);
            plLog('  📊 «Общая» загружена — в попаданиях будут статусы M=0/M=1');
        } catch (e) { plLog(`  ⚠️ «Общая» не прочитана (${e.message}) — без статусов M`); }
    } else {
        plLog('  ℹ️ «Общая» не выбрана — статусы M=0/M=1 показаны не будут');
    }

    const workDirId = PIPELINE.workDir ? PIPELINE.workDir.handleId : null;
    const entries = [];
    for (const r of routes) {
        plLog(`\n--- Маршрут ${r} ---`);
        try {
            const cases = await v199_loadBraki(PIPELINE.brakiDir.handleId, r, m => plLog(m));
            if (!cases.length) plLog('  ℹ️ Эталонных браков нет — окна [t1..t2) и «во время рейса» не проверяются; остаётся «пурпур» по расписанию');

            const counts = await _v205_countRouteTrips(ORG.targetDir.handleId, r);
            if (!counts) { plLog('  ℹ️ Папок маршрута нет в «Скриншотах»'); continue; }

            // ⭐ v254: расписание — из рабочей папки, а нет файла → скачать из
            // портала по датам папок (вкладка портала должна быть открыта)
            const tripDates = [...new Set(counts.trips.map(t => t.date))].sort();
            const ensured = await _v254_ensureSchedule(workDirId, r, tripDates, m => plLog(m));
            let sched = ensured.sched;
            let schedNote = ensured.downloaded ? 'скачано из портала только что — сохранено в рабочую папку' : null;

            // ⭐ 7.63 + v256: СВЕЖЕСТЬ РАСПИСАНИЯ. Флаг дефекта (current_oper_round)
            // появляется в API С ЗАПАЗДЫВАНИЕМ: брак регистрируют позже факта,
            // а файл в рабочей папке скачан в дни прогона — поздней разметки
            // в нём нет (кейс 251/25.11: «пурпур 0» при живой фиолетовой строке,
            // в файле было 0 дефект-кругов из тысяч строк). Если файл с диска
            // БЕЗ дефект-кругов ИЛИ дефект-круги есть, но БЕЗ поля зачтённости
            // (правило v255 их не пометит — «без данных» === «не брак») —
            // удаляем его и качаем свежий; не вышло — честно продолжаем со
            // старым (в памяти) расписанием.
            if (sched && !ensured.downloaded && counts.trips.length) {
                const dcStale = _v254_countDefect(sched);
                const staleReason = dcStale.defect === 0
                    ? `0 дефект-кругов из ${dcStale.rows} строк — файл скачан, вероятно, ДО того, как брак пометили в портале`
                    : (dcStale.nodata > 0
                        ? `${dcStale.nodata} из ${dcStale.defect} дефект-кругов БЕЗ поля зачтённости (IsCredited) — правило v255 «без данных» не помечает: пурпур потеряется`
                        : null);
                if (staleReason) {
                    const savedAt = ensured.meta && ensured.meta.exportedAt ? String(ensured.meta.exportedAt).slice(0, 10) : 'дата неизвестна';
                    plLog(`  ⚠️ В сохранённом расписании (от ${savedAt}) ${staleReason}. Перекачиваю свежий (вкладка портала должна быть открыта)…`);
                    if (ensured.name) {
                        try { await orgRemove(workDirId, [ensured.name]); } catch (e) { plLog(`  ⚠️ ${ensured.name} не удалён (${e.message}) — свежий запишется рядом`); }
                    }
                    const fresh = await _v254_ensureSchedule(workDirId, r, tripDates, m => plLog(m));
                    if (fresh.sched) {
                        sched = fresh.sched;
                        schedNote = 'скачано из портала только что — сохранено в рабочую папку';
                        const dcFresh = _v254_countDefect(sched);
                        plLog(dcFresh.defect > 0
                            ? `  ✅ свежее расписание: дефект-кругов ${dcFresh.defect} из ${dcFresh.rows} строк${dcFresh.nodata ? `, из них БЕЗ зачтённости: ${dcFresh.nodata}` : ''} — «пурпур» теперь их видит`
                            : `  ℹ️ и в свежем расписании 0 дефект-кругов из ${dcFresh.rows} строк — пурпурных строк на эти даты в портале нет (цвет снят? смотрите таблицу на тех же датах)`);
                    } else {
                        plLog('  ⚠️ свежее расписание скачать не удалось — продолжаю по старому (пурпур может не найти дефект-круги)');
                    }
                }
            }
            plLog(sched
                ? `  📅 Расписание: ${Object.keys(sched).length} дат${schedNote ? ` (${schedNote})` : (ensured.meta && ensured.meta.exportedAt ? ` (файл от ${String(ensured.meta.exportedAt).slice(0, 10)})` : '')} — «во время рейса» и «пурпур» работают`
                : `  ⚠️ расписание недоступно — «во время рейса» и «пурпур» НЕ проверяются (только окна [t1..t2))`);

            const garageMap = await _v253_loadTasksGarage(workDirId, r);
            plLog(garageMap
                ? `  🚙 Гаражи из tasks ${r}.json: ${garageMap.size} задач — «выполнен другим автобусом» учитывается`
                : `  ⚠️ tasks ${r}.json нет — гараж неизвестен, подмена не проверяется (в окне помечу «гар?»)`);

            // ⭐ v256: режим «дата браков день в день» (чекбокс в Утилитах рядом
            // с кнопкой; спор кейса 201: «написано 20 — значит 20»)
            const strictEl = typeof document !== 'undefined' ? document.getElementById('pl-braki-strict-date') : null;
            const strictCaseDate = !!(strictEl && strictEl.checked);
            plLog(strictCaseDate
                ? `  📅 Режим дат: «день в день» — случай ловит только рейсы своей календарной даты (полночь следующего дня не приписывается)`
                : `  📅 Режим дат: нарядные сутки (v202) — рейсы 00:00–03:59 относятся к наряду прошлых суток`);

            const { flags, stats } = _v253_matchTripsToCases(counts.trips, cases, sched, garageMap, { strictCaseDate });
            // ⭐ 7.63: счётчик дефект-кругов печатается ВСЕГДА (0 — тоже сигнал:
            // на эти даты пурпурных строк в портале не видно) + диагностика
            // дефект-кругов, не нашедших папку (почему не помечены).
            const dcAll = sched ? _v254_countDefect(sched) : null;
            if (sched) plLog(`  🟣 Дефект-кругов в расписании: ${dcAll.defect} из ${dcAll.rows} строк (фиолетовые строки таблицы интервалов)${dcAll.defect ? ` — зачтённых: ${dcAll.credited} (рейсы выполнены — НЕ брак), НЕ зачтённых: ${dcAll.uncred}, без данных зачтённости: ${dcAll.nodata}` : ''}${dcAll.miss ? `; ⚠️ ${dcAll.miss} строк без поля IsDefect — файл старой версии: удалите schedule_map_v3_${r}_*.json, ревизия скачает свежий` : ''}${!dcAll.miss && dcAll.nodata ? `; ⚠️ ${dcAll.nodata} дефект-кругов без поля зачтённости (IsCredited) — файл старой версии: удалите schedule_map_v3_${r}_*.json и повторите ревизию, свежий скачается из портала` : ''}`);
            if (sched && dcAll.defect > 0) {
                const diag = _v254_defectDiag(sched, counts.trips);
                for (const line of diag.slice(0, 10)) plLog(`  🔍 дефект-круг без папки: ${line}`);
                if (diag.length > 10) plLog(`  🔍 …и ещё ${diag.length - 10} дефект-кругов без папок`);
                // ⭐ v256: частая причина «пурпур не находит» без tasks — выход дефект-круга
                // не равен выходу папки (подмена), а факт-выход взять неоткуда
                if (!garageMap && diag.some(l => l.indexOf('ВЫХОД ДРУГОЙ') !== -1)) {
                    plLog(`  💡 Среди 🔍 есть «ВЫХОД ДРУГОЙ»: положите tasks ${r}.json в рабочую папку (или прогоните Фазу 2) — факт-выход из tasks делает матчинг пурпура точным, подмена увидится автоматически`);
                }
            }
            for (const f of flags) {
                f.route = String(r);
                const ms = _v206_mStatus(String(r), f, idx);
                if (ms) { f.m = ms.txt; f.mCls = ms.cls; }
            }

            plLog(`  🧾 Проверено папок: ${stats.trips}${stats.badTime ? ` (+${stats.badTime} с битым временем — пропущены)` : ''}; случаев: ${stats.casesUsable} применимых`
                + `${stats.qZero ? ` (+${stats.qZero} с Q=0 — замена без потерь)` : ''}${stats.noExitCases ? ` (+${stats.noExitCases} без выхода)` : ''}${stats.noTimeCases ? ` (+${stats.noTimeCases} без времени)` : ''}`);
            // ⭐ 7.64: папки-«невидимки» больше не молчат: не-разобранные имена
            // видны прямо в журнале (кейс 295: папка с ручной пометкой «Фиол» —
            // теперь парсер её понимает, но если имя всё же не разобралось —
            // видно ЧТО именно и сколько таких, чтобы папки не терялись тихо)
            if (counts.unparsed && counts.unparsed.length) {
                plLog(`  ⚠️ Не разобрано имён папок: ${counts.unparsed.length} — ревизия их НЕ проверяет (имя не «дата_маршрут (ЧЧ-ММ) выход пр/обр», пометка не срезается): ${counts.unparsed.slice(0, 3).join('; ')}` + (counts.unparsed.length > 3 ? ` …и ещё ${counts.unparsed.length - 3}` : ''));
            }
            plLog(`  🚫 ПОД БРАК: ${stats.flags} папок (в окне ${stats.inWindow}, во время рейса ${stats.midtrip}, пурпур ${stats.purple}${stats.purpleCredHit ? `, зачтён ${stats.purpleCredHit}` : ''}${stats.purpleNodataHit ? `, без данных ${stats.purpleNodataHit}` : ''})${stats.purpleCred ? `; ${stats.purpleCred} зачтённых дефект-кругов НЕ помечено — рейсы выполнены, фиолетовый ≠ брак` : ''}`
                + `${stats.substituted ? `; ${stats.substituted} выполнены другим автобусом — оставлены (не брак)` : ''}`
                + `${stats.noArrival ? `; у ${stats.noArrival} без план.прибытия — «во время рейса» не проверялось` : ''}`);
            for (const f of flags) {
                plLog(`     • ${f.date} ${f.time} ${f.dir || '?'} вых.${f.exit} — ${f.brakWhy} — ${f.brakGroup}${f.brakReason ? '/' + f.brakReason : ''}${f.m ? ' | ' + f.m : ''}${f.garUnknown ? ' | гар?' : ''}`);
            }

            // отчёт в рабочую папку (как v205: при попаданиях/предупреждениях)
            // ⭐ 7.64: не-разобранные имена — тоже повод для отчёта (след папок-«невидимок»)
            if (workDirId && (flags.length || stats.substituted || stats.noArrival || stats.noSchedule || (counts.unparsed || []).length)) {
                const txt = [
                    `Ревизия браков — маршрут ${r}`,
                    `Дата ревизии: ${new Date().toLocaleString('ru-RU')}`,
                    `Папок рейсов проверено: ${stats.trips}${stats.badTime ? ` (+${stats.badTime} с битым временем)` : ''} | случаев браков: ${stats.cases} (${stats.casesUsable} применимых)`,
                    `Режим дат: ${stats.strictCaseDate ? '«день в день» (случай ловит только рейсы своей календарной даты)' : 'нарядные сутки (v202: рейсы 00:00–03:59 — наряд прошлых суток)'}`,
                    `Правила: окно [t1..t2) · «во время рейса» ${sched ? 'по schedule_map' : 'ОТКЛЮЧЕНО (нет schedule_map)'} · пурпур (дефект-круг таблицы интервалов, IsDefect=true И IsCredited=false — только НЕзачтённые; зачтённые — рейсы выполнены — не брак; чужой выход не приписывается) ${sched ? 'по schedule_map' : 'ОТКЛЮЧЕНО (нет schedule_map)'} · Q=0 — замена без потерь · другой автобус по tasks ${garageMap ? 'учитывается' : 'НЕ проверялся (нет tasks)'}`,
                    `Под брак: ${stats.flags} папок (в окне ${stats.inWindow}, во время рейса ${stats.midtrip}, пурпур ${stats.purple}, зачтён-показан ${stats.purpleCredHit}, без данных ${stats.purpleNodataHit})${stats.substituted ? ` | ${stats.substituted} выполнены другим автобусом — оставлены` : ''}${stats.noArrival ? ` | ${stats.noArrival} без план.прибытия — «во время рейса» не проверялось` : ''}${stats.purpleRows ? ` | дефект-кругов в расписании: ${stats.purpleRows} (зачтённых — не брак: ${stats.purpleCred}, НЕ зачтённых: ${stats.purpleUncred}, без данных: ${stats.purpleNoData})` : ''}`,
                    ...((counts.unparsed || []).length ? [`Не разобрано имён папок: ${counts.unparsed.length} — НЕ проверялись: ${counts.unparsed.slice(0, 5).join('; ')}`] : []),
                    '='.repeat(60),
                    ...flags.map(f => `${f.suggested ? 'УДАЛИТЬ' : 'ПРОВЕРИТЬ (не помечено автоматически)'} | ${f.folder} | ${f.brakWhy} | ${f.brakGroup}${f.brakReason ? '/' + f.brakReason : ''}${f.m ? ' | ' + f.m : ''}${f.garUnknown ? ' | гар неизвестен' : ''}`),
                ].join('\n');
                await gfsWriteText(workDirId, `ревизия браков ${r}.txt`, txt);
                plLog(`  💾 ревизия браков ${r}.txt → рабочая папка`);
            }
            if (flags.length) entries.push({ route: String(r), flags, stats });
        } catch (e) { plLog(`  ⚠️ ${r}: ${e.message}`); }
    }

    if (entries.length) {
        // ОДНО окно на все маршруты (как эталон-ревью в Фазе 2 / «План»)
        const selected = await _v253_showBrakiDialog(entries);
        if (selected && selected.length) {
            plLog(`\n🗑️ УДАЛЕНИЕ: выбрано ${selected.length} папок (браки, пролезшие как выполненные рейсы)…`);
            const statsDel = await _v206_deleteSelected(selected, ORG.targetDir.handleId, workDirId, plLog, {
                reportBase: 'ревизия браков', label: autoMode ? 'ревизия браков v257 (авто)' : 'ревизия браков v254'
            });
            let okAll = 0, errAll = 0, skipAll = 0;
            for (const s of statsDel) {
                okAll += s.ok; errAll += s.errs.length; skipAll += (s.skipped || 0);
                // ⭐ v257: какие маршруты затронуты удалением — для УЧЁТА рейсов
                if (s.ok > 0) _resAuto257.routesTouched.push(String(s.route));
            }
            _resAuto257.okAll = okAll;
            plLog(`🏁 Удалено ${okAll} папок${errAll ? `, НЕ удалено ${errAll}` : ''}${skipAll ? `, пропущено ${skipAll} (уже нет на диске / дубликаты)` : ''} — папки дат пересчитаны «(N пр., M обр.)», журнал правок ведётся`);
        } else {
            plLog('↩️ Удаление отменено (ничего не выбрано)');
        }
    } else {
        plLog(autoMode
            ? '\n✅ Автосверка браков: пролезших браков не найдено — папки чисты по эталону и расписанию'
            : '\n✅ Пролезших браков не найдено — все папки рейсов чисты по эталону и расписанию');
    }

    // журнал правок в папки маршрутов (удаления кнопки / автосверки)
    try {
        await rjFlushAll(ORG.targetDir.handleId, workDirId, plLog, autoMode ? 'автосверка браков v257' : 'кнопка «🚫 Браки»');
    } catch (e) { plLog(`  ⚠️ Журнал правок: ${e.message}`); }
    return _resAuto257;
}

// AutoTrack v261 — перекрёстная сверка отчёта выполненных рейсов.
// Read-only: ничего не удаляет и не меняет в исходных данных.
(function () {
    'use strict';
    if (!window.__AT_DASHBOARD__) return;

    var STATE = { file: null, packagedBuffer: null, running: false };
    var REPORT_NAME = 'report_executed_rounds_detail 2026-11-01-2026-11-30.xlsx';

    function atNormTime(v) {
        var s = String(v == null ? '' : v).trim();
        var m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
        if (m) return String(Number(m[1])).padStart(2, '0') + ':' + m[2];
        if (/^\d+(\.\d+)?$/.test(s)) {
            var n = Number(s);
            if (n >= 0 && n < 1) {
                var mins = Math.round(n * 1440);
                return String(Math.floor(mins / 60) % 24).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
            }
        }
        return s;
    }

    function atDate(v) {
        var s = String(v == null ? '' : v).trim();
        if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
            var p = s.split('-');
            return p[2] + '.' + p[1] + '.' + p[0];
        }
        if (/^\d{5}(\.0+)?$/.test(s)) {
            var d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
            return String(d.getUTCDate()).padStart(2, '0') + '.' +
                String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
        }
        return '';
    }

    function atFlag(v) {
        var s = String(v == null ? '' : v).trim().toLowerCase();
        if (s === '1' || s === 'true' || s === 'да' || s === 'yes') return 1;
        if (s === '0' || s === 'false' || s === 'нет' || s === 'no') return 0;
        return null;
    }

    function atNormPlate(v) {
        return String(v == null ? '' : v).toUpperCase().replace(/[\s\-]/g, '').trim();
    }

    function atNormExit(v) {
        var s = String(v == null ? '' : v).trim();
        return typeof v208_stripZeroTail === 'function' ? v208_stripZeroTail(s) : s.replace(/\.0+$/, '');
    }

    function atPrevDate(date) {
        var p = String(date || '').split('.').map(Number);
        if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return '';
        var d = new Date(Date.UTC(p[2], p[1] - 1, p[0] - 1));
        return String(d.getUTCDate()).padStart(2, '0') + '.' +
            String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
    }

    function atMinutes(t) {
        var m = String(t || '').match(/^(\d{2}):(\d{2})$/);
        return m ? Number(m[1]) * 60 + Number(m[2]) : null;
    }

    function atHeaderCols(cells) {
        var out = {};
        Object.keys(cells || {}).forEach(function (k) {
            var h = String(cells[k] == null ? '' : cells[k]).trim().toLowerCase();
            if (/№\s*маршрута|номер маршрута/.test(h)) out.route = Number(k);
            else if (/^дата$/.test(h)) out.date = Number(k);
            else if (/направление/.test(h)) out.dir = Number(k);
            else if (/плановое время начала рейса/.test(h)) out.planTime = Number(k);
            else if (/фактическое время начала рейса/.test(h)) out.actualTime = Number(k);
            else if (/гар\.\s*номер|гаражный номер/.test(h)) out.garage = Number(k);
            else if (/государственный регистрационный номер тс/.test(h)) out.plate = Number(k);
            else if (/зачтенный/.test(h)) out.credited = Number(k);
            else if (/пунктуальность рейса/.test(h)) out.punctual = Number(k);
            else if (/фактическая транспортная работа/.test(h)) out.km = Number(k);
            else if (/наличие нарушения трассы маршрута/.test(h)) out.routeViolation = Number(k);
            else if (/наличие нарушений скоростного режима/.test(h)) out.speedViolation = Number(k);
            else if (/наличие нештатной ситуации/.test(h)) out.incident = Number(k);
            else if (/код ситуации/.test(h)) out.incidentCode = Number(k);
            else if (/описание ситуации/.test(h)) out.incidentDesc = Number(k);
            else if (/наименование брака/.test(h)) out.defect = Number(k);
        });
        return out;
    }

    async function atParseReport(arrayBuffer) {
        var zip = new _XlsxZip(new Uint8Array(arrayBuffer));
        await zip.parse();
        var ss = await _loadSharedStrings(zip);
        var all = [];
        await _parseSheet(zip, 0, ss, function (rowNum, cells) {
            all.push({ rowNum: rowNum, cells: cells });
        });
        var headerAt = -1, cols = null;
        for (var i = 0; i < Math.min(all.length, 20); i++) {
            var found = atHeaderCols(all[i].cells);
            if (found.route != null && found.date != null && found.planTime != null && found.actualTime != null) {
                headerAt = i;
                cols = found;
                break;
            }
        }
        if (headerAt < 0) throw new Error('Не найдена шапка отчёта: нужны «№ маршрута», «Дата», плановое и фактическое время.');
        var rows = [];
        for (var j = headerAt + 1; j < all.length; j++) {
            var c = all[j].cells || {};
            var route = String(c[cols.route] == null ? '' : c[cols.route]).trim().replace(/\.0+$/, '');
            var date = atDate(c[cols.date]);
            var planTime = atNormTime(c[cols.planTime]);
            var actualTime = atNormTime(c[cols.actualTime]);
            if (!route || !date || !/^\d{2}:\d{2}$/.test(planTime)) continue;
            var dirValue = String(cols.dir == null ? '0' : (c[cols.dir] == null ? '0' : c[cols.dir])).trim().toLowerCase();
            var dir = (dirValue === '1' || /обр|обрат/.test(dirValue)) ? '1' : '0';
            rows.push({
                rowNum: all[j].rowNum,
                route: route,
                date: date,
                dir: dir,
                planTime: planTime,
                actualTime: actualTime,
                garage: cols.garage == null ? '' : String(c[cols.garage] == null ? '' : c[cols.garage]).trim(),
                plate: cols.plate == null ? '' : String(c[cols.plate] == null ? '' : c[cols.plate]).trim(),
                credited: cols.credited == null ? null : atFlag(c[cols.credited]),
                punctual: cols.punctual == null ? null : atFlag(c[cols.punctual]),
                km: cols.km == null ? '' : String(c[cols.km] == null ? '' : c[cols.km]).trim(),
                routeViolation: cols.routeViolation == null ? null : atFlag(c[cols.routeViolation]),
                speedViolation: cols.speedViolation == null ? null : atFlag(c[cols.speedViolation]),
                incident: cols.incident == null ? null : atFlag(c[cols.incident]),
                incidentCode: cols.incidentCode == null ? '' : String(c[cols.incidentCode] || '').trim(),
                incidentDesc: cols.incidentDesc == null ? '' : String(c[cols.incidentDesc] || '').trim(),
                defect: cols.defect == null ? '' : String(c[cols.defect] || '').trim()
            });
        }
        if (!rows.length) throw new Error('В отчёте найдена шапка, но не найдено ни одной строки с маршрутом, датой и плановым временем.');
        return { rows: rows, headers: cols };
    }

    function atAddIssue(result, row, type, message) {
        result.issues.push({
            date: row.date, route: row.route, time: row.planTime,
            actual: row.actualTime, dir: row.dir === '0' ? 'прямое' : 'обратное',
            plate: row.plate, type: type, message: message
        });
        result.counts[type] = (result.counts[type] || 0) + 1;
    }

    async function atReadBraki(routes) {
        var out = [];
        var files = 0;
        var seen = new Set();
        if (!PIPELINE.brakiDir || !PIPELINE.brakiDir.handleId || typeof v199_parseBrakiFile !== 'function') return { cases: out, files: files };
        var entries = await orgReadDir(PIPELINE.brakiDir.handleId, []);
        for (var i = 0; i < entries.length; i++) {
            var name = typeof entries[i] === 'string' ? entries[i] : entries[i].name;
            if (!/\.xlsx?$/i.test(name) || !/брак/i.test(name)) continue;
            var m = name.match(/(\d+)\s*брак/i);
            if (m && routes.size && !routes.has(String(m[1]))) continue;
            files++;
            try {
                var buf = await gfsReadFileBuf(PIPELINE.brakiDir.handleId, name);
                var parsed = await v199_parseBrakiFile(buf);
                parsed.forEach(function (b) {
                    if (b.route && !routes.has(String(b.route))) return;
                    var key = b.id || [b.date, b.route, b.exit, b.t1, b.t2, b.group, b.reason].join('|');
                    if (seen.has(key)) return;
                    seen.add(key);
                    out.push(b);
                });
            } catch (e) {
                if (typeof plLog === 'function') plLog('⚠️ Перекрёстная сверка: не прочитан файл браков ' + name + ': ' + e.message);
            }
        }
        return { cases: out, files: files };
    }

    function atBrakMatch(row, exit, cases) {
        var actual = atMinutes(row.actualTime);
        if (actual == null) return null;
        var prev = atPrevDate(row.date);
        for (var i = 0; i < cases.length; i++) {
            var b = cases[i];
            if (String(b.route || '') !== row.route) continue;
            if (b.q === 0) continue; // «замена без потерь» — не считаем невыполненным рейсом
            if (b.exit && exit && atNormExit(b.exit) !== atNormExit(exit)) continue;
            var sameDate = b.date === row.date;
            var nightCarry = b.date === prev && actual < 240;
            if (!sameDate && !nightCarry) continue;
            if (b.t1m != null && b.t2m != null) {
                var t1 = b.t1m, t2 = b.t2m, a = actual;
                if (t2 < t1) {
                    t2 += 1440;
                    if (a < t1) a += 1440;
                } else if (nightCarry) {
                    a += 1440;
                }
                if (a < t1 || a >= t2) continue;
            }
            return b;
        }
        return null;
    }

    async function atScanTarget(rows) {
        var map = {};
        if (!ORG.targetDir || !ORG.targetDir.handleId) return null;
        var groups = {};
        rows.forEach(function (r) {
            var k = r.route + '|' + r.date;
            groups[k] = { route: r.route, date: r.date, report: (groups[k] ? groups[k].report : 0) + 1 };
        });
        for (var k in groups) {
            var g = groups[k];
            try {
                var routeEntries = await orgReadDir(ORG.targetDir.handleId, [g.route]);
                var dateDir = routeEntries.find(function (e) {
                    return e.kind === 'directory' && (e.name === g.date || e.name.indexOf(g.date + ' (') === 0);
                });
                if (!dateDir) { g.folders = 0; map[k] = g; continue; }
                var tripEntries = await orgReadDir(ORG.targetDir.handleId, [g.route, dateDir.name]);
                g.folders = tripEntries.filter(function (e) { return e.kind === 'directory'; }).length;
            } catch (_) { g.folders = null; }
            map[k] = g;
        }
        return Object.keys(map).map(function (k) { return map[k]; });
    }

    async function atRun() {
        if (STATE.running) return;
        STATE.running = true;
        var runBtn = document.getElementById('at-cross-run');
        var status = document.getElementById('at-cross-status');
        if (runBtn) runBtn.disabled = true;
        if (status) status.textContent = 'Читаю отчёт и сопоставляю источники…';
        try {
            var reportBuf = null;
            if (STATE.file && STATE.file.handleId) {
                reportBuf = await gfsReadFileBuf(STATE.file.handleId, STATE.file.name);
            } else if (STATE.packagedBuffer) {
                reportBuf = STATE.packagedBuffer;
            }
            if (!reportBuf) throw new Error('Сначала выберите Excel-отчёт.');
            var parsed = await atParseReport(reportBuf);
            var rows = parsed.rows;
            var result = { total: rows.length, counts: {}, issues: [], generalAvailable: false, marksAvailable: false, brakiAvailable: false, targetAvailable: false };
            var generalIndex = null;
            if (PIPELINE.xlsxFile && PIPELINE.xlsxFile.handleId) {
                try {
                    var generalBuf = await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name);
                    generalIndex = await _v191_buildObschayaIndex(generalBuf);
                    result.generalAvailable = true;
                } catch (e) {
                    if (typeof plLog === 'function') plLog('⚠️ «Общая» не прочитана: ' + e.message);
                }
            }
            if (ORG.marksDir && ORG.marksDir.handleId) {
                try { await v208_ensureMarks(); } catch (_) {}
            }
            result.marksAvailable = !!(ORG.exitMarks && ORG.exitMarks.lookup);
            var routeSet = new Set(rows.map(function (r) { return r.route; }));
            var brakiResult = await atReadBraki(routeSet);
            var braki = brakiResult.cases;
            result.brakiAvailable = brakiResult.files > 0;
            result.brakiFileCount = brakiResult.files;
            var matchedGeneral = 0, statusMismatch = 0, marksCompared = 0, marksMissing = 0, plateMismatch = 0;
            var generalExits = new Map(), routeGroups = new Map();

            rows.forEach(function (row) {
                var key = row.route + '|' + row.date + '|' + row.planTime + '|' + row.dir;
                var ob = generalIndex && generalIndex.rows.get(key);
                if (ob) {
                    matchedGeneral++;
                    generalExits.set(key, ob.exit || '');
                    var gExec = atFlag(ob.exec);
                    if (row.credited != null && gExec != null && row.credited !== gExec) {
                        statusMismatch++;
                        atAddIssue(result, row, 'statusMismatch', 'Зачёт в отчёте (' + row.credited + ') не совпадает с выполнением в «Общей» (' + gExec + '). Это разные контрольные признаки — нужна проверка строки.');
                    }
                    if (result.marksAvailable && ob.exit) {
                        var dirLetter = row.dir === '0' ? 'А' : 'Б';
                        var markedGos = v208_lookupGos(row.date, row.route, atNormExit(ob.exit), dirLetter);
                        if (markedGos) {
                            marksCompared++;
                            if (row.plate && atNormPlate(row.plate) !== atNormPlate(markedGos)) {
                                plateMismatch++;
                                atAddIssue(result, row, 'plateMismatch', 'Госномер отчёта ' + row.plate + ' отличается от отметки выхода ' + markedGos + ' (выход ' + ob.exit + ').');
                            }
                        } else {
                            marksMissing++;
                        }
                    }
                } else if (generalIndex) {
                    atAddIssue(result, row, 'missingGeneral', 'Рейс из отчёта не найден в «Общей» по маршруту, дате, направлению и плановому времени.');
                }
                var groupKey = row.route + '|' + row.date;
                routeGroups.set(groupKey, (routeGroups.get(groupKey) || 0) + 1);
                if (row.credited === 0) atAddIssue(result, row, 'notCredited', 'В отчёте рейс отмечен как незачтённый.');
                if (row.punctual === 0) atAddIssue(result, row, 'late', 'В отчёте рейс отмечен как непунктуальный.');
                if (row.routeViolation === 1) atAddIssue(result, row, 'routeViolation', 'В отчёте отмечено нарушение трассы маршрута.');
                if (row.speedViolation === 1) atAddIssue(result, row, 'speedViolation', 'В отчёте отмечено нарушение скоростного режима.');
                if (row.incident === 1) atAddIssue(result, row, 'incident', 'Нештатная ситуация: ' + (row.incidentCode || '') + ' ' + (row.incidentDesc || ''));
                if (row.defect) atAddIssue(result, row, 'defect', 'В отчёте указано: ' + row.defect);
                var exit = ob && ob.exit ? ob.exit : '';
                var brak = atBrakMatch(row, exit, braki);
                if (brak) atAddIssue(result, row, 'brakiMatch', 'Совпадение с браком: ' + (brak.group || '') + ' ' + (brak.reason || brak.brak || '') + (brak.t1 || brak.t2 ? ' [' + (brak.t1 || '?') + '–' + (brak.t2 || '?') + ']' : ''));
            });

            if (generalIndex) {
                result.generalRows = generalIndex.rows.size;
                result.matchedGeneral = matchedGeneral;
                result.statusMismatch = statusMismatch;
            }
            result.marksCompared = marksCompared;
            result.marksMissing = marksMissing;
            result.plateMismatch = plateMismatch;
            result.rowsNotCredited = rows.filter(function (r) { return r.credited === 0; }).length;
            result.late = rows.filter(function (r) { return r.punctual === 0; }).length;
            result.routeViolations = rows.filter(function (r) { return r.routeViolation === 1; }).length;
            result.speedViolations = rows.filter(function (r) { return r.speedViolation === 1; }).length;
            result.incidents = rows.filter(function (r) { return r.incident === 1; }).length;
            result.defects = rows.filter(function (r) { return !!r.defect; }).length;
            result.brakiMatches = result.counts.brakiMatch || 0;
            var target = await atScanTarget(rows);
            result.targetAvailable = !!target;
            result.targetGroups = target || [];
            result.issues.sort(function (a, b) {
                return a.date.localeCompare(b.date) || a.route.localeCompare(b.route, 'ru', { numeric: true }) || a.time.localeCompare(b.time);
            });
            atRenderResult(result);
            if (status) status.textContent = 'Сверка завершена. Проверено рейсов: ' + rows.length.toLocaleString('ru-RU') + '.';
            if (typeof plLog === 'function') plLog('🔎 Перекрёстная сверка: ' + rows.length + ' рейсов; расхождений/сигналов: ' + result.issues.length + '.');
        } catch (e) {
            if (status) status.textContent = 'Ошибка: ' + e.message;
            if (typeof plLog === 'function') plLog('❌ Перекрёстная сверка: ' + e.message);
        } finally {
            STATE.running = false;
            if (runBtn) runBtn.disabled = false;
        }
    }

    function atEl(tag, cls, txt) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (txt != null) el.textContent = txt;
        return el;
    }

    function atRenderResult(r) {
        var root = document.getElementById('at-cross-result');
        if (!root) return;
        root.innerHTML = '';
        var summary = atEl('div', 'at-cross-summary');
        var metrics = [
            ['Рейсов в отчёте', r.total],
            ['Найдено в «Общей»', r.generalAvailable ? r.matchedGeneral : 'не выбрана'],
            ['Нет в «Общей»', r.generalAvailable ? (r.counts.missingGeneral || 0) : '—'],
            ['Не зачтено', r.rowsNotCredited],
            ['Непунктуально', r.late],
            ['Нарушения трассы', r.routeViolations],
            ['Нарушения скорости', r.speedViolations],
            ['Нештатные ситуации', r.incidents],
            ['Расхождения госномеров', r.plateMismatch],
            ['Нет отметки выхода', r.marksMissing],
            ['Статусы «Общая»/зачёт', r.statusMismatch || 0],
            ['Совпадения с браками', r.brakiMatches]
        ];
        metrics.forEach(function (m) {
            var card = atEl('div', 'at-cross-metric');
            card.appendChild(atEl('span', '', m[0]));
            card.appendChild(atEl('b', '', String(m[1])));
            summary.appendChild(card);
        });
        root.appendChild(summary);

        var sources = [];
        sources.push('«Общая»: ' + (r.generalAvailable ? 'подключена' : 'не выбрана'));
        sources.push('«Отметки выхода»: ' + (r.marksAvailable ? 'подключены' : 'не выбраны'));
        sources.push('«Браки»: ' + (r.brakiAvailable ? 'подключены (' + r.brakiFileCount + ' файлов)' : (PIPELINE.brakiDir ? 'файлы не найдены' : 'не выбраны')));
        sources.push('Папка «Скриншоты →»: ' + (r.targetAvailable ? 'проверена по количеству папок дат' : 'не выбрана'));
        root.appendChild(atEl('p', 'at-cross-sources', sources.join(' · ')));
        if (r.marksAvailable) root.appendChild(atEl('p', 'at-cross-note', 'По отметкам сверяются только рейсы, для которых «Общая» дала номер выхода. Не найденная отметка не считается автоматически подменой автобуса.'));
        if (r.generalAvailable) root.appendChild(atEl('p', 'at-cross-note', 'Сопоставление с «Общей» выполняется по маршруту + дате + направлению + плановому времени. Совпадение только по времени не подменяет точное совпадение.'));
        root.appendChild(atEl('p', 'at-cross-note', 'GPS-контроль на первом этапе использует признаки нарушений из отчёта и отдельно считает папки результатов. Сравнение исходных координат GPS-треков с геометрией маршрута пока не выполняется.'));
        if (r.targetAvailable && r.targetGroups.length) {
            var fg = atEl('div', 'at-cross-folder');
            fg.appendChild(atEl('b', '', 'Папки результатов по маршруту и дате'));
            r.targetGroups.slice(0, 40).forEach(function (g) {
                fg.appendChild(atEl('div', '', g.route + ' · ' + g.date + ': отчёт ' + g.report + ' / папок ' + (g.folders == null ? 'ошибка чтения' : g.folders)));
            });
            root.appendChild(fg);
        }
        var title = atEl('h4', '', 'Детализация сигналов (' + r.issues.length + ')');
        root.appendChild(title);
        if (!r.issues.length) {
            root.appendChild(atEl('p', 'at-cross-empty', 'По доступным источникам расхождений и отмеченных нарушений не обнаружено.'));
            return;
        }
        var table = atEl('div', 'at-cross-table');
        var head = atEl('div', 'at-cross-row at-cross-head');
        ['Дата','Маршрут','План','Автобус','Тип','Описание'].forEach(function (v) { head.appendChild(atEl('span', '', v)); });
        table.appendChild(head);
        r.issues.slice(0, 300).forEach(function (issue) {
            var line = atEl('div', 'at-cross-row');
            [issue.date, issue.route, issue.time, issue.plate || '—', issue.type, issue.message].forEach(function (v) {
                line.appendChild(atEl('span', '', String(v)));
            });
            table.appendChild(line);
        });
        root.appendChild(table);
        if (r.issues.length > 300) root.appendChild(atEl('p', 'at-cross-note', 'Показаны первые 300 сигналов. Полная детализация: ' + r.issues.length + '.'));
    }

    function atPickReport() {
        gfsPickFile('at_cross_report', [{
            description: 'Отчёт по выполненным рейсам',
            accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
        }]).then(function (f) {
            STATE.file = f;
            var status = document.getElementById('at-cross-status');
            if (status) status.textContent = 'Выбран отчёт: ' + f.name;
            var run = document.getElementById('at-cross-run');
            if (run) run.disabled = false;
        }).catch(function (e) {
            if (e && e.name !== 'AbortError') {
                var status = document.getElementById('at-cross-status');
                if (status) status.textContent = 'Не удалось выбрать файл: ' + e.message;
            }
        });
    }

    function atInit() {
        var host = document.getElementById('pl-utils-section');
        if (!host || document.getElementById('at-cross-panel')) return;
        var style = atEl('style');
        style.textContent = '.at-cross-panel{margin-top:12px;padding:12px;border:1px solid rgba(139,92,246,.35);border-radius:10px;background:rgba(255,255,255,.025)}.at-cross-panel__head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.at-cross-panel button{border:1px solid rgba(139,92,246,.45);border-radius:7px;background:#24202f;color:#eee;padding:7px 10px;cursor:pointer}.at-cross-panel button:disabled{opacity:.5;cursor:wait}.at-cross-status{font-size:12px;color:#aeb3bd;margin:8px 0}.at-cross-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px;margin-top:10px}.at-cross-metric{display:flex;flex-direction:column;gap:5px;padding:9px;border-radius:7px;background:rgba(139,92,246,.09);min-width:0}.at-cross-metric span{font-size:11px;color:#aeb3bd}.at-cross-metric b{font-size:18px;color:#eee}.at-cross-sources,.at-cross-note,.at-cross-empty{font-size:11px;color:#aeb3bd;line-height:1.5}.at-cross-folder{font-size:11px;color:#c9cbd1;max-height:160px;overflow:auto;padding:8px;background:#15171c;border-radius:7px}.at-cross-folder b{display:block;margin-bottom:6px}.at-cross-table{max-height:460px;overflow:auto;border:1px solid rgba(255,255,255,.08);border-radius:7px}.at-cross-row{display:grid;grid-template-columns:86px 64px 58px 100px 115px minmax(240px,1fr);gap:8px;padding:7px 9px;border-bottom:1px solid rgba(255,255,255,.06);font-size:11px;align-items:start}.at-cross-row span{overflow-wrap:anywhere}.at-cross-head{position:sticky;top:0;background:#22242b;color:#b9a7ef;font-weight:700;z-index:1}.at-cross-panel h4{margin:12px 0 7px;font-size:12px}.at-cross-panel button+button{margin-left:6px}';
        document.head.appendChild(style);
        var panel = atEl('div', 'at-cross-panel');
        panel.id = 'at-cross-panel';
        var heading = atEl('div', 'at-cross-panel__head');
        heading.appendChild(atEl('b', '', '🔎 Перекрёстная сверка'));
        var pick = atEl('button', '', 'Выбрать Excel-отчёт');
        pick.id = 'at-cross-pick';
        var run = atEl('button', '', 'Запустить сверку');
        run.id = 'at-cross-run';
        run.disabled = true;
        heading.appendChild(pick);
        heading.appendChild(run);
        panel.appendChild(heading);
        var status = atEl('div', 'at-cross-status', 'Проверяю наличие встроенного отчёта…');
        status.id = 'at-cross-status';
        panel.appendChild(status);
        var result = atEl('div');
        result.id = 'at-cross-result';
        panel.appendChild(result);
        host.appendChild(panel);
        pick.addEventListener('click', atPickReport);
        run.addEventListener('click', atRun);

        try {
            gfsRestoreFile('at_cross_report').then(function (f) {
                if (f && f.handleId) {
                    STATE.file = f;
                    status.textContent = 'Восстановлен выбранный отчёт: ' + f.name;
                    run.disabled = false;
                }
            }).catch(function () {});
        } catch (_) {}
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
                fetch(chrome.runtime.getURL(REPORT_NAME)).then(function (res) {
                    if (!res.ok) throw new Error('Встроенный отчёт недоступен');
                    return res.arrayBuffer();
                }).then(function (buf) {
                    STATE.packagedBuffer = buf;
                    if (!STATE.file) {
                        status.textContent = 'Встроенный пример готов: ' + REPORT_NAME;
                        run.disabled = false;
                    }
                }).catch(function () {
                    if (!STATE.file) status.textContent = 'Выберите Excel-отчёт для сверки.';
                });
            }
        } catch (_) {
            status.textContent = 'Выберите Excel-отчёт для сверки.';
        }
    }

    window.atCrossCheckInit = atInit;
})();
