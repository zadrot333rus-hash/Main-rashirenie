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

