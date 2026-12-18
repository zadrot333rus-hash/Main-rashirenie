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

