#!/usr/bin/env node
/* Тест v260 «ЧЁСТНАЯ АРИФМЕТИКА ЖУРНАЛА» — «он пишет что удалил 202 рейса,
   хотя это не так» (журнал правок 16.12.2026, маршрут 290: «Сделано ДО правок:
   531» − «УДАЛЕНЫ (202)» ≠ «ОСТАЛОСЬ: 485»). Причина: «ДО правок» в эталон-
   пайплайне считалось инлайн-сканом с упрощённым регэкспом (папки «… (рейс N)»
   и ручные пометки «Фиол» выпадали, сбой чтения глотался try/catch всего скана),
   а «ОСТАЛОСЬ» — парсером _v205_countRouteTrips. Разные меры → несходящаяся
   арифметика → журнал кажется врущим. v260: ОБА числа считает один парсер.
     T1 парсер против старого скана: «(рейс N)» и «Фиол» считаются, мусор
        честно попадает в unparsed (старый скан их просто терял);
     T2 арифметика журнала сходится: ДО (парсер) − реальные удаления =
        ОСТАЛОСЬ (парсер); дубли кандидатов — «пропущено», не удаления;
     T3 модуль 12: «ДО правок» фиксируется через _v205_countRouteTrips,
        инлайн-скан удалён из исходника (и из собранного content.js);
     T4 секция журнала: «Сделано ДО правок: 5 …» − «УДАЛЕНЫ (2)» =
        «ОСТАЛОСЬ: 3 …» — числа в тексте журнала читаются и сходятся. */
const fs = require('fs');
const path = require('path');

const EXT = path.join(__dirname, '..');
const src09 = fs.readFileSync(path.join(EXT, 'content', '09_braki_sverka_v191_v199_v205.js'), 'utf8');
const src12 = fs.readFileSync(path.join(EXT, 'content', '12_etalon_v200_phases.js'), 'utf8');
const merged = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

function extractFn(src, name) {
    let start = src.indexOf('async function ' + name + '(');
    if (start < 0) start = src.indexOf('function ' + name + '(');
    if (start < 0) throw new Error('ФУНКЦИЯ НЕ НАЙДЕНА: ' + name);
    let i = src.indexOf('{', start), depth = 0;
    while (i < src.length) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
        i++;
    }
    throw new Error('НЕ НАЙДЕН КОНЕЦ: ' + name);
}
function extractConstObj(src, decl) {
    const start = src.indexOf(decl);
    if (start < 0) throw new Error('CONST НЕ НАЙДЕН: ' + decl);
    let i = src.indexOf('{', start), depth = 0;
    while (i < src.length) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
        i++;
    }
    throw new Error('НЕ НАЙДЕН КОНЕЦ CONST: ' + decl);
}
function extractLine(src, decl) {
    // однострочные const (в т.ч. с регэкспами, где {} внутри литерала)
    const start = src.indexOf(decl);
    if (start < 0) throw new Error('CONST НЕ НАЙДЕН: ' + decl);
    const end = src.indexOf('\n', start);
    return src.slice(start, end).replace(/\s+$/, '');
}

// ─── песочница: ФС в памяти + стабы (как test_v259_date_dirs.js) ───
const stubs = `
const NF = 'A requested file or directory could not be found at the time an operation was processed.';
let FSROOT = {};
const isDir = (v) => v && typeof v === 'object' && !v.__file;
const F = () => ({ __file: true, data: 'png' });
function fsAt(p) {
    let cur = FSROOT;
    for (const part of (p || [])) {
        if (!isDir(cur) || !(part in cur)) throw new Error(NF);
        cur = cur[part];
    }
    return cur;
}
const getFS = () => FSROOT;
const setFS = (v) => { FSROOT = v; };
const RJ_FILE = 'журнал правок.txt';
let LOG = [];
const batchLog = (m) => { LOG.push(m); };
const plLog = (m) => { LOG.push(m); };
async function rjBeginIfNeeded() { }
async function rjReadJournal() { return ''; }
async function gfsReadText() { return ''; }
async function gfsWriteText() { }
async function sleep() { }
async function orgRecountRoute() { }
async function orgReadDir(handleId, p) {
    const dir = fsAt(p || []);
    return Object.keys(dir).map(k => ({ name: k, kind: isDir(dir[k]) ? 'directory' : 'file' }));
}
async function orgRemove(handleId, p) {
    const parts = (p || []).slice();
    const name = parts.pop();
    const dir = fsAt(parts);
    if (!(name in dir)) throw new Error(NF);
    delete dir[name];
}
`;

const mk = (fns) => new Function(stubs + '\n' + fns.join('\n')
    + '\nreturn { _v205_countRouteTrips, _v206_deleteSelected, _v212_sectionText, __sb: { RJ, LOG, getFS, setFS } };')();

const M = mk([
    extractConstObj(src09, 'const RJ = {'),
    extractFn(src09, '_v212_cntStr'),
    extractFn(src09, '_v212_sectionText'),
    extractFn(src09, '_v205_category'),
    extractLine(src09, 'const _v205_TRIP_RE ='),
    extractLine(src09, 'const _v205_TAIL_KEEP ='),
    extractFn(src09, '_v205_parseTripFolder'),
    extractFn(src09, '_v205_countRouteTrips'),
    extractFn(src09, '_v212_catName'),
    extractFn(src09, '_v206_deleteSelected'),
]);
const SB = M.__sb;

// ─── СТАРЫЙ инлайн-скан из модуля 12 (как было до v260) — воспроизведён
//     дословно, чтобы показать, ЧТО именно он терял ───
async function legacyScan(handleId, route) {
    let _totalPr = 0, _totalObr = 0, _totalNoTrack = 0;
    const _r = String(route);
    const _allDirs = await M_ORG.orgReadDir(handleId, [_r]);
    for (const _dd of _allDirs) {
        if (_dd.kind !== 'directory') continue;
        if (_dd.name === 'НЕТ ТР И ВАЛ') {
            const _ntDirs = await M_ORG.orgReadDir(handleId, [_r, _dd.name]);
            for (const _nt of _ntDirs) {
                if (_nt.kind !== 'directory') continue;
                const _tc = _nt.name.replace(/\s+нет тр и нет вал$|\s+нет вал$|\s+нет тр$/, '');
                const _dirMatch = _tc.match(/\s+(пр|обр)\s*$/);
                if (_dirMatch) { _totalNoTrack++; }
            }
            continue;
        }
        const _dateMatch = _dd.name.match(/^(\d{2}\.\d{2}\.\d{4})/);
        if (!_dateMatch) continue;
        const _tripDirs = await M_ORG.orgReadDir(handleId, [_r, _dd.name]);
        for (const _td of _tripDirs) {
            if (_td.kind !== 'directory') continue;
            if (/\s+нет тр и нет вал(?:\s+\(рейс\s+\d+\))?\s*$/.test(_td.name)) { _totalNoTrack++; continue; }
            const _tc = _td.name.replace(/\s+нет тр и нет вал$|\s+нет вал$|\s+нет тр$/, '');
            const _dirMatch = _tc.match(/\s+(пр|обр)\s*$/);
            if (_dirMatch) { if (_dirMatch[1] === 'пр') _totalPr++; else _totalObr++; }
        }
    }
    return { pr: _totalPr, obr: _totalObr, noTrack: _totalNoTrack };
}
// orgReadDir для legacyScan — через ту же ФС песочницы (пробрасываем замыканием)
const M_ORG = {
    orgReadDir: async (handleId, p) => {
        const g = SB.getFS();
        let cur = g;
        for (const part of (p || [])) {
            if (typeof cur !== 'object' || !(part in cur)) throw new Error('NF');
            cur = cur[part];
        }
        return Object.keys(cur).map(k => ({ name: k, kind: (cur[k] && typeof cur[k] === 'object' && !cur[k].__file) ? 'directory' : 'file' }));
    }
};

// ─── утилиты теста ───
let pass = 0, fail = 0;
function ok(cond, msg) {
    if (cond) { pass++; console.log('  ✓ ' + msg); }
    else { fail++; console.log('  ✗ FAIL: ' + msg); }
}
function resetFS() { SB.setFS({}); SB.LOG.length = 0; SB.RJ.reset(); }
const trip = (name) => ({ [name]: { [name + '.png']: { __file: true, data: 'png' } } });
const N = {
    base: '02.11.2026_290 (06-26) 709 пр',
    dup: '02.11.2026_290 (06-26) 709 пр (рейс 2)',
    obr: '02.11.2026_290 (10-24) 714 обр',
    fiol: '26.11.2026_290 (10-40) 705 пр Фиол',
    e2611: '26.11.2026_290 (07-57) 705 обр',
    junk: 'сломанное имя без формата',
    ntv: '26.11.2026_290 (13-01) 704 пр нет тр и нет вал',
};
const D02 = '02.11.2026 (1 пр., 7 обр.)';
const D26 = '26.11.2026 (116 пр., 116 обр.)';
function build290() {
    SB.setFS({
        '290': {
            [D02]: { ...trip(N.base), ...trip(N.dup), ...trip(N.obr) },
            [D26]: { ...trip(N.e2611), ...trip(N.fiol), ...trip(N.junk) },
            'НЕТ ТР И ВАЛ': { ...trip(N.ntv) },
        }
    });
}

(async () => {
    console.log('T1 парсер _v205_countRouteTrips против старого инлайн-скана (что терял «ДО правок»)');
    resetFS(); build290();
    const c = await M._v205_countRouteTrips(1, '290');
    ok(c.pr === 3 && c.obr === 2, `парсер видит ВСЁ: пр 3 (обычный + «(рейс 2)» + «Фиол») / обр 2 — факт: пр ${c.pr} / обр ${c.obr}`);
    ok(c.noTrackVal === 1, `«нет тр и нет вал» отдельно: ${c.noTrackVal}`);
    ok((c.unparsed || []).length === 1 && c.unparsed[0].includes('сломанное имя'), 'мусорное имя ЧЕСТНО в unparsed (не молчит)');
    const leg = await legacyScan(1, '290');
    ok(leg.pr === 1 && leg.obr === 2, `старый скан ДО правок терял: пр ${leg.pr} / обр ${leg.obr} (минус 2 рейса: «(рейс 2)» и «Фиол»)`);
    ok(leg.pr + leg.obr + leg.noTrack < c.pr + c.obr + c.noTrackVal, 'старый счёт «Сделано ДО правок» был НИЖЕ реального — журнал занижался');

    console.log('T2 арифметика журнала: ДО − реальные удаления = ОСТАЛОСЬ (один парсер)');
    resetFS(); build290();
    const before = await M._v205_countRouteTrips(1, '290');
    const bTot = before.pr + before.obr;
    const cand = (parentDir, name, date) => ({ route: '290', parentDir, name, date, cat: 4, m: 'M=0 — невыполнен!' });
    const st = await M._v206_deleteSelected([
        cand(D02, N.base, '02.11.2026'),
        cand(D02, N.dup, '02.11.2026'),           // дубль-копия «(рейс 2)» — реальная папка, удаляется
        cand('02.11.2026', N.base, '02.11.2026'), // дубль кандидата с «голым» родителем — пропуск
    ], 1, null, null);
    ok(st.length === 1 && st[0].ok === 2 && st[0].skipped === 1, `удалено 2 реальные папки, 1 дубль кандидата пропущен (ok=${st[0].ok}, skipped=${st[0].skipped})`);
    const after = await M._v205_countRouteTrips(1, '290');
    ok(bTot - st[0].ok === after.pr + after.obr, `арифметика СХОДИТСЯ: ${bTot} − ${st[0].ok} = ${after.pr + after.obr} (ОСТАЛОСЬ факт: пр ${after.pr} / обр ${after.obr})`);
    const del = (SB.RJ.data.get('290') || {}).deleted || [];
    ok(del.length === 2, `в «УДАЛЕНЫ РЕЙСЫ» только реальные удаления: ${del.length} (не 3 попыток)`);
    ok(((SB.RJ.data.get('290') || {}).info || []).some(r => /дубль кандидата/.test(r.t)), 'дубль кандидата — честная запись «пропуск», не «НЕ удалён»');

    console.log('T3 исходник модуля 12: «ДО правок» — общим парсером, инлайн-скан удалён');
    ok(src12.includes('_v205_countRouteTrips(ORG.targetDir.handleId, String(route))'),
        'модуль 12: RJ-счёт «ДО правок» через _v205_countRouteTrips (тот же парсер, что у «ОСТАЛОСЬ»)');
    ok(!/let _totalPr = 0, _totalObr = 0, _totalNoTrack = 0/.test(src12), 'инлайн-скан с упрощённым регэкспом удалён из модуля 12');
    ok(merged.includes('_v205_countRouteTrips(ORG.targetDir.handleId, String(route))'),
        'собранный content.js содержит фикс v260 (сборка не устарела)');
    ok(/noDir: _totalNoDir/.test(src12), 'RJ.begin передаёт и «без напр.» — счёт полной мерой');

    console.log('T4 секция журнала правок: числа читаются и сходятся');
    resetFS();
    SB.RJ.begin('290', { pr: 3, obr: 2, noDir: 0, noTrackVal: 0 });
    SB.RJ.rec('290', 'deleted', '02.11.2026', `${D02}/${N.base} — обычный (трек + валидация) | Общая: M=0 — невыполнен!`);
    SB.RJ.rec('290', 'deleted', '02.11.2026', `${D02}/${N.dup} — обычный (трек + валидация) | Общая: M=0 — невыполнен!`);
    const text = M._v212_sectionText('290', SB.RJ.data.get('290'), { pr: 1, obr: 2, noDir: 0, noTrackVal: 0 }, 'эталон-пайплайн');
    const mDo = text.match(/Сделано рейсов ДО правок: (\d+) \(пр (\d+) \/ обр (\d+)\)/);
    const mUd = text.match(/УДАЛЕНЫ РЕЙСЫ \((\d+)\):/);
    const mOst = text.match(/ОСТАЛОСЬ рейсов: (\d+) \(пр (\d+) \/ обр (\d+)\)/);
    ok(!!mDo && !!mUd && !!mOst, 'строки «ДО правок», «УДАЛЕНЫ (N)», «ОСТАЛОСЬ» на месте');
    if (mDo && mUd && mOst) {
        const doN = +mDo[1], udN = +mUd[1], ostN = +mOst[1];
        ok(doN - udN === ostN, `арифметика секции: ${doN} − ${udN} = ${ostN} ✓`);
        ok(udN === 2, `«УДАЛЕНЫ РЕЙСЫ (2)» — ровно реальные удаления (${udN})`);
    }
    ok(text.includes('(рейс 2) — обычный'), 'дубль-копия «(рейс 2)» видна в журнале по имени');

    console.log('\nИтог: ' + pass + '/' + (pass + fail) + ' проверок пройдено' + (fail ? '' : ' — ВСЕ ОК'));
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ОШИБКА ТЕСТА:', e); process.exit(1); });
