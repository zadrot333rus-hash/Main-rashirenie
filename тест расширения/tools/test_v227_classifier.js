#!/usr/bin/env node
/* Тест классификатора _v227_scoreEntries (v227 «Автонастройка»).
   Извлекает функцию из модуля 11_pipeline_v120.js по имени и гоняет
   сценарии: «всё в одном корне», «подпапки со своими именами»,
   «подпапки без имён-подсказок» (только содержимое), конфликтные случаи. */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'content', '11_pipeline_v120.js');
const src = fs.readFileSync(SRC, 'utf8');

// Вырезаем функцию _v227_scoreEntries целиком (от "function _v227_scoreEntries" до её закрывающей "}" перед следующим комментарием)
const start = src.indexOf('function _v227_scoreEntries');
if (start < 0) { console.error('ФУНКЦИЯ НЕ НАЙДЕНА'); process.exit(1); }
// ищем конец: следующая строка-комментарий "// Снифф CSV"
const endMark = src.indexOf('// Снифф CSV', start);
const fnText = src.slice(start, endMark);
// _v205_isPlanFileName — заглушка как в 09-модуле
const stub = `function _v205_isPlanFileName(name){return /\\.xlsx?$/i.test(String(name||''))&&/(все[\\s._-]*рейс|план[\\s._-]*рейс|рейс\\S*[\\s._-]+на[\\s._-]+комиссию)/i.test(String(name||''));}\n`;
const factory = new Function(stub + fnText + '\nreturn _v227_scoreEntries;')();
const score = factory;

// Также извлекаем _v227_resolveAssignments + V227_MIN + _V227_SLOT_DEFS
const raStart = src.indexOf('const V227_MIN');
const raEnd = src.indexOf('// 🪄 МАСТЕР');
const raText = src.slice(raStart, raEnd);
const raFactory = new Function(raText + '\nreturn { resolve: _v227_resolveAssignments, slots: _V227_SLOT_DEFS };')();
const resolve = raFactory.resolve;
const SLOTS = raFactory.slots;

const F = (name, size = 1024) => ({ name, kind: 'file', size });
const D = (name) => ({ name, kind: 'directory' });

let fails = 0, total = 0;
function check(title, entries, folderName, expect) {
    total++;
    const s = score(folderName, entries);
    let ok = true;
    for (const [slot, min] of Object.entries(expect)) {
        if (!(s[slot] >= min)) { ok = false; console.log(`  ✗ ${title}: ${slot}=${s[slot]}, ожидалось ≥${min} | ${JSON.stringify(s)}`); }
    }
    // слоты, которые НЕ должны победить (score < 4)
    const losers = Object.keys(s).filter(k => !(k in expect) && s[k] >= 4);
    if (losers.length) { ok = false; console.log(`  ✗ ${title}: ложные сигналы ${losers.map(l => `${l}=${s[l]}`).join(', ')}`); }
    if (ok) console.log(`  ✓ ${title}`);
    else fails++;
}

console.log('── Сценарий 1: подпапки с говорящими именами ──');
check('Рабочая', [F('schedule_map сентябрь.json'), F('tasks 219.json'), F('tasks 36.json'), F('brak 219.txt'), F('план рейсов 219.txt')], 'Рабочая', { work: 10 });
check('Скриншоты', [D('219'), D('125'), D('36'), D('НЕТ ТР И ВАЛ')], 'Скриншоты за сентябрь', { target: 17 });
check('Валидация', [F('01.09.2026_А_219_704.xlsx'), F('02.09.2026_219_705.xlsx'), F('05.09.2026_А_36_301.xlsx')], 'Валидация', { val: 14 });
check('Траектории', [F('219 пр.txt'), F('219 обр.txt'), F('125.txt'), F('36 пр.txt'), F('36 обр.txt')], 'Траектории', { traj: 14 });
check('Остановки', [F('Параметры маршрута 125.xlsx'), F('Параметры маршрута 219_130726.xlsx')], 'Остановки', { stops: 10 });
check('Отметки (имя файла)', [F('отметки выхода сентябрь.csv'), F('прочее.txt', 5)], 'Отметки', { marks: 5 });
check('Нормативы', [F('361 будни.xlsx'), F('361 выходные.xlsx'), F('219 будни.xlsx')], 'Нормативы', { norm: 12 });
check('Браки', [F('125 браки.xlsx'), F('браки.xlsx'), F('201 браки (1).xlsx')], 'Браки', { braki: 12 });

console.log('── Сценарий 2: подпапки БЕЗ имён-подсказок (только содержимое) ──');
check('безымянная рабочая', [F('schedule_map.json'), F('tasks 36.json'), F('brak 36.txt')], 'Новая папка (3)', { work: 14 });
check('безымянная валидация', [F('01.09.2026_А_219_704.xlsx'), F('02.09.2026_219_705.xlsx'), F('03.09.2026_А_36_301.xlsx')], 'Новая папка (7)', { val: 9 });
check('безымянные скриншоты', [D('219'), D('01.09.2026 (2 пр., 24 обр.)'), D('НЕТ ТР И ВАЛ')], 'Новая папка (1)', { target: 9 });
check('безымянные траектории', [F('219 пр.txt'), F('219 обр.txt'), F('36.txt'), F('125 пр.txt')], 'Новая папка (2)', { traj: 11 });
check('безымянные браки', [F('125 браки.xlsx'), F('201 браки.xlsx')], 'Новая папка (4)', { braki: 8 });

console.log('── Сценарий 3: «всё в одном» — корень содержит всё сразу ──');
check('корень = рабочая', [F('schedule_map сентябрь.json'), F('tasks 219.json')], 'Автобус сентябрь 2026', { work: 11 });
check('корень = скриншоты-структура', [D('219'), D('125'), D('01.09.2026 (5 пр.)')], 'Автобус сентябрь 2026', { target: 8 });

console.log('── Сценарий 4: конфликтные и пограничные случаи ──');
check('рабочая с планом xlsx', [F('schedule_map сентябрь.json'), F('все рейсы за сентябрь 2026.xlsx')], 'Рабочая', { work: 17 });
check('пустая папка → ничего', [F('что-то.docx'), F('заметка.pdf')], 'Разное', {});
check('csv без заголовка отметок — слабый сигнал < 4', [F('сводка.csv'), F('данные.csv')], 'Выгрузки', { marks: 2 }); // 2 csv → marks=2, ниже порога: назначен не будет
check('«Выгрузки» не превращаются в скриншоты', [F('сводка.csv'), F('данные.csv')], 'Выгрузки', {}); // target=0 (слово «выгруз» убрано)
check('«Готовая валидация» → валидация, НЕ скриншоты', [F('01.09.2026_А_219_704.xlsx'), F('02.09.2026_219_705.xlsx'), F('03.09.2026_А_36_301.xlsx')], 'Готовая валидация', { val: 17 }); // val=8+9, target=0
check('маршрут с буквой «340Б» — регистр', [D('340Б')], 'Скриншоты', { target: 10 });
check('csv с «отметк» в имени — без сниффа', [F('Отметки выхода 01-15.09.csv')], 'Новая папка', { marks: 5 });
check('нормативы без имён', [F('361 будни.xlsx'), F('219 выходные.xlsx')], 'временная', { norm: 8 });

console.log('── Сценарий 5: порог 4 не даёт ложных срабатываний ──');
check('один файл валидации < порога', [F('01.09.2026_А_219_704.xlsx'), F('прочее.txt')], 'разное', {}); // val=3 < 4 → не назначится, ок
check('маршрут-папка не обязана быть скриншотами… но да', [D('219')], 'Новая папка (6)', {}); // target=2 < 4 → не назначится без других признаков

console.log('── Сценарий 6: ЖАДНОЕ НАЗНАЧЕНИЕ (реальная раскладка корня) ──');
// Корень «Автобус сентябрь 2026»: внутри — 5 папок с ресурсами + файлы
const rootEntries = [
    D('Рабочая'), D('Скриншоты'), D('валидация'), D('траектории'), D('Отметки'),
    D('мусорка'), F('все рейсы за сентябрь 2026.xlsx', 512000), F('Общая сентябрь.xlsx', 10485760),
    F('README.txt', 300),
];
const subContents = {
    'Рабочая': [F('schedule_map сентябрь.json'), F('tasks 219.json'), F('brak 219.txt')],
    'Скриншоты': [D('219'), D('125'), D('01.09.2026 (2 пр., 24 обр.)')],
    'валидация': [F('01.09.2026_А_219_704.xlsx'), F('02.09.2026_219_705.xlsx')],
    'траектории': [F('219 пр.txt'), F('219 обр.txt'), F('125.txt')],
    'Отметки': [F('отметки выхода сентябрь.csv')],
    'мусорка': [F('непонятный.bin')],
};
// Строим кандидатов как в plAutoSetup (симуляция, но с РЕАЛЬНЫМИ score/resolve)
const cands = [{ path: [], name: 'Автобус сентябрь 2026', entries: rootEntries, score: score('Автобус сентябрь 2026', rootEntries) }];
for (const d of rootEntries.filter(e => e.kind === 'directory')) {
    const entries = subContents[d.name] || [];
    cands.push({ path: [d.name], name: d.name, entries, score: score(d.name, entries) });
}
const plan = resolve(cands, SLOTS);
function slotPath(slot) { return plan[slot] ? plan[slot].cand.path.join('/') : null; }
function expect2(slot, expectedPath) {
    total++;
    const got = slotPath(slot);
    if (got === expectedPath) console.log(`  ✓ ${slot} ← ${got === '' ? '(корень)' : got || '— не назначено'}`);
    else { fails++; console.log(`  ✗ ${slot}: ожидалось «${expectedPath === '' ? '(корень)' : expectedPath}», получено «${got}»`); }
}
expect2('work', 'Рабочая');
expect2('target', 'Скриншоты');
expect2('val', 'валидация');
expect2('traj', 'траектории');
expect2('marks', 'Отметки');
expect2('stops', null);
expect2('norm', null);
expect2('braki', null);

// «Всё в одном»: корень содержит и рабочие файлы, и структуру скриншотов
const flatEntries = [
    F('schedule_map сентябрь.json'), F('tasks 219.json'), F('brak 219.txt'),
    D('219'), D('125'), D('01.09.2026 (2 пр., 24 обр.)'),
];
const cands2 = [{ path: [], name: 'Всё в одном', entries: flatEntries, score: score('Всё в одном', flatEntries) }];
const plan2 = resolve(cands2, SLOTS);
total++;
if (plan2.work && plan2.work.cand.path.length === 0 && plan2.target && plan2.target.cand.path.length === 0) {
    console.log('  ✓ «всё в одном»: корень назначен и рабочей, и скриншотам');
} else { fails++; console.log(`  ✗ «всё в одном»: work=${slotPath2(plan2, 'work')} target=${slotPath2(plan2, 'target')}`); }
function slotPath2(p, s) { return p[s] ? (p[s].cand.path.join('/') || '(корень)') : null; }

console.log(`\nИтог: ${total - fails}/${total} проверок пройдено`);
process.exit(fails ? 1 : 0);
