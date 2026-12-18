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

