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

