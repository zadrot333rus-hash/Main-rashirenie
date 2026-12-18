#!/usr/bin/env node
/* Тест чистых функций разведчика пурпура (tools/braki_purple_spy_v1.js):
   _purpParseColor/_purpRGB2HSL/_purpIsViolet (распознавание фиолетовых
   фонов ячеек), _purpRowTokens/_purpApiTokens (операционные токены —
   время/выход, БЕЗ текста ячеек), _purpCensus (перепись «цвет строк ↔
   поля API»: у фиолетовых строк должны отличаться current_is_incident /
   arrival_is_incident). Проверяем, что в отчёт НЕ попадает текст строк
   (только времена/выходы/имена полей/цвета). */
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'braki_purple_spy_v1.js'), 'utf8');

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

const code = [
    extractFn(src, '_purpParseColor'),
    extractFn(src, '_purpRGB2HSL'),
    extractFn(src, '_purpIsViolet'),
    extractFn(src, '_purpRowTokens'),
    extractFn(src, '_purpApiTokens'),
    extractFn(src, '_purpCensus'),
    'return { _purpParseColor, _purpRGB2HSL, _purpIsViolet, _purpRowTokens, _purpApiTokens, _purpCensus };'
].join('\n');
const F = new Function(code + '\nconst _purpHex = (c)=>\'#\'+[c.r,c.g,c.b].map(x=>Math.round(x).toString(16).padStart(2,\'0\')).join(\'\');')();

let fails = 0, total = 0;
function check(title, ok, extra) {
    total++;
    if (ok === true) console.log('  ✓ ' + title);
    else { fails++; console.log('  ✗ ' + title + (extra ? '\n    ' + extra : '')); }
}

console.log('── Цвет: фиолетовое семейство ──');
check('#b39ddb (Material deep purple 100) → фиолетовый', F._purpIsViolet({ r: 179, g: 157, b: 219 }) === true);
check('#673ab7 (deep purple 500) → фиолетовый', F._purpIsViolet({ r: 103, g: 58, b: 183 }) === true);
check('#ce93d8 (purple 200) → фиолетовый', F._purpIsViolet({ r: 206, g: 147, b: 216 }) === true);
check('белый → НЕ фиолетовый', F._purpIsViolet({ r: 255, g: 255, b: 255 }) === false);
check('серый (200,200,200) → НЕ фиолетовый', F._purpIsViolet({ r: 200, g: 200, b: 200 }) === false);
check('красный (#ff5050) → НЕ фиолетовый', F._purpIsViolet({ r: 255, g: 80, b: 80 }) === false);
check('зелёный → НЕ фиолетовый', F._purpIsViolet({ r: 102, g: 255, b: 153 }) === false);
check('steelblue (#4682b4, hue≈207) → НЕ фиолетовый', F._purpIsViolet({ r: 70, g: 130, b: 180 }) === false);
check('parseColor: rgba(179,157,219,0.55)', JSON.stringify(F._purpParseColor('rgba(179, 157, 219, 0.55)')) === JSON.stringify({ r: 179, g: 157, b: 219, a: 0.55 }));
check('parseColor: #b39ddb', F._purpParseColor('#b39ddb').r === 179 && F._purpParseColor('#b39ddb').b === 219);
check('parseColor: transparent → null-ish', F._purpParseColor('transparent') === null);
const hsl = F._purpRGB2HSL({ r: 179, g: 157, b: 219 });
check('RGB2HSL: #b39ddb → hue≈261', Math.round(hsl.h) >= 255 && Math.round(hsl.h) <= 265, JSON.stringify(hsl));

console.log('── Токены: только время и числа (без текста) ──');
const toks = F._purpRowTokens('706 20:33 20:50 Иванов И.И. Борт 1627');
check('токены строки: время и выход, БЕЗ ФИО', toks.has('20:33') && toks.has('20:50') && toks.has('706') && ![...toks].some(t => /Иван|Борт/.test(t)), JSON.stringify([...toks]));
check('время не распадается на «20»/«33»', ![...toks].some(t => t === '20' || t === '33' || t === '50'), JSON.stringify([...toks]));
check('4-значные числа — токен для связи, но не для печати', toks.has('1627'), JSON.stringify([...toks]));
const at = F._purpApiTokens({ tt_out_num: '304', plan_departure_time: '14:41:00', current_is_incident: true, driver_fio: 'Иванов' });
check('токены API: время срезается до ЧЧ:ММ', at.has('14:41') && at.has('304'));
check('токены API: ФИО и булево поле не становятся токенами', ![...at].some(t => /Иванов/.test(t) || t === 'true'));

console.log('── Перепись «цвет ↔ поля API» ──');
// API: 2 строки с инцидентом (расписание вых.304 14:41 и 304 15:11), 2 обычные
const apiRows = [
    { tt_out_num: '304', plan_departure_time: '14:41:00', current_is_incident: true, arrival_is_incident: true, current_oper_round: false },
    { tt_out_num: '304', plan_departure_time: '15:11:00', current_is_incident: true, arrival_is_incident: false, current_oper_round: false },
    { tt_out_num: '305', plan_departure_time: '14:50:00', current_is_incident: false, arrival_is_incident: false, current_oper_round: true },
    { tt_out_num: '305', plan_departure_time: '15:20:00', current_is_incident: false, arrival_is_incident: false, current_oper_round: false },
];
// DOM: 2 фиолетовые строки (время/выход совпадают с API-инцидентами), 2 обычные
const domInfos = [
    { bg: [{ hex: '#b39ddb', violet: true }], tokens: new Set(['304', '14:41']) },
    { bg: [{ hex: '#b39ddb', violet: true }], tokens: new Set(['304', '15:11', '1627']) },
    { bg: [], tokens: new Set(['305', '14:50']) },
    { bg: [], tokens: new Set(['305', '15:20']) },
];
const cen = F._purpCensus(apiRows, domInfos);
const g = cen.stats.groups['#b39ddb'];
check('группа #b39ddb: 2 строки, обе связаны с API', g && g.n === 2 && g.linked === 2, JSON.stringify(cen.stats.groups));
check('поля TRUE у фиолетовых: current_is_incident 2/2', g.fields.current_is_incident === 2, JSON.stringify(g.fields));
check('поля TRUE у фиолетовых: arrival_is_incident 1/2', g.fields.arrival_is_incident === 1, JSON.stringify(g.fields));
check('current_oper_round у фиолетовых НЕ true (не тот флаг)', !g.fields.current_oper_round, JSON.stringify(g.fields));
check('обычные строки: связаны, но инцидентов нет', cen.stats.plain.linked === 2 && !cen.stats.plain.fields.current_is_incident, JSON.stringify(cen.stats.plain));
check('отчёт упоминает hue и связь', /hue≈/.test(cen.text) && /связаны 2/.test(cen.text), cen.text);
check('в отчёт НЕ попадает ФИО/текст ячеек', !/Иванов/.test(cen.text));
check('в отчёт НЕ попадают 4-значные числа (борт/гараж)', !/1627/.test(cen.text), cen.text);
check('в отчёте есть подсказка про ревизию v254', /v254/.test(cen.text));

const cenEmpty = F._purpCensus(apiRows, [{ bg: [], tokens: new Set(['305', '14:50']) }]);
check('нет фиолетовых строк → честное «НЕ НАЙДЕНО»', /НЕ НАЙДЕНО/.test(cenEmpty.text), cenEmpty.text);

console.log('\n' + (fails ? `✗ ПРОВАЛОВ: ${fails} из ${total}` : `✓ ВСЕ ${total} ПРОВЕРОК ПРОШЛИ`));
process.exit(fails ? 1 : 0);
