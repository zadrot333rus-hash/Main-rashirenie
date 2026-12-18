#!/usr/bin/env node
/* Тест ревизии браков _v253_matchTripsToCases + _v255_purpleLookup
   (модуль 17_braki_audit_v253_v254.js, v253→v255).
   Извлекает функции + их помощники (v26_parseMin, v199_narMin, v199_minToStr,
   v199_planArrivalN, v202_naradDate, _v255_rowCredited) из исходников модулей
   по имени (баланс фигурных скобок) и гоняет сценарии по живым правилам
   v203/v202: окно [t1..t2), граница t2 — не брак, «во время рейса» по
   schedule_map, Q=0 — замена без потерь, подмена другим автобусом по tasks,
   полночь (нарядная дата), чужой выход, факт-выход из tasks, гараж неизвестен;
   ⭐ 7.62: маркёр «пурпура» — ДЕФЕКТ-КРУГ IsDefect (current_oper_round);
   инцидент-флаги больше НЕ вызывают пурпур (кейс 251).
   ⭐ v255 (7.65) ТОЧНОСТЬ ПУРПУРА (кейс 201, октябрь: «он всё неправильно
   определил — фиолетовый либо брак, но там были нормальные рейсы»; по живому
   файлу 296 все дефект-круги зачтены — IsCredited=true + FactDeparture):
     (а) помечается только НЕзачтённый дефект-круг (IsCredited=false; для
         интервала — спаренная запись круга): зачтённые и без поля — НЕ брак;
     (б) дата±1 — только ночным папкам 00:00–03:59 и только если на ту же
         дату своего круга в ±6 нет; днём соседний день не ищется;
     (в) чужой выход не приписывается («пурпур (вых.≠)» удалён).
   Плюс: countDefect с разбивкой по зачтённости, диагностика дефект-кругов
   без папки (дедуб 7.64, фильтр зачтённых v255), парсер имён папок с
   ручными пометками («…302 пр Фиол», кейс 295). */
const fs = require('fs');
const path = require('path');

const EXT = path.join(__dirname, '..');
const src17 = fs.readFileSync(path.join(EXT, 'content', '17_braki_audit_v253_v254.js'), 'utf8');
const src09 = fs.readFileSync(path.join(EXT, 'content', '09_braki_sverka_v191_v199_v205.js'), 'utf8');
const src13 = fs.readFileSync(path.join(EXT, 'content', '13_match_exits_v118.js'), 'utf8');

function extractFn(src, name) {
    const start = src.indexOf('function ' + name + '(');
    if (start < 0) throw new Error('ФУНКЦИЯ НЕ НАЙДЕНА: ' + name);
    let i = src.indexOf('{', start), depth = 0;
    while (i < src.length) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
        i++;
    }
    throw new Error('НЕ НАЙДЕН КОНЕЦ: ' + name);
}

const prelude = [
    extractFn(src13, 'v26_parseMin'),
    extractFn(src09, 'v199_narMin'),
    extractFn(src09, 'v199_minToStr'),
    extractFn(src09, 'v199_planArrivalN'),
    extractFn(src09, 'v202_naradDate'),
    extractFn(src17, '_v255_rowCredited'),
    extractFn(src17, '_v254_countDefect'),
    extractFn(src17, '_v255_purpleLookup'),
    extractFn(src17, '_v256_purpleAnyLookup'),
].join('\n');

const match = new Function(prelude + '\n' + extractFn(src17, '_v253_matchTripsToCases') + '\nreturn _v253_matchTripsToCases;')();

// ─── фабрики ───
const T = (date, time, exit, dir, extra) => Object.assign({
    date, time, exit, dir, route: '125', folder: `${date}/…(${time.replace(':', '-')}) ${exit} ${dir}`,
    name: `${date}_125 (${time.replace(':', '-')}) ${exit} ${dir}`, parentDir: date, cat: 4
}, extra || {});
const C = (date, exit, t1, t2, extra) => Object.assign({
    date, route: '125', exit, smena: '1', fio: '', gar: '5432',
    group: 'Неисправность', reason: 'Техника', brak: 'Возврат', q: 2, t1, t2,
    t1m: t1 ? v26(t1) : null, t2m: t2 ? v26(t2) : null, id: 'b-' + Math.random().toString(36).slice(2, 7)
}, extra || {});
function v26(s) { const m = String(s).match(/^(\d{1,2}):(\d{2})/); return m ? parseInt(m[1]) * 60 + parseInt(m[2]) : null; }

// расписание с интервалами и записями (как _sdBuildPerRoute)
const SCHED = (date, exit, planStart, end, dir, extra) => ({
    [date]: { intervals: [Object.assign({ Direction: dir === undefined ? 0 : dir, Exit: exit, PlanStart: planStart, End: end }, extra || {})], records: [] }
});
const SCHED_REC = (date, rec) => ({ [date]: { intervals: [], records: [rec] } });
const REC = (exit, dir, planDep, over) => Object.assign({
    Exit: exit, PlannedExit: exit, Direction: dir === undefined ? 0 : dir,
    PlanDeparture: planDep, PlanArrival: null, FactDeparture: null,
    IsDefect: false, CurrentIsIncident: false, ArrivalIsIncident: false
}, over || {});
// ⭐ v255: дефект-круг с НЕзачтённой записью (настоящий брак-невыполнение)
const SCHED_UC = (date, exit, planStart, end, dir) => ({
    [date]: {
        intervals: [{ Direction: dir === undefined ? 0 : dir, Exit: exit, PlanStart: planStart, End: end, IsDefect: true }],
        records: [REC(exit, dir, planStart, { IsDefect: true, IsCredited: false })]
    }
});
// ⭐ v255: дефект-круг с ЗАЧТЁННОЙ записью (кейс 201/296: рейс выполнен — НЕ брак)
const SCHED_CR = (date, exit, planStart, end, dir) => ({
    [date]: {
        intervals: [{ Direction: dir === undefined ? 0 : dir, Exit: exit, PlanStart: planStart, End: end, IsDefect: true }],
        records: [REC(exit, dir, planStart, { IsDefect: true, IsCredited: true, FactDeparture: planStart })]
    }
});

let fails = 0, total = 0;
function run(title, trips, cases, sched, garage, checkFn, opts) {
    total++;
    try {
        const r = match(trips, cases, sched || null, garage || null, opts || undefined);   // ⭐ v256: opts.strictCaseDate
        const ok = checkFn(r);
        if (ok === true) console.log('  ✓ ' + title);
        else { fails++; console.log('  ✗ ' + title + '\n    ' + (ok || 'проверка вернула не true')); }
    } catch (e) {
        fails++;
        console.log('  ✗ ' + title + ' ИСКЛЮЧЕНИЕ: ' + e.message);
    }
}

console.log('── Сценарий 1: окно случая [t1..t2) ──');
run('отправление внутри окна → брак', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'окно' && r.stats.inWindow === 1 || JSON.stringify(r));
run('отправление РОВНО в t2 → НЕ брак (v203)', [T('10.08.2026', '23:29', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 0 || 'флагов: ' + r.flags.length);
run('отправление до окна → НЕ брак', [T('10.08.2026', '22:00', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));

console.log('── Сценарий 2: «во время рейса» по schedule_map (правило 2) ──');
const sched2 = SCHED('17.08.2026', '306', '17:00', '17:40');
run('брак начался во время рейса → брак', [T('17.08.2026', '17:00', '306', 'пр')], [C('17.08.2026', '306', '17:10', '18:00')], sched2, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'во время рейса' && r.stats.midtrip === 1 || JSON.stringify(r));
run('брак на стоянке (после прибытия) → НЕ брак', [T('17.08.2026', '17:00', '306', 'пр')], [C('17.08.2026', '306', '17:50', '18:20')], sched2, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('БЕЗ расписания: окно работает, «во время рейса» и «пурпур» — нет', [T('17.08.2026', '17:00', '306', 'пр')], [C('17.08.2026', '306', '17:10', '18:00')], null, null,
    r => r.flags.length === 0 && r.stats.noSchedule === true || JSON.stringify(r));

console.log('── Сценарий 3: Q=0 — замена без потерь ──');
run('Q=0 не помечает ничего', [T('02.08.2026', '21:30', '301', 'пр')], [C('02.08.2026', '301', '21:06', '22:20', { q: 0 })], null, null,
    r => r.flags.length === 0 && r.stats.qZero === 1 && r.stats.casesUsable === 0 || JSON.stringify(r));

console.log('── Сценарий 4: подмена другим автобусом (tasks) ──');
const gm4 = new Map([['10.08.2026|22:30|пр', { gar: '9999', exit: '' }]]);
run('гар tasks ≠ гар случая → НЕ брак (оставлен)', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, gm4,
    r => r.flags.length === 0 && r.stats.substituted === 1 || JSON.stringify(r));
run('гар tasks = гар случая → брак', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, new Map([['10.08.2026|22:30|пр', { gar: '5432', exit: '' }]]),
    r => r.flags.length === 1 || JSON.stringify(r));
run('tasks НЕТ → брак с пометкой гар?', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 1 && r.flags[0].garUnknown === true || JSON.stringify(r));

console.log('── Сценарий 5: полночь / нарядная дата (v202) ──');
run('случай 24-го ловит рейс 25-го 00:30', [T('25.08.2026', '00:30', '306', 'пр')], [C('24.08.2026', '306', '23:10', '01:52')], null, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'окно' || JSON.stringify(r));
run('случай 25-го НЕ ловит рейс 24-го 23:30', [T('24.08.2026', '23:30', '306', 'пр')], [C('25.08.2026', '306', '00:10', '01:52')], null, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));

console.log('── Сценарий 6: выходы ──');
run('чужой выход → НЕ брак', [T('10.08.2026', '22:30', '307', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('факт-выход из tasks добавляется к плану → брак', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '307', '22:02', '23:29')], null, new Map([['10.08.2026|22:30|пр', { gar: '5432', exit: '307' }]]),
    r => r.flags.length === 1 || JSON.stringify(r));
run('случай без выхода — не применим (статистика)', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '', '22:02', '23:29')], null, null,
    r => r.flags.length === 0 && r.stats.noExitCases === 1 || JSON.stringify(r));
run('случай без времени — не применим (статистика)', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '', '23:29')], null, null,
    r => r.flags.length === 0 && r.stats.noTimeCases === 1 || JSON.stringify(r));

console.log('── Сценарий 7: битые папки и направление ──');
run('битое время папки — пропущена со счётчиком', [T('10.08.2026', 'поздно', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 0 && r.stats.badTime === 1 || JSON.stringify(r));
run('напр обр: интервал Direction=1 (обр) ищется', [T('17.08.2026', '17:00', '306', 'обр')], [C('17.08.2026', '306', '17:10', '18:00')], SCHED('17.08.2026', '306', '17:00', '17:40', 1), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'во время рейса' || JSON.stringify(r));
run('делNote и brakGroup заполнены для RJ/отчёта', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29', { group: 'Невыход', reason: 'Болезнь' })], null, null,
    r => r.flags.length === 1 && /Невыход/.test(r.flags[0].delNote) && /Болезнь/.test(r.flags[0].delNote) && r.flags[0].brakWindow === '22:02–23:29' || JSON.stringify(r.flags[0]));

console.log('── Сценарий 8: пачка папок одного маршрута ──');
const batch = [T('10.08.2026', '22:00', '306', 'пр'), T('10.08.2026', '22:30', '306', 'пр'), T('10.08.2026', '23:00', '306', 'обр'), T('10.08.2026', '23:29', '306', 'пр'), T('11.08.2026', '05:00', '306', 'пр')];
run('5 папок: 2 в окне (22:30, 23:00), границы чисты', batch, [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 2 && r.flags.every(f => f.brakKind === 'окно') && r.stats.trips === 5 && r.stats.inWindow === 2 || JSON.stringify(r.stats));
run('пустые списки — ничего не падает', [], [], null, null, r => r.flags.length === 0 && r.stats.trips === 0 && r.stats.casesUsable === 0);

console.log('── Сценарий 9 (7.62→v255): «ПУРПУР» — только НЕзачтённый дефект-круг ──');
// ⭐ 7.62: маркёр — IsDefect; инцидент-флаги ложные (кейс 251).
// ⭐ v255: зачтённые дефект-круги (IsCredited=true, кейс 201/296 — живой файл)
// — нормальные выполненные рейсы, НЕ брак: не помечаются.
run('интервал ТОЛЬКО IsIncident (кейс 251) → БОЛЬШЕ НЕ пурпур (7.62)', [T('02.09.2026', '14:41', '304', 'обр')], [],
    SCHED('02.09.2026', '304', '14:41', '15:49', 1, { IsIncident: true }), null,
    r => r.flags.length === 0 && r.stats.purple === 0 || JSON.stringify(r));
const purpIv = SCHED_UC('02.09.2026', '304', '14:41', '15:49', 1);
run('интервал IsDefect + запись НЕ зачтена + тот же выход/напр/план → пурпур, БЕЗ эталона', [T('02.09.2026', '14:41', '304', 'обр')], [], purpIv, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' && r.stats.purple === 1 && r.stats.purpleRows === 2 && r.stats.purpleUncred === 2 && r.stats.casesUsable === 0 || JSON.stringify(r.stats));
run('PlanStart на 3 мин раньше папки → всё равно пурпур (±6 мин)', [T('02.09.2026', '14:44', '304', 'обр')], [], purpIv, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' || JSON.stringify(r));
run('PlanStart на 30 мин дальше → НЕ пурпур (чужой рейс не приписываем)', [T('02.09.2026', '15:11', '304', 'обр')], [], purpIv, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('направление не то → НЕ пурпур', [T('02.09.2026', '14:41', '304', 'пр')], [], purpIv, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('выход другой → НЕ пурпур (v255: чужой выход не приписывается — «вых.≠» удалён)', [T('02.09.2026', '14:41', '305', 'обр')], [], purpIv, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('интервал БЕЗ IsDefect → чисто', [T('02.09.2026', '14:41', '304', 'обр')], [], SCHED('02.09.2026', '304', '14:41', '15:49', 1), null,
    r => r.flags.length === 0 && r.stats.purpleRows === 0 || JSON.stringify(r));
run('IsDefect=false + IsIncident=true → инцидент один НЕ пурпур', [T('02.09.2026', '14:41', '304', 'обр')], [],
    SCHED('02.09.2026', '304', '14:41', '15:49', 1, { IsDefect: false, IsIncident: true }), null,
    r => r.flags.length === 0 || JSON.stringify(r));

// ⭐⭐ v255/v256 — КЕЙС 201: зачтённый дефект-круг = нормальный рейс.
// ⭐ v256 «ВИДИМЫЙ ПУРПУР»: зачтённый круг теперь НЕ исчезает молча —
// показывается строкой «пурпур (зачтён)» БЕЗ галочки (оператор решает сам)
run('кейс 201: интервал IsDefect, запись ЗАЧТЁНА → пурпур (зачтён) БЕЗ галочки (v256)', [T('02.09.2026', '14:41', '304', 'обр')], [],
    SCHED_CR('02.09.2026', '304', '14:41', '15:49', 1), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур (зачтён)' && r.flags[0].suggested === false && r.stats.purple === 0 && r.stats.purpleCredHit === 1 && r.stats.purpleCred === 2 || JSON.stringify(r.stats));
run('кейс 201: запись IsDefect + IsCredited=true → пурпур (зачтён), не счётчик пурпура', [T('03.09.2026', '20:30', '706', 'обр')], [],
    SCHED_REC('03.09.2026', REC('706', 1, '20:30', { IsDefect: true, IsCredited: true, FactDeparture: '20:31' })), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур (зачтён)' && r.stats.purple === 0 && r.stats.purpleCredHit === 1 || JSON.stringify(r.stats));
run('кейс 201: интервал БЕЗ записей (нет данных зачтённости) → пурпур (без данных) + счётчик', [T('02.09.2026', '14:41', '304', 'обр')], [],
    SCHED('02.09.2026', '304', '14:41', '15:49', 1, { IsDefect: true }), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур (без данных)' && r.stats.purpleNodataHit === 1 && r.stats.purpleNoData === 1 || JSON.stringify(r.stats));

// ⭐⭐ v255 — ДАТА: днём соседний день не ищется; ночью — вчера только при отсутствии своего круга
run('днём: дефект-круг СОСЕДНЕГО дня (то же время) → НЕ пурпур (кейс 201: 01.10 08:54 ≠ 30.09)', [T('01.10.2026', '08:54', '303', 'пр')], [],
    SCHED_UC('30.09.2026', '303', '08:54', '09:40', 0), null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('днём: дефект-круг ЗАВТРАШНЕГО дня (то же время) → НЕ пурпур', [T('01.10.2026', '08:54', '303', 'пр')], [],
    SCHED_UC('02.10.2026', '303', '08:54', '09:40', 0), null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('ночью: своего круга на ту дату НЕТ → дефект-круг ВЧЕРА считается (наряд прошлых суток)', [T('21.10.2026', '00:13', '302', 'пр')], [],
    SCHED_UC('20.10.2026', '302', '00:13', '01:05', 0), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' || JSON.stringify(r.flags));
run('ночью: свой круг на ту дату есть и ЧИСТ → вчерашний дефект не приписывается', [T('21.10.2026', '00:13', '302', 'пр')], [],
    { '21.10.2026': { intervals: [{ Direction: 0, Exit: '302', PlanStart: '00:13', End: '01:05' }], records: [REC('302', 0, '00:13')] },
      '20.10.2026': SCHED_UC('20.10.2026', '302', '00:13', '01:05', 0)['20.10.2026'] }, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));

// запись расписания с IsDefect, НЕ зачтён (строка на остановке)
const purpRec = SCHED_REC('03.09.2026', REC('706', 1, '20:30', { IsDefect: true, IsCredited: false, PlanArrival: '20:50' }));
run('запись IsDefect, НЕ зачтена → пурпур', [T('03.09.2026', '20:30', '706', 'обр')], [], purpRec, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' && /дефект-круг/.test(r.flags[0].brakWhy) && /НЕ зачтён/.test(r.flags[0].brakWhy) || JSON.stringify(r.flags[0]));
run('запись ТОЛЬКО ArrivalIsIncident (кейс 03.09/706) → БОЛЬШЕ НЕ пурпур', [T('03.09.2026', '20:30', '706', 'обр')], [],
    SCHED_REC('03.09.2026', REC('706', 1, '20:30', { ArrivalIsIncident: true })), null,
    r => r.flags.length === 0 || JSON.stringify(r));
run('PlannedExit=706 и папка вых.706 (rasp-переход) → пурпур по PlannedExit', [T('03.09.2026', '20:30', '706', 'обр')], [],
    SCHED_REC('03.09.2026', Object.assign(REC('31', 1, '20:30'), { PlannedExit: '706', IsDefect: true, IsCredited: false })), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' || JSON.stringify(r.flags));
run('IsDefect + инцидент-флаги + НЕ зачтён → пурпур (в src упомянуты и флаги)', [T('03.09.2026', '20:30', '706', 'обр')], [],
    SCHED_REC('03.09.2026', REC('706', 1, '20:30', { IsDefect: true, IsCredited: false, CurrentIsIncident: true })), null,
    r => r.flags.length === 1 && /инцидент-флаги тоже/.test(r.flags[0].brakWhy) || JSON.stringify(r.flags[0]));
run('старый schedule_map БЕЗ поля IsDefect → не пурпур + defectFieldMiss', [T('03.09.2026', '20:30', '706', 'обр')], [],
    SCHED_REC('03.09.2026', { Exit: '706', PlannedExit: '706', Direction: 1, PlanDeparture: '20:30', CurrentIsIncident: true, ArrivalIsIncident: true }), null,
    r => r.flags.length === 0 && r.stats.defectFieldMiss === 1 && r.stats.purpleRows === 0 || JSON.stringify(r.stats));

// полночь: нарядные минуты с обеих сторон
const purpNight = SCHED_UC('27.09.2026', '302', '00:30', '01:20', 0);
run('полночь 00:30 (наряд прошлых суток) → пурпур', [T('27.09.2026', '00:30', '302', 'пр')], [], purpNight, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' || JSON.stringify(r.flags));

// приоритет: эталонное правило сильнее — пурпур не дублируется
const bothSched = { '10.08.2026': { intervals: [{ Direction: 0, Exit: '306', PlanStart: '22:30', End: '23:10', IsDefect: true }], records: [REC('306', 0, '22:30', { IsDefect: true, IsCredited: false })] } };
run('окно эталона + пурпур-интервал → считается ОДИН раз, kind=окно', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], bothSched, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'окно' && r.stats.purple === 0 && r.stats.inWindow === 1 || JSON.stringify(r.stats));
run('эталон молчит (Q=0), а строка дефектная и НЕ зачтённая → пурпур достучался', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29', { q: 0 })], bothSched, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' && r.stats.qZero === 1 || JSON.stringify(r.stats));
run('пурпур без эталона и без casesUsable — поля для RJ/отчёта', [T('02.09.2026', '14:41', '304', 'обр')], [], purpIv, null,
    r => r.flags.length === 1 && r.flags[0].brakGroup === '(по расписанию)' && /пурпур/.test(r.flags[0].delNote) && /НЕзачтённому/.test(r.flags[0].delNote) && r.flags[0].garUnknown === false && r.flags[0].brakWindow === '' || JSON.stringify(r.flags[0]));
run('пурпур — БЕЗ галочки (сигнал для глаз оператора)', [T('02.09.2026', '14:41', '304', 'обр')], [], purpIv, null,
    r => r.flags.length === 1 && r.flags[0].suggested === false || JSON.stringify(r.flags[0]));
run('эталонное окно — С галочкой (правила обкатаны)', [T('10.08.2026', '22:30', '306', 'пр')], [C('10.08.2026', '306', '22:02', '23:29')], null, null,
    r => r.flags.length === 1 && r.flags[0].suggested === true || JSON.stringify(r.flags[0]));
run('пурпур при «случаях без выхода» — не мешает статистике', [T('02.09.2026', '14:41', '304', 'обр')], [C('02.09.2026', '', '14:00', '15:00')], purpIv, null,
    r => r.flags.length === 1 && r.stats.noExitCases === 1 && r.stats.purple === 1 || JSON.stringify(r.stats));

console.log('── Сценарий 9b (v256): «ВИДИМЫЙ ПУРПУР» и точность пары ──');
// ⭐ v256: зачтённый дефект-круг виден в окне ревизии строкой «пурпур (зачтён)»
// БЕЗ галочки (was: молча пропадал — «второй прогон не нашёл фиолетовые»)
run('v256: зачтённый дефект-интервал → строка в окне, kind=пурпур (зачтён)', [T('02.09.2026', '14:41', '304', 'обр')], [], SCHED_CR('02.09.2026', '304', '14:41', '15:49', 1), null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур (зачтён)' && r.flags[0].suggested === false && /ЗАЧЁЛ/.test(r.flags[0].brakWhy) || JSON.stringify(r.flags[0]));
run('v256: НЕзачтённый дефект-круг — как раньше kind=пурпур (не зачтён)', [T('02.09.2026', '14:41', '304', 'обр')], [], purpIv, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' && r.stats.purpleCredHit === 0 || JSON.stringify(r.flags[0]));
run('v256: у не-дефектной папки строк «пурпур (зачтён)» нет', [T('11.09.2026', '10:00', '306', 'пр')], [], SCHED_CR('02.09.2026', '304', '14:41', '15:49', 1), null,
    r => r.flags.length === 0 && r.stats.purpleCredHit === 0 || JSON.stringify(r.stats));
// ⭐ v256: точность пары в _v255_rowCredited — решает БЛИЖАЙШАЯ запись,
// а не «true приоритет» (чужой круг в ±6 мин с IsCredited=true перекрывал
// свой незачтённый дефект-круг с Δ=0 — пурпур терялся)
const rowCredited = new Function([extractFn(src13, 'v26_parseMin'), extractFn(src09, 'v199_narMin')].join('\n') + '\n' + extractFn(src17, '_v255_rowCredited') + '\nreturn _v255_rowCredited;')();
const pairSched = { '02.09.2026': { intervals: [{ Direction: 1, Exit: '304', PlanStart: '14:41', End: '15:49', IsDefect: true }], records: [
    REC('304', 1, '14:41', { IsDefect: true, IsCredited: false }),   // СВОЙ круг, Δ=0, НЕ зачтён
    REC('304', 1, '14:44', { IsCredited: true })                     // соседний круг, Δ=3, зачтён
] } };
chk('v256 rowCredited: ближайшая запись (Δ=0, false) сильнее дальней зачтённой (Δ=3)', rowCredited(pairSched, '02.09.2026', pairSched['02.09.2026'].intervals[0]) === false, JSON.stringify(pairSched));
const tieSched = { '02.09.2026': { intervals: [{ Direction: 1, Exit: '304', PlanStart: '14:41', End: '15:49', IsDefect: true }], records: [
    REC('304', 1, '14:43', { IsCredited: false }),
    REC('304', 1, '14:39', { IsCredited: true })
] } };
chk('v256 rowCredited: равный Δ — консервативно true (не помечаем)', rowCredited(tieSched, '02.09.2026', tieSched['02.09.2026'].intervals[0]) === true, '');
// ⭐ v256: режим «дата браков день в день» (спор кейса 201)
run('v256 день-в-день OFF (нарядные): случай 20.10 окно 15:41–01:27 ловит рейс 21.10 00:13',
    [T('21.10.2026', '00:13', '302', 'пр')], [C('20.10.2026', '302', '15:41', '01:27')], null, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'окно' || JSON.stringify(r));
run('v256 день-в-день ON: тот же случай НЕ ловит рейс 21.10 (полночь следующего дня не приписывается)',
    [T('21.10.2026', '00:13', '302', 'пр')], [C('20.10.2026', '302', '15:41', '01:27')], null, null,
    r => r.flags.length === 0 && r.stats.strictCaseDate === true || JSON.stringify(r), { strictCaseDate: true });
run('v256 день-в-день ON: рейс СВОЕЙ календарной даты ловится как раньше',
    [T('20.10.2026', '16:00', '302', 'пр')], [C('20.10.2026', '302', '15:41', '01:27')], null, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'окно' && r.stats.strictCaseDate === true || JSON.stringify(r), { strictCaseDate: true });
run('v256 день-в-день ON: утренний случай 20.10 (01:00–02:00) ловит рейс 20.10 01:34 (не ищет в наряде 19.10)',
    [T('20.10.2026', '01:34', '302', 'пр')], [C('20.10.2026', '302', '01:00', '02:00')], null, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'окно' || JSON.stringify(r), { strictCaseDate: true });
run('v256 день-в-день OFF: тот же утренний случай ищется в наряде 19.10 — рейс 20.10 01:34 НЕ ловится (v202)',
    [T('20.10.2026', '01:34', '302', 'пр')], [C('20.10.2026', '302', '01:00', '02:00')], null, null,
    r => r.flags.length === 0 || JSON.stringify(r));
run('ложный кейс 251/25.10: три нормальных рейса с инцидент-флагами → ЧИСТО',
    [T('25.10.2026', '06:00', '301', 'пр'), T('25.10.2026', '06:20', '301', 'обр'), T('25.10.2026', '09:00', '302', 'пр')], [],
    { '25.10.2026': { intervals: [], records: [
        REC('301', 0, '06:00', { CurrentIsIncident: true }),
        REC('301', 1, '06:20', { ArrivalIsIncident: true }),
        REC('302', 0, '09:00', { CurrentIsIncident: true, ArrivalIsIncident: true })
    ] } }, null,
    r => r.flags.length === 0 && r.stats.purpleRows === 0 && r.stats.defectFieldMiss === 0 || JSON.stringify(r));
run('тот же кейс 251, но три НЕзачтённых дефект-круга → все три пурпур',
    [T('25.10.2026', '06:00', '301', 'пр'), T('25.10.2026', '06:20', '301', 'обр'), T('25.10.2026', '09:00', '302', 'пр')], [],
    { '25.10.2026': { intervals: [], records: [
        REC('301', 0, '06:00', { IsDefect: true, IsCredited: false }),
        REC('301', 1, '06:20', { IsDefect: true, IsCredited: false }),
        REC('302', 0, '09:00', { IsDefect: true, IsCredited: false })
    ] } }, null,
    r => r.flags.length === 3 && r.flags.every(f => f.brakKind === 'пурпур') && r.stats.purple === 3 || JSON.stringify(r));
run('тот же кейс 251, но дефект-круги ЗАЧТЕНЫ (кейс 201) → 3 строки «пурпур (зачтён)» без галочек (v256)',
    [T('25.10.2026', '06:00', '301', 'пр'), T('25.10.2026', '06:20', '301', 'обр'), T('25.10.2026', '09:00', '302', 'пр')], [],
    { '25.10.2026': { intervals: [], records: [
        REC('301', 0, '06:00', { IsDefect: true, IsCredited: true, FactDeparture: '06:00' }),
        REC('301', 1, '06:20', { IsDefect: true, IsCredited: true, FactDeparture: '06:20' }),
        REC('302', 0, '09:00', { IsDefect: true, IsCredited: true, FactDeparture: '09:00' })
    ] } }, null,
    r => r.flags.length === 3 && r.flags.every(f => f.brakKind === 'пурпур (зачтён)' && f.suggested === false) && r.stats.purple === 0 && r.stats.purpleCredHit === 3 && r.stats.purpleCred === 3 || JSON.stringify(r.stats));

console.log('── Сценарий 10 (7.63→v255): свежесть, счётчики, диагностика ──');
// countDefect — сигнал устаревшего файла (кейс 251/25.11) + разбивка v255
const countDefect = new Function([extractFn(src13, 'v26_parseMin'), extractFn(src09, 'v199_narMin'), extractFn(src17, '_v255_rowCredited'), extractFn(src17, '_v254_countDefect')].join('\n') + '\nreturn _v254_countDefect;')();
const defectDiag = new Function([extractFn(src13, 'v26_parseMin'), extractFn(src09, 'v199_narMin'), extractFn(src17, '_v255_rowCredited'), extractFn(src17, '_v254_defectDiag')].join('\n') + '\nreturn _v254_defectDiag;')();
function chk(title, cond, info) { total++; if (cond === true) console.log('  ✓ ' + title); else { fails++; console.log('  ✗ ' + title + (info ? '\n    ' + info : '')); } }

const cd1 = countDefect({ '05.09.2026': { intervals: [{ IsDefect: true }, { IsDefect: false }], records: [{ IsDefect: true }, { IsDefect: true }, {}] } });
chk('countDefect: 3 дефектных из 5 строк, 1 без поля, все без данных зачтённости', cd1.defect === 3 && cd1.rows === 5 && cd1.miss === 1 && cd1.nodata === 3 && cd1.credited === 0 && cd1.uncred === 0, JSON.stringify(cd1));
const cd2 = countDefect({ '05.09.2026': { intervals: [{ IsDefect: false }, { IsDefect: false }], records: [{ IsDefect: false }] } });
chk('countDefect: 0 дефект-кругов из 3 строк — сигнал перекачать файл', cd2.defect === 0 && cd2.rows === 3 && cd2.miss === 0, JSON.stringify(cd2));
chk('countDefect: пусто/ноль — не падает', countDefect(null).defect === 0 && countDefect({}).rows === 0, '');
const cd3 = countDefect({
    '05.09.2026': {
        intervals: [{ IsDefect: true, Exit: '301', Direction: 0, PlanStart: '10:00' }],
        records: [
            { Exit: '301', Direction: 0, PlanDeparture: '10:00', IsDefect: true, IsCredited: false },
            { Exit: '302', Direction: 0, PlanDeparture: '11:00', IsDefect: true, IsCredited: true }
        ]
    }
});
chk('countDefect v255: credited/uncred/nodata (интервал по спаренной записи)', cd3.defect === 3 && cd3.credited === 1 && cd3.uncred === 2 && cd3.nodata === 0, JSON.stringify(cd3));

// подмена без tasks: чужой выход больше НЕ приписывается (кейс 201: 01.10/11.10)
run('чужой выход: время далеко (30 мин) → НЕ пурпур', [T('02.09.2026', '15:11', '305', 'обр')], [], purpIv, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('чужой выход: направление не то → НЕ пурпур', [T('02.09.2026', '14:41', '305', 'пр')], [], purpIv, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));
run('tasks факт-выход 304 (подмена) → ТОЧНЫЙ пурпур', [T('02.09.2026', '14:41', '305', 'обр')], [], purpIv, new Map([['02.09.2026|14:41|обр', { gar: '', exit: '304' }]]),
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' && r.flags[0].purpleLoose === undefined && !/ВЫХОД НЕ СОВПАЛ/.test(r.flags[0].brakWhy) || JSON.stringify(r.flags[0]));
run('два дефектных круга (свой и чужой выход) → ОДИН пурпур, чужой не приписан', [T('02.09.2026', '14:41', '304', 'обр')], [],
    { '02.09.2026': { intervals: [
        { Direction: 1, Exit: '304', PlanStart: '14:41', End: '15:49', IsDefect: true },
        { Direction: 1, Exit: '305', PlanStart: '14:41', End: '15:49', IsDefect: true }
    ], records: [
        REC('304', 1, '14:41', { IsDefect: true, IsCredited: false }),
        REC('305', 1, '14:41', { IsDefect: true, IsCredited: false })
    ] } }, null,
    r => r.flags.length === 1 && r.flags[0].purpleLoose === undefined || JSON.stringify(r.flags[0]));
run('дефект-строка БЕЗ выхода → никому не приписывается', [T('02.09.2026', '14:41', '305', 'обр')], [],
    { '02.09.2026': { intervals: [], records: [{ Direction: 1, PlanDeparture: '14:41', IsDefect: true, IsCredited: false }] } }, null,
    r => r.flags.length === 0 || JSON.stringify(r.flags));

// диагностика дефект-кругов без папки
chk('defectDiag: дефект-круг совпал с папкой (±6, тот же вых.) — молчит', defectDiag(purpIv, [T('02.09.2026', '14:41', '304', 'обр')]).length === 0, JSON.stringify(defectDiag(purpIv, [T('02.09.2026', '14:41', '304', 'обр')])));
const ddLoose = defectDiag(purpIv, [T('02.09.2026', '14:41', '305', 'обр')]);
chk('defectDiag: вых.≠ (±6) — виден как «ВЫХОД ДРУГОЙ», не приписываем', ddLoose.length === 1 && /ВЫХОД ДРУГОЙ/.test(ddLoose[0]) && /не приписываем/.test(ddLoose[0]), JSON.stringify(ddLoose));
const dd1 = defectDiag(purpIv, [T('02.09.2026', '15:01', '304', 'обр')]);
chk('defectDiag: папка рядом, но план +20 мин — строка с Δ и «не приписываем»', dd1.length === 1 && /20 мин/.test(dd1[0]) && /не приписываем/.test(dd1[0]), JSON.stringify(dd1));
const dd2 = defectDiag({ '10.09.2026': { intervals: [{ Direction: 1, Exit: '304', PlanStart: '10:00', End: '10:40', IsDefect: true }], records: [] } }, [T('02.09.2026', '14:41', '304', 'обр')]);
chk('defectDiag: папки рядом нет (другой день, днём) — «не обрабатывался»', dd2.length === 1 && /папки рейса рядом нет/.test(dd2[0]) && /не обрабатывался/.test(dd2[0]), JSON.stringify(dd2));
chk('defectDiag: без дефект-кругов — пусто', defectDiag({ '02.09.2026': { intervals: [{ Direction: 1, Exit: '304', PlanStart: '14:41', IsDefect: false }], records: [] } }, [T('02.09.2026', '14:41', '304', 'обр')]).length === 0, '');
chk('defectDiag: папок нет вовсе — пусто', defectDiag(purpIv, []).length === 0, '');
chk('defectDiag v255: ЗАЧТЁННЫЙ дефект-круг в диагностику НЕ попадает', defectDiag(SCHED_CR('02.09.2026', '304', '14:41', '15:49', 1), [T('02.09.2026', '15:01', '304', 'обр')]).length === 0, '');

console.log('── Сценарий 11 (7.64): папки с ручными пометками в имени («Фиол») ──');
// кейс 295 (24.11.2026): папка «12.10.2026_295 (00-36) 302 пр Фиол» —
// оператор дописал в конец имени пометку «Фиол» (фиолетовая строка);
// жёсткий regexp её отвергал → папка ВЫПАДАЛА из ревизии. Теперь парсер
// срезает пометки (t.mark).
const lineOf = (src, prefix) => { const l = src.split('\n').find(x => x.startsWith(prefix)); if (!l) throw new Error('СТРОКА НЕ НАЙДЕНА: ' + prefix); return l; };
const parseTrip = new Function([
    lineOf(src09, 'const _v205_TRIP_RE'),
    lineOf(src09, 'const _v205_TAIL_KEEP'),
    extractFn(src09, '_v205_category'),
    extractFn(src09, '_v205_parseTripFolder'),
].join('\n') + '\nreturn _v205_parseTripFolder;')();

const pFiol = parseTrip('12.10.2026_295 (00-36) 302 пр Фиол');
chk('parseTrip: «…302 пр Фиол» разбирается (кейс 295), mark=«Фиол»',
    !!pFiol && pFiol.date === '12.10.2026' && pFiol.route === '295' && pFiol.time === '00:36' && pFiol.exit === '302' && pFiol.dir === 'пр' && pFiol.mark === 'Фиол' && pFiol.cat === 4 && pFiol.folder.indexOf('Фиол') >= 0, JSON.stringify(pFiol));
const pPlain = parseTrip('12.10.2026_295 (00-36) 302 пр');
chk('parseTrip: обычное имя — как раньше, mark=null', !!pPlain && pPlain.mark === null && pPlain.dir === 'пр' && pPlain.time === '00:36', JSON.stringify(pPlain));
const pSuf = parseTrip('12.10.2026_295 (00-36) 302 пр нет тр Фиол');
chk('parseTrip: суффикс «нет тр» цел + пометка срезана (cat 3)', !!pSuf && pSuf.suffix === 'нет тр' && pSuf.cat === 3 && pSuf.mark === 'Фиол', JSON.stringify(pSuf));
const pReys = parseTrip('12.10.2026_295 (00-36) 302 пр (рейс 2) Фиол');
chk('parseTrip: хвост «(рейс 2)» + пометка — разбирается', !!pReys && pReys.mark === 'Фиол' && pReys.dir === 'пр', JSON.stringify(pReys));
const pMulti = parseTrip('12.10.2026_295 (00-36) 302 пр Фиол проверено');
chk('parseTrip: несколько пометок — все в mark, по порядку', !!pMulti && pMulti.mark === 'Фиол проверено', JSON.stringify(pMulti));
const pNoDir = parseTrip('12.10.2026_295 (00-36) 302 Фиол');
chk('parseTrip: пометка при ОТСУТСТВУЮЩЕМ направлении — разбирается', !!pNoDir && pNoDir.dir === null && pNoDir.mark === 'Фиол' && pNoDir.exit === '302', JSON.stringify(pNoDir));
chk('parseTrip: хвостовая ЦИФРА не срезается — null (осторожно: protects выход)', parseTrip('12.10.2026_295 (00-36) 302 пр 7') === null, '');
chk('parseTrip: мусор/пусто — null', parseTrip('мусор') === null && parseTrip('') === null, '');

// интеграция: помеченная папка теперь ДОСТУПНА правилам ревизии (кейс 295)
const tFiol = Object.assign(T('12.10.2026', '00:36', '302', 'пр'), { name: '12.10.2026_295 (00-36) 302 пр Фиол', mark: 'Фиол' });
run('пурпур находит папку с пометкой «Фиол» (00:36 ↔ 00:35, круг НЕ зачтён)', [tFiol], [],
    { '12.10.2026': { intervals: [{ Direction: 0, Exit: '302', PlanStart: '00:35', End: '01:30', IsDefect: true }], records: [REC('302', 0, '00:35', { IsDefect: true, IsCredited: false })] } }, null,
    r => r.flags.length === 1 && r.flags[0].brakKind === 'пурпур' && r.stats.purple === 1 || JSON.stringify(r));
chk('defectDiag: папка с пометкой «Фиол» в ±1 мин от плана — молчит',
    defectDiag({ '12.10.2026': { intervals: [{ Direction: 0, Exit: '302', PlanStart: '00:35', End: '01:30', IsDefect: true }], records: [REC('302', 0, '00:35', { IsDefect: true, IsCredited: false })] } }, [tFiol]).length === 0, '');
const ddDbl = defectDiag({
    '12.10.2026': {
        intervals: [{ Direction: 0, Exit: '302', PlanStart: '00:35', End: '01:20', IsDefect: true }],
        records: [{ Exit: '302', PlannedExit: '302', Direction: 0, PlanDeparture: '00:35', IsDefect: true, IsCredited: false }]
    }
}, [T('13.10.2026', '14:00', '999', 'обр')]);
chk('defectDiag: интервал+запись одного круга → ОДНА строка (дедуб 7.64)', ddDbl.length === 1, JSON.stringify(ddDbl));
const ddMark = defectDiag(SCHED('12.10.2026', '302', '00:35', '01:30', 0, { IsDefect: true }), [Object.assign(T('12.10.2026', '14:00', '999', 'пр'), { mark: 'Фиол' })]);
chk('defectDiag: пометка папки видна в строке-причине [Фиол]',
    ddMark.length === 1 && /\[Фиол\]/.test(ddMark[0]) && /999/.test(ddMark[0]), JSON.stringify(ddMark));

console.log('\n' + (fails ? `✗ ПРОВАЛОВ: ${fails} из ${total}` : `✓ ВСЕ ${total} ПРОВЕРОК ПРОШЛИ`));
process.exit(fails ? 1 : 0);
