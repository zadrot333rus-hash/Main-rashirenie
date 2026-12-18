#!/usr/bin/env node
/* Тест v259 «ГАРМОНИЯ ДАТ» — дубли папок дат и «НЕ удалён …could not be found».
   Извлекает из модулей 07/09 новые и изменённые функции и гоняет их на ФС в
   памяти — сценарии по живому журналу правок от 15.12.2026 (маршрут 147):
     T1 orgResolveDateDirName — «голая дата» → фактическая папка на диске
        («26.11.2026» / «26.11.2026 (53 пр., 53 обр.)» / создать голую);
     T2 orgResolveDateDirForWrite — приоритет папке, где рейс уже лежит →
        счётная → голая (дубль папки даты больше не создаётся);
     T3 _v206_deleteSelected — кандидаты-дубли (один рейс с родителем
        «26.11.2026 (53 пр., 53 обр.)» И «26.11.2026») и пропавший с диска
        путь: удаляется один раз, дубль и «уже нет на диске» — «пропущено»
        (НЕ ошибка), errs пуст;
     T4 orgRecountRoute — слияние дублей дат: уникальные рейсы ПЕРЕНОСЯТСЯ
        в оставленную папку (не гибнут), остаток удаляется, запись в журнал;
     T5 запись скриншота в фактическую папку — дубль с голой датой не
        появляется вовсе. */
const fs = require('fs');
const path = require('path');

const EXT = path.join(__dirname, '..');
const src07 = fs.readFileSync(path.join(EXT, 'content', '07_batch_org_v113_v114.js'), 'utf8');
const src09 = fs.readFileSync(path.join(EXT, 'content', '09_braki_sverka_v191_v199_v205.js'), 'utf8');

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

// ─── песочница: ФС в памяти (папки — объекты, файлы — {__file:true}) + стабы ───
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
const RJ = {
    data: new Map(),
    begin(route, counts) { if (!this.data.has(route)) this.data.set(route, { changed: [], deleted: [], moved: [], info: [] }); },
    rec(route, kind, d, t) { if (!this.data.has(route)) this.data.set(route, { changed: [], deleted: [], moved: [], info: [] }); this.data.get(route)[kind].push({ d, t }); },
    preserve() { },
    routes() { return [...this.data.keys()]; },
    reset() { this.data.clear(); }
};
let LOG = [];
const batchLog = (m) => { LOG.push(m); };
const plLog = (m) => { LOG.push(m); };
async function rjBeginIfNeeded() { }
async function rjReadJournal() { return ''; }
async function gfsReadText() { return ''; }
async function gfsWriteText() { }
async function sleep() { }
async function orgRenameDir(handleId, parentPath, oldName, newName) {
    const dir = fsAt([...(parentPath || []), oldName]);
    const parent = fsAt(parentPath || []);
    delete parent[oldName];
    parent[newName] = dir;
}
const Blob = global.Blob || class { constructor() { } };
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
async function orgWriteFile(handleId, parts, blob) {
    const name = parts[parts.length - 1];
    let cur = FSROOT;
    for (let i = 0; i < parts.length - 1; i++) {
        if (!isDir(cur[parts[i]])) cur[parts[i]] = {};
        cur = cur[parts[i]];
    }
    cur[name] = { __file: true, data: 'x' };
}
async function orgReadFile(handleId, p) { const f = fsAt(p); return (f && f.data) || 'x'; }
`;

const mk = (fns) => new Function(stubs + '\n' + fns.join('\n')
    + '\nreturn { orgResolveDateDirName, orgResolveDateDirForWrite, _v206_deleteSelected, orgRecountRoute, __sb: { RJ, LOG, getFS, setFS } };')();

const M = mk([
    extractFn(src07, 'orgResolveDateDirName'),
    extractFn(src07, 'orgResolveDateDirForWrite'),
    extractFn(src09, '_v212_catName'),
    extractFn(src09, '_v211_isNoTrackNoVal'),
    extractFn(src09, '_v209_tripDirOf'),
    extractFn(src09, '_v210_copyDirRecursive'),
    extractFn(src09, 'orgRecountRoute'),
    extractFn(src09, '_v206_deleteSelected'),
]);
const SB = M.__sb;   // RJ, LOG и ФС песочницы (внутри new Function)

// ─── утилиты теста ───
let pass = 0, fail = 0;
function ok(cond, msg) {
    if (cond) { pass++; console.log('  ✓ ' + msg); }
    else { fail++; console.log('  ✗ FAIL: ' + msg); }
}
function resetFS() { SB.setFS({}); SB.LOG.length = 0; SB.RJ.reset(); }
const trip = (date, time, exit, dir) => ({
    [`${date}_147 (${time}) ${exit} ${dir}`]: {
        [`${date}_147 (${time}) ${exit} ${dir}.png`]: { __file: true, data: 'png' },
        [`${date}_147 (${time}) ${exit} ${dir}.xlsx`]: { __file: true, data: 'x' }
    }
});
const SUFF = '26.11.2026 (53 пр., 53 обр.)';
const tripName = (date, time, exit, dir) => `${date}_147 (${time}) ${exit} ${dir}`;

(async () => {
    console.log('T1 orgResolveDateDirName — фактическая папка даты');
    resetFS();
    SB.getFS()['147'] = { [SUFF]: {} };
    ok((await M.orgResolveDateDirName(1, '147', '26.11.2026')) === SUFF, 'только счётная → счётная');
    ok((await M.orgResolveDateDirName(1, '147', '26.11.2026', true)) === SUFF, 'exactFirst, но голой нет → счётная');
    SB.getFS()['147']['26.11.2026'] = {};
    ok((await M.orgResolveDateDirName(1, '147', '26.11.2026', true)) === '26.11.2026', 'есть обе, exactFirst → голая');
    ok((await M.orgResolveDateDirName(1, '147', '26.11.2026')) === SUFF, 'есть обе, без exactFirst → счётная');
    SB.getFS()['147'] = {};
    ok((await M.orgResolveDateDirName(1, '147', '26.11.2026')) === '26.11.2026', 'папки нет → голая (создадим)');
    ok((await M.orgResolveDateDirName(1, '147', 'НЕТ ТР И ВАЛ')) === 'НЕТ ТР И ВАЛ', 'не дата — как есть');
    ok((await M.orgResolveDateDirName(1, '777', '26.11.2026')) === '26.11.2026', 'маршрута нет → голая, без исключения');

    console.log('T2 orgResolveDateDirForWrite — куда писать скриншот');
    resetFS();
    const A = tripName('26.11.2026', '07-44', '704', 'обр');
    SB.getFS()['147'] = { [SUFF]: { ...trip('26.11.2026', '07-44', '704', 'обр') } };
    ok((await M.orgResolveDateDirForWrite(1, '147', '26.11.2026', A)) === SUFF, 'рейс лежит в счётной → счётная');
    SB.getFS()['147'] = { '26.11.2026': { ...trip('26.11.2026', '07-44', '704', 'обр') } };
    ok((await M.orgResolveDateDirForWrite(1, '147', '26.11.2026', A)) === '26.11.2026', 'рейс лежит в голой → голая');
    SB.getFS()['147'] = { [SUFF]: {}, '26.11.2026': {} };
    ok((await M.orgResolveDateDirForWrite(1, '147', '26.11.2026', tripName('26.11.2026', '13-01', '704', 'пр'))) === SUFF,
        'рейса нигде нет, обе папки → счётная (каноничная)');
    SB.getFS()['147'] = {};
    ok((await M.orgResolveDateDirForWrite(1, '147', '26.11.2026', 'X')) === '26.11.2026', 'папок нет → голая (создадим, потом пересчёт)');

    console.log('T3 _v206_deleteSelected — сценарий журнала 15.12.2026 (дубли кандидатов + пропавший путь)');
    resetFS();
    SB.getFS()['147'] = {
        '02.11.2026 (5 пр., 6 обр.)': { ...trip('02.11.2026', '00-29', '301', 'пр') },
        [SUFF]: {
            ...trip('26.11.2026', '07-44', '704', 'обр'),
            ...trip('26.11.2026', '10-15', '705', 'пр'),
            ...trip('26.11.2026', '12-49', '303', 'пр'),
        }
    };
    const cand = (parentDir, name, date) => ({ route: '147', parentDir, name, date, cat: 4, m: 'M=0 — невыполнен!' });
    const B = tripName('26.11.2026', '10-15', '705', 'пр');
    const sel = [
        cand(SUFF, A, '26.11.2026'),
        cand(SUFF, B, '26.11.2026'),
        // дубли с «голым» родителем — как в живом журнале (дубль папки даты)
        cand('26.11.2026', A, '26.11.2026'),
        cand('26.11.2026', B, '26.11.2026'),
        // рейс, чьей папки даты на диске больше нет (самого рейса в счётной тоже нет)
        cand('26.11.2026', tripName('26.11.2026', '13-01', '704', 'пр'), '26.11.2026'),
    ];
    const st = await M._v206_deleteSelected(sel, 1, null, null);
    ok(st.length === 1 && st[0].ok === 2, 'удалены оба РЕАЛЬНЫХ рейса (ok=2), а не 5 попыток');
    ok((st[0].errs || []).length === 0, 'ошибок НЕТ (никаких «НЕ удалён: could not be found»)');
    ok(st[0].skipped === 3, 'два дубля + один «уже нет на диске» помечены пропущено (skipped=3)');
    const _d2611 = SB.getFS()['147'] && Object.keys(SB.getFS()['147']).find(n => n.startsWith('26.11.2026'));
    ok(!!_d2611, 'папка даты 26.11.2026 жива (после пересчёта, имя: ' + (_d2611 || '—') + ')');
    ok(!!_d2611 && !(A in SB.getFS()['147'][_d2611]), 'рейс (07-44) реально удалён из папки даты');
    ok(!!_d2611 && (tripName('26.11.2026', '12-49', '303', 'пр') in SB.getFS()['147'][_d2611]), 'посторонний рейс (12-49) не тронут');
    const info = (SB.RJ.data.get('147') || {}).info || [];
    ok(info.some(r => /дубль кандидата/.test(r.t)), 'журнал: «дубль кандидата … пропуск» записан');
    ok(info.some(r => /уже нет на диске/.test(r.t)), 'журнал: «уже нет на диске … пропущено» записан');
    ok(!SB.LOG.some(m => /НЕ удалён/.test(m)), 'в логе нет ни одной строки «НЕ удалён»');

    console.log('T4 orgRecountRoute — слияние дублей дат с переносом уникальных рейсов');
    resetFS();
    SB.getFS()['147'] = {
        '26.11.2026': {                                  // дубль (менее полная): 2 общих + 1 уникальный (13-01)
            ...trip('26.11.2026', '07-44', '704', 'обр'),
            ...trip('26.11.2026', '10-15', '705', 'пр'),
            ...trip('26.11.2026', '13-01', '704', 'пр'),
        },
        [SUFF]: {                                        // оставленная (полнее): 4 рейса
            ...trip('26.11.2026', '07-44', '704', 'обр'),
            ...trip('26.11.2026', '10-15', '705', 'пр'),
            ...trip('26.11.2026', '11-21', '302', 'обр'),
            ...trip('26.11.2026', '12-49', '303', 'пр'),
        }
    };
    await M.orgRecountRoute(1, '147');
    ok(!('26.11.2026' in SB.getFS()['147']), 'дубль с голой датой удалён');
    const keptName = Object.keys(SB.getFS()['147']).find(n => n.startsWith('26.11.2026'));
    const kept = keptName && SB.getFS()['147'][keptName];
    ok(kept && (tripName('26.11.2026', '13-01', '704', 'пр') in kept), 'УНИКАЛЬНЫЙ рейс (13-01) ПЕРЕНЕСЁН в оставленную — не погиб');
    ok(kept && Object.keys(kept).filter(n => n.includes('(07-44)')).length === 1, 'общий рейс не задвоен (одна копия)');
    const del = (SB.RJ.data.get('147') || {}).deleted || [];
    ok(del.some(r => /дубль: 147\/26\.11\.2026 удалён/.test(r.t) && /перенесено уникальных рейсов: 1/.test(r.t)),
        'журнал: «дубль … удалён (…, перенесено уникальных рейсов: 1)»');

    console.log('T5 запись скриншота — дубль папки даты не создаётся вовсе');
    resetFS();
    SB.getFS()['147'] = { [SUFF]: {} };
    const tn5 = tripName('26.11.2026', '13-01', '704', 'пр');
    const fileName = tn5 + '.png';
    const where = await M.orgResolveDateDirForWrite(1, '147', '26.11.2026', tn5);
    // имитация orgWrite v259 (12_etalon/09_braki/15_comfort): путь = [r, dDir, folderBase, fileName]
    SB.getFS()['147'][where][tn5] = { [fileName]: { __file: true, data: 'png' } };
    ok(where === SUFF, 'запись пошла в фактическую (счётную) папку');
    ok(!('26.11.2026' in SB.getFS()['147']), 'голая папка-дубль НЕ создана');
    ok((tn5 in SB.getFS()['147'][SUFF]), 'скриншот лежит в счётной папке даты');

    console.log('\nИтог: ' + pass + '/' + (pass + fail) + ' проверок пройдено' + (fail ? '' : ' — ВСЕ ОК'));
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ОШИБКА ТЕСТА:', e); process.exit(1); });
