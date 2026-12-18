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


