/* braki_purple_dom_spy_v3.js — «разведчик пурпура №3: ДОБЫТЬ ПОЛЕ» для
 * КОНСОЛИ РАЗРАБОТЧИКА (портал, страница с ТАБЛИЦЕЙ ИНТЕРВАЛОВ — той,
 * где браки во время рейса помечаются ФИОЛЕТОВЫМ).
 *
 * v3 (25.11.2026, по итогам живой разведки v2): v2 НАШЁЛ запись фиолетового:
 * пурпур — это ЦВЕТ ТЕКСТА #aa00ff у span внутри ячеек времени (строка #207:
 * столб.10/12 «16:32» + столб.15; 1 пурпурная на 121 обычную; фон при этом
 * кремовый). Осталось ГЛАВНОЕ: узнать, КАКОЕ ПОЛЕ ДАННЫХ заставляет портал
 * красить время пурпуром — тогда ревизия браков (кнопка «🚫 Браки»,
 * модуль 17) будет видеть фиолетовые строки ПО ДАННЫМ, как глаз оператора.
 *
 * ✅ ИТОГ РАЗВЕДКИ (вечер 25.11.2026, живой портал): МАРКЁР ПОДТВЕРЖДЁН.
 *   • bundle() нашёл в бандле портала условие покраски: рендереры полей
 *     (времена отправления, current_action_type) оборачивают текст в
 *     <span style="color: #AA00FF"> ровно при raw.current_oper_round.
 *     Соседние условия там же: is_credited_round → фон #FFEEEE,
 *     is_punctual_round → текст #EE0000, arrival_is_incident &&
 *     !current_is_incident → текст #0B0 — всё НЕ пурпур.
 *   • dig(): массивов записей интервалов в памяти страницы НЕТ (грид
 *     хранит данные в замыканиях) — потому ревизия 7.62 берёт маркёр
 *     из schedule_map: то же API-поле current_oper_round → IsDefect.
 *   Скрипт ОСТАВЛЕН как есть: пригодится для проверки маркёра на новых
 *   страницах/кейсах (полный набор: now/html/watch/stop/save + зонды).
 *
 * v3 проверяет предположение на живом портале ДВУМЯ зондами (перезагрузка
 * НЕ нужна, команды можно давать сразу после вставки скрипта):
 *
 *   • __atPurpleDom.dig()    — РАСКОПКИ ПАМЯТИ: обходит объекты страницы
 *     (глубина ≤7, ≤25 000 узлов, ≤3 сек, DOM-узлы пропускаются) и ищет
 *     массивы записей интервалов — узнаёт их по сигнатуре полей
 *     tt_out_num / current_oper_round / current_is_incident /
 *     arrival_is_incident / plan_departure_time / tr_garage_num …
 *     Найденные записи связывает с пурпурной строкой по времени/выходу и
 *     печатает: все поля её записи (операционные значения), список
 *     «кандидатов-маркёров» с их значениями и DIFF полей пурпур ↔ обычные
 *     строки. Если current_oper_round=true у пурпурной и false у обычных —
 *     маркёр подтверждён (7.62 уже работает правильно).
 *   • __atPurpleDom.bundle() — КОД ПОРТАЛА: скачивает СВОИ ЖЕ скрипты/стили
 *     (same-origin, как сама страница) и ищет в них «aa00ff»: печатает
 *     фрагмент кода вокруг каждого совпадения — видно, КАКОЕ УСЛОВИЕ красит
 *     время пурпуром (например if (row.current_oper_round) … #AA00FF …).
 *     Проверяет и инлайн <style>, и CSS-правила страницы.
 *
 * Команды v2 сохранены: now() (отчёт по DOM), html() (HTML строк, замаскиро-
 * ван), watch()/stop() (момент покраски + перехват API при смене даты/фильтра),
 * save() (отчёт в JSON-файл).
 *
 * КАК ПОЛЬЗОВАТЬСЯ:
 *   1. Откройте таблицу интервалов, ПРОКРУТИТЕ к фиолетовому времени/номеру
 *      (сетка виртуальная — видимое и сканируется).
 *   2. F12 → Console → вставьте скрипт целиком → Enter.
 *   3. __atPurpleDom.now()   — убедиться, что пурпурная строка видна (1 шт).
 *   4. __atPurpleDom.dig()   — память: поле маркёра у пурпурной записи.
 *   5. __atPurpleDom.bundle()— код портала: условие покраски (#aa00ff).
 *   6. Пришлите вывод dig()/bundle() — поле встрою в ревизию браков.
 *
 * ПРИВАТНОСТЬ (правило оператора): в консоль и файл попадают ТОЛЬКО
 * операционные данные: цвета (hex), имена классов/атрибутов, CSS-правила,
 * времена и номера выходов, имена полей API и их операционные значения
 * (времена/числа/логические; слова из данных — латинские коды ≤16 символов).
 * НЕ попадают: текст ячеек (ФИО/№ ТС — в html() заменён на «…»), значения-
 * слова из данных (кириллица), URL (печатается только имя файла), куки,
 * заголовки. Фрагменты кода портала печатаются обрезанными ±260 символов
 * вокруг hex-цвета — это frontend-код, не данные оператора. Полные ответы
 * API остаются только в памяти вкладки.
 */
(function () {
    'use strict';

    // NB: _PD_SIG объявлен ДО Node-блока: экспортируемый _pdIsItemLike
    // ссылается на него, а Node-режим выходит из IIFE рано (до прочих const).
    const _PD_SIG = ['tt_out_num', 'current_oper_round', 'current_is_incident', 'arrival_is_incident',
        'is_credited_round', 'plan_departure_time', 'oper_arrival_time', 'fact_forecast_arrival_time',
        'tr_garage_num', 'stop_item2round_id', 'plan_interval', 'previous_action_type',
        'current_manual_fill', 'arrival_manual_fill'];

    // ── Node-режим (юнит-тесты): экспорт чистых функций (объявлены ниже — hoisting) ──
    if (typeof window === 'undefined') {
        if (typeof module !== 'undefined' && module.exports) {
            module.exports = {
                parseColor: _pdParseColor, rgb2hsl: _pdRGB2HSL, isViolet: _pdIsViolet, hex: _pdHex,
                rowTokens: _pdRowTokens, apiTokens: _pdApiTokens, operVal: _pdOperVal, fieldDiff: _pdFieldDiff,
                colorsIn: _pdColorsIn, isItemLike: _pdIsItemLike, walkState: _pdWalkState, snippetAround: _pdSnippetAround
            };
        }
        return; // в Node браузерный код не нужен
    }
    if (window.__atPurpleDom) {
        console.log('[atPurpleDom] на странице был прежний запуск (v2?) — v3 ЗАМЕЩАЕТ команды __atPurpleDom (старые перехватчики безвредны)');
    }

    const V = 'braki_purple_dom_spy v3 (25.11.2026)';
    const ST = { api: [], apiSeen: 0, watch: null, watchEvents: [], lastText: '', dig: null, bundle: null, hookF: null, hookS: null, hookO: null };
    const MAXROWS = 4000;      // строк DOM максимум
    const MAXCELLS = 24;       // ячеек на строку максимум
    const PURPLE_HEX = 'aa00ff';   // «пурпур времени» — найден разведкой v2

    // ═══ ЦВЕТА (чистые функции — тестируются в Node) ═════════════════════
    function _pdParseColor(s) {
        if (!s) return null;
        s = String(s).trim().toLowerCase();
        const NAMED = { purple: '#800080', violet: '#ee82ee', magenta: '#ff00ff', fuchsia: '#ff00ff', lavender: '#e6e6fa', orchid: '#da70d6', plum: '#dda0dd', thistle: '#d8bfd8', indigo: '#4b0082' };
        if (NAMED[s]) s = NAMED[s];
        let m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+))?\)/);
        if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
        m = s.match(/^#([0-9a-f]{6})$/);
        if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
        m = s.match(/^#([0-9a-f]{3})$/);
        if (m) return { r: parseInt(m[1][0] + m[1][0], 16), g: parseInt(m[1][1] + m[1][1], 16), b: parseInt(m[1][2] + m[1][2], 16), a: 1 };
        return null;
    }
    function _pdRGB2HSL(c) {
        const r = c.r / 255, g = c.g / 255, b = c.b / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
        let h = 0;
        if (d > 0) {
            if (mx === r) h = 60 * (((g - b) / d) % 6);
            else if (mx === g) h = 60 * ((b - r) / d + 2);
            else h = 60 * ((r - g) / d + 4);
        }
        if (h < 0) h += 360;
        const l = (mx + mn) / 2;
        const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        return { h, s, l };
    }
    // «фиолетовое семейство». kind='bg' — фон/рамка/текст-заливка; kind='text' — цвет
    // текста (чисто-синие ссылки h≈240 не считаем). Лавандово-бледные тоже считаем.
    function _pdIsViolet(c, kind) {
        if (!c || c.a === 0) return false;
        const x = _pdRGB2HSL(c);
        if (kind === 'text') return x.h >= 255 && x.h <= 345 && x.s >= 0.25 && x.l > 0.10 && x.l < 0.95;
        if (x.h >= 248 && x.h <= 345 && x.s >= 0.10 && x.l > 0.06 && x.l < 0.97) return true;
        if (x.h >= 235 && x.h < 248 && x.s >= 0.50 && x.l >= 0.80 && x.l < 0.985) return true;
        return false;
    }
    function _pdHex(c) { return '#' + [c.r, c.g, c.b].map(x => Math.round(x).toString(16).padStart(2, '0')).join(''); }
    function _pdHue(c) { return Math.round(_pdRGB2HSL(c).h); }
    // все цвета из произвольной строки (инлайн-стиль, градиент)
    function _pdColorsIn(str) {
        const out = [];
        for (const m of String(str || '').matchAll(/#[0-9a-fA-F]{3,6}\b|rgba?\([^)]+\)/g)) {
            const c = _pdParseColor(m[0]);
            if (c) out.push(c);
        }
        return out;
    }

    // ═══ ТОКЕНЫ строк (операционные: времена и номера выходов) ══════════
    // NB: textContent склеивает ячейки БЕЗ пробелов («06:20301обр…») — поэтому
    // время ищем без якорей \b, а после изъятия времён остаток даёт выходы.
    function _pdRowTokens(text) {
        const toks = new Set();
        let s = String(text || '');
        for (const m of s.matchAll(/\d{1,2}:\d{2}(:\d{2})?/g)) toks.add(m[0].slice(0, 5));
        s = s.replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ');
        for (const m of s.matchAll(/\b\d{2,4}\b/g)) toks.add(m[0]);
        return toks;
    }
    function _pdApiTokens(row) {
        const toks = new Set();
        for (const k in row) {
            const v = row[k];
            if (v === null || v === undefined || typeof v === 'object') continue;
            const s = String(v).trim();
            if (/^\d{1,2}:\d{2}/.test(s)) toks.add(s.slice(0, 5));
            else if (/^\d{2,4}$/.test(s)) toks.add(s);
        }
        return toks;
    }
    // значение данных «операционное» (можно печатать): время, число ≤4 цифр,
    // логическое, латинский код. Кириллица и длинные слова → маска (там ФИО).
    function _pdOperVal(v) {
        if (v === null || v === undefined) return 'null';
        if (typeof v === 'boolean') return String(v);
        const s = String(v).trim();
        if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) return s;
        if (/^-?\d{1,4}(\.\d+)?$/.test(s)) return s;
        if (/^[A-Za-z_][A-Za-z0-9_]{0,15}$/.test(s)) return s;
        return '⟨скрыто⟩';
    }

    // ═══ DIFF полей API: пурпурные vs обычные строки ════════════════════
    // Возвращает строки отчёта. Чистая функция (Node-тесты).
    function _pdFieldDiff(purpleApi, normalApi) {
        const L = [];
        purpleApi = purpleApi || []; normalApi = normalApi || [];
        if (!purpleApi.length) { L.push('  (пурпурные строки не связаны с API — см. выше)'); return L; }
        const bool = {}, val = {};
        const collect = (row, isP) => {
            for (const k in row) {
                const v = row[k];
                if (typeof v === 'boolean') {
                    if (!bool[k]) bool[k] = { p: 0, pn: 0, n: 0, nn: 0 };
                    bool[k][isP ? 'pn' : 'nn']++;
                    if (v) bool[k][isP ? 'p' : 'n']++;
                } else if (v !== null && v !== undefined && typeof v !== 'object') {
                    if (!val[k]) val[k] = { p: new Set(), n: new Set() };
                    (isP ? val[k].p : val[k].n).add(_pdOperVal(v));
                }
            }
        };
        purpleApi.forEach(r => collect(r, true));
        normalApi.forEach(r => collect(r, false));
        const boolEnt = Object.entries(bool).filter(([k, s]) => s.p > 0 || s.n > 0)
            .sort((a, b) => (b[1].p / Math.max(1, b[1].pn) - b[1].n / Math.max(1, b[1].nn)) - (a[1].p / Math.max(1, a[1].pn) - a[1].n / Math.max(1, a[1].nn)));
        for (const [k, s] of boolEnt.slice(0, 12)) {
            const pr = s.pn ? Math.round(100 * s.p / s.pn) : 0, nr = s.nn ? Math.round(100 * s.n / s.nn) : 0;
            L.push(`  — ${k}: TRUE у пурпурных ${s.p}/${s.pn} (${pr}%), у обычных ${s.n}/${s.nn} (${nr}%)` + (pr > 60 && nr < 5 ? '  ← КАНДИДАТ-МАРКЁР' : ''));
        }
        const valEnt = Object.entries(val).filter(([k, s]) => {
            const a = [...s.p].filter(x => x !== '⟨скрыто⟩'), b = [...s.n].filter(x => x !== '⟨скрыто⟩');
            return a.length && a.filter(x => !b.includes(x)).length;
        });
        for (const [k, s] of valEnt.slice(0, 8)) {
            L.push(`  — ${k}: пурпурные ${[...s.p].slice(0, 4).join('|') || '⟨скрыто⟩'}, обычные ${[...s.n].slice(0, 4).join('|') || '⟨скрыто⟩'}`);
        }
        if (!boolEnt.length && !valEnt.length) L.push('  (отличающихся полей не найдено)');
        return L;
    }

    // ═══ ЗОНД 1 «dig»: сигнатура записи интервалов + обход памяти ════════
    // Записи round_interval_item_v2 (сырой API) узнаются по «сырым» полям
    // (snake_case). Чистая функция: работает на любом графе объектов.
    // (_PD_SIG объявлен в начале IIFE — см. NB выше.)
    // сколько сигнатурных полей у объекта (мин. порог = «похоже на запись»)
    function _pdIsItemLike(obj) {
        if (!obj || typeof obj !== 'object') return 0;
        let n = 0;
        for (const k of _PD_SIG) if (obj[k] !== undefined) n++;
        return n;
    }
    // Обход графа объектов (DFS, без DOM): ищет массивы записей интервалов.
    // opts: {maxDepth=7, maxNodes=25000, deadlineMs=3000, nowFn=Date.now, skipKeys=Set}
    // Возвращает {found:[{path,count,sample}], nodes, truncated, maxDepthSeen}.
    // Чистая функция (Node-тесты): DOM-узлы узнаются по nodeType/nodeName.
    function _pdWalkState(root, opts) {
        const o = Object.assign({ maxDepth: 7, maxNodes: 25000, deadlineMs: 3000, nowFn: Date.now, skipKeys: null }, opts || {});
        const skipKeys = o.skipKeys instanceof Set ? o.skipKeys : new Set(['location', 'document', 'navigator', 'history', 'performance',
            'crypto', 'localStorage', 'sessionStorage', 'indexedDB', 'caches', 'screen', 'speechSynthesis',
            'visualViewport', 'chrome', 'webkitStorageInfo', 'external', 'statusbar', 'toolbar']);
        const found = [];
        const seenArr = new Set();          // уже найденные массивы (по ссылке)
        const visited = new Set();           // обойдённые объекты (циклы!)
        const stack = [{ val: root, path: 'w', depth: 0 }];
        let nodes = 0, truncated = false, maxDepthSeen = 0;
        const deadline = o.nowFn() + o.deadlineMs;
        const isDom = (v) => v && typeof v === 'object' && typeof v.nodeType === 'number' && typeof v.nodeName === 'string';
        const pathOf = (p, k, i) => (p.length + String(k).length + 6 < 150) ? (p + '.' + k) : (p + '.…');
        while (stack.length) {
            if (nodes >= o.maxNodes || o.nowFn() > deadline) { truncated = true; break; }
            const { val, path, depth } = stack.pop();
            if (depth > maxDepthSeen) maxDepthSeen = depth;
            if (val === null || val === undefined) continue;
            const t = typeof val;
            if (t === 'function' || t === 'string' || t === 'number' || t === 'boolean') continue;
            if (visited.has(val)) continue;           // уже были (и циклы!)
            if (isDom(val)) continue;
            nodes++;
            visited.add(val);
            if (Array.isArray(val)) {
                // массив записей интервалов? проверяем первые 10 элементов
                let q = 0, checked = 0;
                for (const el of val.slice(0, 10)) {
                    checked++;
                    if (_pdIsItemLike(el) >= 2) q++;
                    if (checked >= 10) break;
                }
                const ok = (q >= 3) || (q >= 1 && val.length <= 6);
                if (ok && !seenArr.has(val)) {
                    seenArr.add(val);
                    found.push({ path, count: val.length, sample: val.slice(0, 600) });
                    continue;                 // внутрь массива записей НЕ лезем — бюджет
                }
                if (depth >= o.maxDepth) continue;
                for (let i = 0; i < Math.min(val.length, 2000); i++) {
                    const el = val[i];
                    if (el && typeof el === 'object') stack.push({ val: el, path: pathOf(path, i), depth: depth + 1 });
                }
                continue;
            }
            // одиночная запись (обёрнута не в массив)
            if (_pdIsItemLike(val) >= 3 && !seenArr.has(val)) {
                seenArr.add(val);
                found.push({ path, count: 1, sample: [val] });
            }
            if (depth >= o.maxDepth) continue;
            let keys;
            try { keys = Object.keys(val); } catch (_) { continue; }   // прокси/геттеры
            for (const k of keys) {
                if (skipKeys.has(k) || k.length > 40) continue;
                let v;
                try { v = val[k]; } catch (_) { continue; }           // бросающие геттеры
                if (v && typeof v === 'object') stack.push({ val: v, path: pathOf(path, k), depth: depth + 1 });
            }
        }
        return { found, nodes, truncated, maxDepthSeen };
    }

    // ═══ ЗОНД 2 «bundle»: фрагмент вокруг совпадений (чистая) ═══════════
    // Ищет needle (без учёта регистра) в text; возвращает {pos,before,match,after}
    // со сжатыми пробелами, до opts.max совпадений, ±opts.radius символов.
    function _pdSnippetAround(text, needle, opts) {
        const o = Object.assign({ max: 4, radius: 260 }, opts || {});
        const out = [];
        const t = String(text || '');
        const nl = String(needle || '').toLowerCase();
        if (!t || !nl) return out;
        const flat = t.replace(/\s+/g, ' ');
        const fl = flat.toLowerCase();
        let from = 0;
        while (out.length < o.max) {
            const idx = fl.indexOf(nl, from);
            if (idx < 0) break;
            // если цвету предшествует «#» — включаем его в совпадение
            const hash = idx > 0 && flat[idx - 1] === '#' ? 1 : 0;
            const mStart = idx - hash;
            const a = Math.max(0, mStart - o.radius), b = Math.min(flat.length, mStart + nl.length + hash + o.radius);
            out.push({
                pos: mStart,
                before: (a > 0 ? '…' : '') + flat.slice(a, mStart),
                match: flat.slice(mStart, mStart + nl.length + hash),
                after: flat.slice(mStart + nl.length + hash, b) + (b < flat.length ? '…' : '')
            });
            from = idx + nl.length;
        }
        return out;
    }

    // ═══ СКАН DOM: отпечатки строк ═════════════════════════════════════
    const PURPLE_WORDS = /purp|viol|brak|incident|magenta|orchid|plum|lavender|defect/i;
    function _pdRowCells(tr) {
        let cells = Array.from(tr.children).filter(el => /^(TD|TH)$/.test(el.tagName) || el.getAttribute('role') === 'cell');
        if (!cells.length && tr.getAttribute('role') === 'row') cells = Array.from(tr.children).slice(0, MAXCELLS);
        return cells.slice(0, MAXCELLS);
    }
    // ячейка → список ЦВЕТОВ ТЕКСТА (td + вложенные элементы) и фон/рамка
    function _pdCellColors(td) {
        const textColors = [], bg = [];
        try {
            const cs = getComputedStyle(td);
            bg.push({ prop: 'background-color', c: _pdParseColor(cs.backgroundColor) });
            bg.push({ prop: 'border-left-color', c: _pdParseColor(cs.borderLeftColor) });
            textColors.push({ el: 'td', c: _pdParseColor(cs.color) });
            for (const c of _pdColorsIn(cs.backgroundImage)) bg.push({ prop: 'background-image', c });
            // вложенные элементы ячейки (текст обычно в них) — до 12 штук
            for (const el of td.querySelectorAll('span,b,strong,i,em,a,div,font,mark,u,small,label')) {
                if (textColors.length > 12) break;
                try { textColors.push({ el: el.tagName.toLowerCase(), c: _pdParseColor(getComputedStyle(el).color) }); } catch (_) {}
            }
        } catch (_) {}
        return { textColors, bg };
    }
    function _pdRowInfo(tr, idx, bgCensus, textCensus) {
        const cells = _pdRowCells(tr);
        if (cells.length < 2) return null;
        const text = (tr.textContent || '').trim();
        if (text.length < 4) return null;
        const signals = [], markers = new Set(), purpleCells = [];
        const pushSig = (where, prop, val) => { signals.push({ where, prop, val: String(val).slice(0, 90) }); };
        // — строка: классы/атрибуты/инлайн —
        const rowCls = String(tr.className || '').split(/\s+/).filter(Boolean);
        for (const t of rowCls) {
            markers.add('cls:' + t);
            if (PURPLE_WORDS.test(t)) pushSig('tr.class', 'class', t);
        }
        const rowStyle = tr.getAttribute('style') || '';
        if (rowStyle) {
            for (const p of rowStyle.split(';')) { const n = (p.split(':')[0] || '').trim(); if (n) markers.add('istyle:' + n.toLowerCase()); }
            for (const c of _pdColorsIn(rowStyle)) if (_pdIsViolet(c, 'bg')) pushSig('tr[style]', 'style', _pdHex(c));
            if (PURPLE_WORDS.test(rowStyle)) pushSig('tr[style]', 'style', '⟨слово⟩');
        }
        const rowTitle = tr.getAttribute && tr.getAttribute('title');
        if (rowTitle) {
            markers.add('attr:title');
            if (/брак|инцидент|отмен|замен|fault|incident|брейк/i.test(rowTitle)) pushSig('tr[title]', 'title', rowTitle.slice(0, 80));
        }
        const rowBg = tr.getAttribute && tr.getAttribute('bgcolor');
        if (rowBg) {
            const c = _pdParseColor(rowBg);
            if (c) { markers.add('attr:bgcolor'); if (_pdIsViolet(c, 'bg')) pushSig('tr[bgcolor]', 'bgcolor', _pdHex(c)); }
        }
        // — ячейки —
        cells.forEach((td, ci) => {
            const cls = String(td.className || '').split(/\s+/).filter(Boolean);
            for (const t of cls) { markers.add('cls:' + t); if (PURPLE_WORDS.test(t)) pushSig('td' + ci + '.class', 'class', t); }
            const st = td.getAttribute && td.getAttribute('style');
            if (st) {
                for (const c of _pdColorsIn(st)) if (_pdIsViolet(c, 'bg')) pushSig('td' + ci + '[style]', 'style', _pdHex(c));
                if (PURPLE_WORDS.test(st)) pushSig('td' + ci + '[style]', 'style', '⟨слово⟩');
            }
            // текст-цвета (td + вложенные) + фон/рамка — с переписью
            const { textColors, bg } = _pdCellColors(td);
            for (const t of textColors) {
                if (!t.c || t.c.a === 0) continue;
                const key = _pdHex(t.c);
                textCensus['текст ' + key] = (textCensus['текст ' + key] || 0) + 1;
                if (_pdIsViolet(t.c, 'text')) {
                    pushSig('td' + ci + ' ' + t.el, 'color', key + ' (hue≈' + _pdHue(t.c) + ')');
                    markers.add('tcolor:' + key);
                    const tval = (td.textContent || '').trim().match(/\d{1,2}:\d{2}/);
                    purpleCells.push({ ci, time: tval ? tval[0] : (td.textContent || '').trim().slice(0, 12), el: t.el, hex: key });
                }
            }
            for (const b of bg) {
                if (!b.c || b.c.a === 0) continue;
                const key = _pdHex(b.c);
                bgCensus['фон ' + key] = (bgCensus['фон ' + key] || 0) + 1;
                if (_pdIsViolet(b.c, 'bg')) { pushSig('td' + ci, b.prop, key + ' (hue≈' + _pdHue(b.c) + ')'); markers.add('bg:' + key); }
                else markers.add('bgc:' + key);
            }
            for (const tag of td.querySelectorAll('svg,img,mark')) markers.add('icon:' + tag.tagName.toLowerCase());
            try { if ((getComputedStyle(td).textDecorationLine || '').indexOf('line-through') >= 0) markers.add('deco:line-through'); } catch (_) {}
        });
        return {
            idx, signals, markers, purpleCells, tokens: _pdRowTokens(text),
            cellCount: cells.length,
            violet: signals.length > 0
        };
    }
    function _pdScanDom() {
        const rows = [], bgCensus = {}, textCensus = {};
        let n = 0;
        for (const tr of document.querySelectorAll('tr, [role="row"]')) {
            if (rows.length >= MAXROWS) break;
            const info = _pdRowInfo(tr, n++, bgCensus, textCensus);
            if (info) rows.push(info);
        }
        return { rows, bgCensus, textCensus };
    }

    // ═══ CSS-правила для классов-кандидатов ═════════════════════════════
    function _pdCssRulesFor(classTokens) {
        const out = []; let sheets = 0, skipped = 0, rules = 0;
        const walk = (ruleList) => {
            for (const r of ruleList) {
                if (r.cssRules && r.cssRules.length) { try { walk(r.cssRules); } catch (_) {} continue; }
                const sel = r.selectorText || '';
                if (!sel) continue;
                rules++;
                if (classTokens.some(t => sel.indexOf('.' + t) >= 0)) {
                    const css = (r.style && r.style.cssText) || '';
                    if (/color|background|border/i.test(css)) out.push({ sel: sel.slice(0, 120), css: css.slice(0, 220) });
                }
            }
        };
        for (const sh of (document.styleSheets || [])) {
            sheets++;
            let rl; try { rl = sh.cssRules; } catch (_) { skipped++; continue; }
            if (rl) { try { walk(rl); } catch (_) {} }
            if (out.length > 12) break;
        }
        return { rules: out.slice(0, 12), sheets, skipped, scanned: rules };
    }
    // правила с конкретным hex-цветом (для зонда bundle: #aa00ff в CSSOM)
    function _pdCssRulesWithHex(hex) {
        const out = [];
        const walk = (ruleList) => {
            for (const r of ruleList) {
                if (r.cssRules && r.cssRules.length) { try { walk(r.cssRules); } catch (_) {} continue; }
                const sel = r.selectorText || '';
                const css = (r.style && r.style.cssText) || '';
                if (sel && css.toLowerCase().indexOf(hex) >= 0) out.push({ sel: sel.slice(0, 120), css: css.slice(0, 220) });
            }
        };
        for (const sh of (document.styleSheets || [])) {
            let rl; try { rl = sh.cssRules; } catch (_) { continue; }
            if (rl) { try { walk(rl); } catch (_) {} }
            if (out.length > 12) break;
        }
        return out.slice(0, 12);
    }

    // ═══ ГЛАВНЫЙ ОТЧЁТ (v2 — сохранён) ═══════════════════════════════════
    function _pdReport() {
        const { rows, bgCensus, textCensus } = _pdScanDom();
        const purple = rows.filter(r => r.violet), normal = rows.filter(r => !r.violet);
        const L = [];
        L.push('ПУРПУР-РАЗВЕДКА v3: как портал ЗАПИСЫВАЕТ фиолетовое в таблице интервалов');
        L.push(`строк: ${rows.length} · пурпурных: ${purple.length} · обычных: ${normal.length} · API-ответов поймано: ${ST.apiSeen} (строк в последнем: ${ST.api.length})`);
        if (!purple.length) {
            L.push('⚠️ пурпурных строк НЕ видно: ПРОКРУТИТЕ таблицу к фиолетовым времени/номеру и вызовите __atPurpleDom.now()');
            L.push('   (v3 проверяет и ЦВЕТ ТЕКСТА ячеек — если и сейчас пусто, смотрите перепись цветов ниже)');
        }
        const topBG = Object.entries(bgCensus).sort((a, b) => b[1] - a[1]).slice(0, 14)
            .map(([k, n]) => `${k}×${n}`).join(', ');
        const topTX = Object.entries(textCensus).sort((a, b) => b[1] - a[1]).slice(0, 14)
            .map(([k, n]) => `${k}×${n}`).join(', ');
        L.push('перепись ЦВЕТОВ страницы (сколько раз встретился):');
        L.push('  фон/рамки : ' + (topBG || '—'));
        L.push('  текст      : ' + (topTX || '—'));
        // сигналы + пурпурные ячейки
        for (const r of purple.slice(0, 12)) {
            const t = [...r.tokens].filter(t => /:/.test(t)).slice(0, 3).join(' ');
            const ex = [...r.tokens].filter(t => /^\d{2,3}$/.test(t)).slice(0, 2).join('/');
            L.push(`🟣 строка #${r.idx} (время ${t || '—'}${ex ? ' · вых./мрш ' + ex : ''}, ячеек ${r.cellCount}):`);
            if (r.purpleCells.length) L.push('     пурпурные ячейки: ' + r.purpleCells.map(c => `столб.${c.ci} «${c.time}» (${c.el} ${c.hex})`).slice(0, 6).join(' · '));
            for (const s of r.signals.slice(0, 6)) L.push(`     ${s.where} → ${s.prop}: ${s.val}`);
        }
        // DIFF маркеров
        if (purple.length && normal.length) {
            const stat = {};
            for (const r of purple) for (const m of r.markers) { (stat[m] = stat[m] || { p: 0, n: 0 }); stat[m].p++; }
            for (const r of normal) for (const m of r.markers) { (stat[m] = stat[m] || { p: 0, n: 0 }); stat[m].n++; }
            const need = Math.max(1, Math.ceil(purple.length * 0.6));
            const cand = Object.entries(stat).filter(([m, s]) => s.p >= need && s.n <= Math.ceil(normal.length * 0.05));
            const uniq = Object.entries(stat).filter(([m, s]) => s.p > 0 && s.n === 0);
            L.push('DIFF «у пурпурных есть, у обычных нет» — это и есть запись фиолетового:');
            L.push(cand.length ? cand.slice(0, 15).map(([m, s]) => `  ✓ ${m} (${s.p}/${purple.length} пурпур., ${s.n}/${normal.length} обычных)`).join('\n')
                : '  (уверенных маркёров нет — смотрите уникальные ниже и html())');
            if (!cand.length && uniq.length) L.push(uniq.slice(0, 15).map(([m, s]) => `  · ${m} (${s.p} пурпур., 0 обычных)`).join('\n'));
            const clsT = cand.concat(uniq).map(([m]) => m.replace(/^cls:/, '')).filter(m => !m.includes(':') || m.startsWith('cls')).map(x => x.startsWith('cls:') ? x.slice(5) : x);
            if (clsT.length) {
                const css = _pdCssRulesFor([...new Set(clsT)].slice(0, 6));
                if (css.rules.length) {
                    L.push(`CSS-правила страницы для этих классов (${css.sheets} листов, пропущено ${css.skipped}, правил ${css.scanned}):`);
                    for (const r of css.rules) L.push(`  ${r.sel} { ${r.css} }`);
                }
            }
        }
        // связь с API + полевой DIFF
        if (ST.api.length && purple.length) {
            const apiTok = ST.api.map(r => _pdApiTokens(r));
            const match = (r) => {
                let best = -1, bs = 0;
                apiTok.forEach((t, i) => { let sc = 0; for (const k of r.tokens) if (t.has(k)) sc++; if (sc > bs) { bs = sc; best = i; } });
                return bs >= 2 ? best : -1;
            };
            const pApi = [], nApi = [];
            for (const r of purple) { const i = match(r); if (i >= 0) pApi.push(ST.api[i]); }
            for (const r of normal) { const i = match(r); if (i >= 0 && nApi.length < 400) nApi.push(ST.api[i]); }
            L.push(`поля ДАННЫХ (перехват API): пурпурных связано ${pApi.length}, обычных ${nApi.length}:`);
            if (pApi.length) L.push(..._pdFieldDiff(pApi, nApi));
        } else if (!ST.api.length) {
            L.push(`API ещё не пойман → лучше ЗОНДЫ v3: __atPurpleDom.dig() (память, без перезагрузки) или __atPurpleDom.bundle() (код портала)`);
        }
        const textS = L.join('\n');
        ST.lastText = textS;
        console.log('%c[atPurpleDom ' + V + ']\n' + textS + '\n\nзонды v3: __atPurpleDom.dig() — поле маркёра в памяти · __atPurpleDom.bundle() — условие покраски в коде\nкоманды v2: __atPurpleDom.html() — HTML строк · __atPurpleDom.watch()/.stop() — поймать момент покраски · __atPurpleDom.save()',
            'font-family:monospace;font-size:12px;color:#c084fc');
        return textS;
    }

    // ═══ HTML пурпурных строк (текст замаскирован) ══════════════════════
    function _pdHtml(which) {
        const rows = Array.from(document.querySelectorAll('tr, [role="row"]')).filter(tr => {
            const c = _pdRowCells(tr); return c.length >= 2 && (tr.textContent || '').trim().length >= 4;
        });
        const pick = [];
        if (which === 'first') { pick.push(rows[0]); }
        else {
            rows.forEach((tr) => {
                let vio = false;
                for (const td of _pdRowCells(tr)) {
                    const { textColors, bg } = _pdCellColors(td);
                    for (const t of textColors) if (t.c && _pdIsViolet(t.c, 'text')) { vio = true; break; }
                    if (vio) break;
                    for (const b of bg) if (b.c && _pdIsViolet(b.c, 'bg')) { vio = true; break; }
                    if (vio) break;
                    if (PURPLE_WORDS.test(String(td.className || '')) || PURPLE_WORDS.test(String(tr.className || ''))) { vio = true; break; }
                }
                if (vio) pick.push(tr);
            });
        }
        const out = [];
        for (const tr of pick.slice(0, 5)) {
            const cl = tr.cloneNode(true);
            for (const node of cl.querySelectorAll('*')) {
                if (node.textContent && node.children.length === 0) {
                    const s = node.textContent;
                    node.textContent = s.replace(/[^\d\s:./-]+/g, '…').replace(/\s*\d{1,2}:\d{2}\s*/g, m => ' ' + m.trim() + ' ');
                }
            }
            out.push('<!-- ' + (tr.parentNode ? (tr.parentNode.tagName || '') : '') + ' → ' + String(tr.className).slice(0, 60) + ' -->\n' + cl.outerHTML.slice(0, 1600));
        }
        console.log('%c[atPurpleDom html]\n' + (out.join('\n\n———\n\n') || 'пурпурных строк не найдено — попробуйте __atPurpleDom.html("first") для обычной строки-образца'),
            'font-family:monospace;font-size:11px;color:#c084fc');
        return out.length;
    }

    // ═══ WATCH: поймать момент покраски ═════════════════════════════════
    function _pdWatch() {
        if (ST.watch) { console.log('[atPurpleDom] наблюдение уже идёт — смените дату/фильтр в таблице, затем __atPurpleDom.stop()'); return 'ok'; }
        ST.watchEvents = [];
        const isRowish = (t) => t && t.tagName && (/^(TR|TD|TH|TABLE|SPAN|DIV)$/.test(t.tagName) || /row|cell|grid/i.test(String(t.getAttribute && t.getAttribute('role') || '')));
        const inter = (t) => {
            try { return !!(t.closest && t.closest('tr,[role="row"]')); } catch (_) { return false; }
        };
        ST.watch = new MutationObserver(muts => {
            for (const m of muts) {
                if (ST.watchEvents.length > 2000) return;
                if (m.type === 'attributes') {
                    const t = m.target;
                    const val = String(m.oldValue || '') + String(t.getAttribute && t.getAttribute(m.attributeName) || '');
                    if (!isRowish(t) && !inter(t)) continue;
                    if (!(/#[0-9a-fA-F]{3,6}|rgba?\(|style|class/i.test(val))) continue;
                    ST.watchEvents.push({ t: Date.now(), kind: 'attr:' + m.attributeName, tag: t.tagName, cls: String(t.className || '').slice(0, 90), old: String(m.oldValue || '').slice(0, 110), new: String(t.getAttribute && t.getAttribute(m.attributeName) || '').slice(0, 110) });
                } else {
                    for (const nd of (m.addedNodes || [])) {
                        if (!nd.querySelectorAll) continue;
                        const trs = /^(TR)$/.test(nd.tagName || '') ? [nd] : Array.from(nd.querySelectorAll('tr,[role="row"]'));
                        if (!trs.length) continue;
                        let vio = false, tok = '';
                        for (const tr of trs.slice(0, 5)) {
                            tok += ' ' + [..._pdRowTokens(tr.textContent)].filter(x => /:/.test(x)).slice(0, 2).join(' ');
                            for (const td of _pdRowCells(tr)) {
                                const { textColors, bg } = _pdCellColors(td);
                                for (const t of textColors) if (t.c && _pdIsViolet(t.c, 'text')) { vio = true; break; }
                                if (vio) break;
                                for (const b of bg) if (b.c && _pdIsViolet(b.c, 'bg')) { vio = true; break; }
                                if (vio) break;
                                if (PURPLE_WORDS.test(String(td.className || ''))) { vio = true; break; }
                            }
                            if (vio) break;
                        }
                        ST.watchEvents.push({ t: Date.now(), kind: 'addRow', tag: m.target.tagName, vio, tok: tok.slice(0, 60) });
                    }
                }
            }
        });
        ST.watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style', 'bgcolor', 'title', 'color'] });
        console.log('%c[atPurpleDom] наблюдение ЗАПУЩЕНО. Теперь смените дату/фильтр в таблице интервалов (или обновите её) — скрипт запомнит, ЧТО изменилось у строк в момент покраски, и поймает ответы API. Затем: __atPurpleDom.stop()',
            'font-family:monospace;font-size:12px;color:#c084fc');
        return 'ok';
    }
    function _pdWatchStop() {
        if (!ST.watch) { console.log('[atPurpleDom] наблюдение не запущено'); return 'ok'; }
        ST.watch.disconnect(); ST.watch = null;
        const ev = ST.watchEvents.slice(-40);
        const L = ['наблюдение: последние ' + ev.length + ' событий (из ' + ST.watchEvents.length + '):'];
        for (const e of ev) {
            if (e.kind === 'addRow') L.push(`  +строка ${e.vio ? '🟣 ПУРПУРНАЯ' : '(обычная)'} ${e.tok}`);
            else L.push(`  ${e.tag}.${e.kind}: «${e.old}» → «${e.new}» ${e.cls ? '[' + e.cls + ']' : ''}`);
        }
        console.log('%c[atPurpleDom stop]\n' + L.join('\n'), 'font-family:monospace;font-size:11px;color:#c084fc');
        return 'ok';
    }

    // ═══ перехват API (URL с «interval») ════════════════════════════════
    function _pdSwallow(rows) {
        if (!Array.isArray(rows) || !rows.length) return;
        ST.api = rows.slice(0, MAXROWS); ST.apiSeen++;
        console.log(`[atPurpleDom] поймал данные интервалов: ${rows.length} строк (ответ #${ST.apiSeen}) — через 1.5с перепечатаю отчёт`);
        setTimeout(() => { try { _pdReport(); } catch (e) { console.log('[atPurpleDom] scan: ' + e.message); } }, 1500);
    }
    function _pdHook() {
        try {
            ST.hookF = window.fetch;
            window.fetch = function () {
                const p = ST.hookF.apply(this, arguments);
                try {
                    const url = String(arguments[0] || '');
                    if (/interval/i.test(url)) {
                        p.then(r => r.clone().text().then(t => { try { const j = JSON.parse(t); if (Array.isArray(j)) _pdSwallow(j); } catch (_) {} })).catch(() => {});
                    }
                } catch (_) {}
                return p;
            };
        } catch (_) {}
        try {
            const os = XMLHttpRequest.prototype.send, oo = XMLHttpRequest.prototype.open;
            ST.hookS = os; ST.hookO = oo;
            XMLHttpRequest.prototype.send = function (b) {
                try {
                    if (/interval/i.test(String(this._atPD || ''))) {
                        this.addEventListener('load', () => { try { const j = JSON.parse(this.responseText); if (Array.isArray(j)) _pdSwallow(j); } catch (_) {} });
                    }
                } catch (_) {}
                return os.apply(this, arguments);
            };
            XMLHttpRequest.prototype.open = function (m, u) { this._atPD = u; return oo.apply(this, arguments); };
        } catch (_) {}
    }

    // ═══ ЗОНД 1 «dig» — РАСКОПКИ ПАМЯТИ СТРАНИЦЫ (v3) ═══════════════════
    // Обходит объекты window (DOM пропускается), находит массивы записей
    // интервалов по сигнатуре полей, связывает с пурпурными строками по
    // времени/выходу и печатает поля маркёра. opts (не обязательно):
    // {maxNodes, deadlineMs, maxDepth} — «глубже», если не нашлось.
    function _pdDig(opts) {
        const L = [];
        L.push('ЗОНД 1 «dig» — РАСКОПКИ ПАМЯТИ: ищу записи интервалов в объектах страницы…');
        const { rows } = _pdScanDom();
        const purple = rows.filter(r => r.violet);
        const normal = rows.filter(r => !r.violet);
        if (!purple.length) {
            L.push('⚠️ пурпурной строки НЕ видно: ПРОКРУТИТЕ таблицу к фиолетовому времени, вызовите __atPurpleDom.now() (убедитесь: пурпурных ≥1) и повторите __atPurpleDom.dig()');
        }
        const o = Object.assign({ maxNodes: 25000, deadlineMs: 3000, maxDepth: 7 }, opts || {});
        const t0 = Date.now();
        const walk = _pdWalkState(window, o);
        L.push(`обошёл ${walk.nodes} узлов (глубина ≤${walk.maxDepthSeen}) за ${Date.now() - t0} мс${walk.truncated ? ' — СТОП по лимиту: повторы мелкие, можно __atPurpleDom.dig({maxNodes:60000, deadlineMs:8000})' : ''}`);
        if (!walk.found.length) {
            L.push('❌ массивов записей интервалов в памяти НЕ найдено — данные выгружены? Тогда: __atPurpleDom.watch() → смените дату/фильтр в таблице → __atPurpleDom.stop() (ловит ответы API)');
            const text = L.join('\n');
            ST.dig = { when: new Date().toISOString(), text };
            console.log('%c[atPurpleDom dig]\n' + text, 'font-family:monospace;font-size:12px;color:#c084fc');
            return text;
        }
        L.push(`нашёл ${walk.found.length} мест(о) с записями интервалов:`);
        for (const f of walk.found.slice(0, 10)) L.push(`  · ${f.path} — строк: ${f.count}`);
        // собираем все записи в один пул
        const items = [];
        for (const f of walk.found) items.push(...f.sample);
        // связка строк ↔ записи (по времени/выходу, score ≥2)
        const link = (rowTokens) => {
            let best = -1, bs = 0;
            items.forEach((it, i) => {
                const t = _pdApiTokens(it);
                let sc = 0;
                for (const k of rowTokens) if (t.has(k)) sc++;
                if (sc > bs) { bs = sc; best = i; }
            });
            return bs >= 2 ? best : -1;
        };
        const pApi = [], nApi = [];
        for (const r of purple) {
            const i = link(r.tokens);
            if (i >= 0) pApi.push(items[i]);
            else L.push(`  ⚠️ строка #${r.idx} не связалась с записью — время/выход в DOM и данных расходятся (виртуальная сетка?)`);
        }
        for (const r of normal) { const i = link(r.tokens); if (i >= 0 && nApi.length < 300) nApi.push(items[i]); }
        L.push(`связка по времени/выходу: пурпурных ${pApi.length}, обычных ${nApi.length} (из ${items.length} записей)`);
        // все поля первой пурпурной записи
        if (pApi.length) {
            const it = pApi[0];
            L.push('🟣 ЗАПИСЬ пурпурной строки — все поля (операционные значения; слова/ФИО → ⟨скрыто⟩):');
            for (const k of Object.keys(it)) L.push(`    ${k} = ${_pdOperVal(it[k])}`);
            const CAND = ['current_oper_round', 'current_is_incident', 'arrival_is_incident', 'is_credited_round',
                'current_manual_fill', 'arrival_manual_fill', 'is_defect', 'is_brak', 'brak', 'defect'];
            const hits = [];
            for (const c of CAND) if (it[c] !== undefined) hits.push(`    ${c} = ${_pdOperVal(it[c])}${it[c] === true ? '  ← ВКЛЮЧЁН у пурпурной' : ''}`);
            if (hits.length) { L.push('кандидаты-маркёры (что обычно и красит пурпуром):'); L.push(...hits); }
        } else if (purple.length) {
            L.push('⚠️ связки нет — гляньте список путей выше: возможно, записи лежат в другом виде; поможет __atPurpleDom.html() + перезагрузка данных (__atPurpleDom.watch())');
        }
        // DIFF полей
        if (pApi.length) {
            L.push('DIFF полей (пурпур ↔ обычные) — поле, которое есть/true только у пурпурных, и есть маркёр:');
            L.push(..._pdFieldDiff(pApi, nApi));
            L.push('👉 если сверху current_oper_round = TRUE у пурпурных и FALSE у обычных — маркёр ПОДТВЕРЖДЁН (ревизия 7.62 уже видит эти строки: IsDefect).');
            L.push('   Если маркёр другой — пришлите этот вывод целиком, правило ревизии поправлю.');
        }
        const text = L.join('\n');
        ST.dig = { when: new Date().toISOString(), found: walk.found.map(f => ({ path: f.path, count: f.count })), text };
        console.log('%c[atPurpleDom dig]\n' + text, 'font-family:monospace;font-size:12px;color:#c084fc');
        return text;
    }

    // ═══ ЗОНД 2 «bundle» — УСЛОВИЕ ПОКРАСКИ В КОДЕ ПОРТАЛА (v3) ═════════
    // Скачивает СВОИ скрипты/стили (same-origin) и ищет «aa00ff»: фрагмент
    // кода вокруг совпадения показывает, КАКОЕ УСЛОВИЕ красит время пурпуром.
    async function _pdBundle() {
        const L = [];
        L.push(`ЗОНД 2 «bundle» — ищу «${PURPLE_HEX}» в коде/стилях страницы (same-origin)…`);
        // 1) инлайн <style> + CSSOM-правила
        for (const st of document.querySelectorAll('style')) {
            const sn = _pdSnippetAround(st.textContent || '', PURPLE_HEX, { max: 3, radius: 200 });
            if (sn.length) {
                L.push(`✓ инлайн <style> — ${sn.length} совпад.:`);
                for (const s of sn) L.push(`  ${s.before}[${s.match}]${s.after}`);
            }
        }
        const cssHits = _pdCssRulesWithHex(PURPLE_HEX);
        if (cssHits.length) {
            L.push(`✓ CSS-правила страницы с #${PURPLE_HEX}:`);
            for (const r of cssHits) L.push(`  ${r.sel} { ${r.css} }`);
        }
        // 2) свои файлы (same-origin): скрипты + стили
        const urls = [];
        const seen = new Set();
        for (const el of document.querySelectorAll('script[src], link[rel="stylesheet"][href]')) {
            const u = el.src || el.href;
            if (!u || seen.has(u)) continue;
            seen.add(u);
            try { if (new URL(u, location.href).origin === location.origin) urls.push(u); } catch (_) {}
        }
        L.push(`файлов своих (same-origin): ${urls.length} — читаю по очереди (это код фронтенда, не данные)…`);
        let hitFiles = 0, read = 0;
        for (const u of urls.slice(0, 40)) {
            try {
                const r = await fetch(u);
                if (!r.ok) continue;
                const t = await r.text();
                read++;
                const sn = _pdSnippetAround(t, PURPLE_HEX, { max: 3, radius: 260 });
                if (sn.length) {
                    hitFiles++;
                    const name = String(u).split(/[\/?#]/).filter(Boolean).pop() || '(имя?)';
                    L.push(`✓ ${name} — ${sn.length} совпад.:`);
                    for (const s of sn) L.push(`  ${s.before}[${s.match}]${s.after}`);
                }
            } catch (_) {}
        }
        L.push(`прочитано ${read} файлов, с «${PURPLE_HEX}» — ${hitFiles}`);
        if (!hitFiles && !cssHits.length) {
            L.push(`❌ «${PURPLE_HEX}» в коде НЕ найден (цвет приходит из данных? из темы?). Тогда главное — зонд dig():`);
            L.push('   если у пурпурной записи есть поле с цветом/флагом — оно и есть маркёр. Также помогает __atPurpleDom.watch() + смена даты/фильтра.');
        } else {
            L.push('👉 в коде видно, какое УСЛОВИЕ ставит #' + PURPLE_HEX + ' — имя поля из условия и есть маркёр пурпура.');
        }
        const text = L.join('\n');
        ST.bundle = { when: new Date().toISOString(), text };
        console.log('%c[atPurpleDom bundle]\n' + text, 'font-family:monospace;font-size:12px;color:#c084fc');
        return text;
    }

    // ═══ API оператора ═══════════════════════════════════════════════════
    window.__atPurpleDom = {
        now: _pdReport,
        html: _pdHtml,
        watch: _pdWatch,
        stop: _pdWatchStop,
        dig: _pdDig,
        bundle: _pdBundle,
        help() {
            console.log(`[atPurpleDom] ${V}
  __atPurpleDom.now()          — отчёт по DOM (ПРОКРУТИТЕ таблицу к фиолетовому!)
  __atPurpleDom.dig()          — ⭐ ЗОНД 1: записи интервалов в ПАМЯТИ страницы:
                                 поля пурпурной записи + DIFF с обычными (маркёр!)
                                 __atPurpleDom.dig({maxNodes:60000, deadlineMs:8000}) — глубже
  __atPurpleDom.bundle()       — ⭐ ЗОНД 2: свой код/стили портала, поиск «aa00ff»:
                                 фрагмент условия, которое красит время пурпуром
  __atPurpleDom.html()         — HTML пурпурных строк (текст ячеек замаскирован)
  __atPurpleDom.html('first')  — HTML первой строки (образец обычной)
  __atPurpleDom.watch()        — следить за покраской: затем смените дату/фильтр
  __atPurpleDom.stop()         — остановить и показать, что изменилось
  __atPurpleDom.save()         — отчёт в файл (json, без конф.данных)`);
            return 'ok';
        },
        save() {
            const blob = new Blob([JSON.stringify({
                tool: V, when: new Date().toISOString(), text: ST.lastText,
                apiSeen: ST.apiSeen, watchEvents: ST.watchEvents.slice(-200),
                dig: ST.dig, bundle: ST.bundle
            }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'at_purple_dom_' + Date.now() + '.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            return 'сохранено (в файле только операционные данные: цвета, классы, времена, поля-значения, фрагменты кода вокруг цвета)';
        }
    };
    _pdHook();
    try { _pdReport(); } catch (e) { console.log('[atPurpleDom] стартовый отчёт: ' + e.message); }
    console.log('%c[atPurpleDom] ' + V + ' — готов. ⚠️ Команды вводите ЦЕЛИКОМ, с «__atPurpleDom» в начале (не «.dig()» и не «dig()»): 1) __atPurpleDom.now() — пурпурных должно быть ≥1 · 2) __atPurpleDom.dig() — поле маркёра в памяти · 3) __atPurpleDom.bundle() — условие покраски в коде. Справка: __atPurpleDom.help()',
        'font-family:monospace;font-size:12px;color:#c084fc');
})();
