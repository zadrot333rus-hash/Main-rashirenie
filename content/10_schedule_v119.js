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


