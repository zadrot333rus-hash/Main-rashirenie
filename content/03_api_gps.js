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

