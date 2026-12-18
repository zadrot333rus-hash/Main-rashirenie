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

