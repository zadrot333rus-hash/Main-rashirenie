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

