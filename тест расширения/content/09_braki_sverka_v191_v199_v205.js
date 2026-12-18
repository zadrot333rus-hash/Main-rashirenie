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


