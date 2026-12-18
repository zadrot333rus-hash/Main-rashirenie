/* braki_purple_dom_spy_v2.js — «разведчик пурпура №2: DOM-разбор» для
 * КОНСОЛИ РАЗРАБОТЧИКА (портал, страница с ТАБЛИЦЕЙ ИНТЕРВАЛОВ — той,
 * где браки во время рейса помечаются ФИОЛЕТОВЫМ).
 *
 * v2 (25.11.2026, вечером — по скриншоту оператора): фиолетовым у портала
 * покрашен НЕ ФОН строки, а ТЕКСТ — номер маршрута (например 708) и
 * отдельные ячейки времени (например 16:32), фон при этом кремовый.
 * Пурпур ≈ #8B008B. Поэтому v1 (смотрел на background-color ячеек) нашёл
 * 0 строк. v2 проверяет ЦВЕТ ТЕКСТА каждой ячейки И каждого вложенного
 * элемента (span/b/div/…), фон и рамки — как дополнительный сигнал,
 * печатает ПОЛНУЮ перепись цветов страницы (фон + текст) и явно
 * перечисляет пурпурные ячейки: столбец, время, hex.
 *
 * ЧТО ДЕЛАЕТ:
 *   • снимает отпечаток каждой строки: классы, атрибуты (title/bgcolor/
 *     color/data-*), инлайн-стили, вычисленные цвета — фон ячейки, рамка,
 *     и ЦВЕТ ТЕКСТА ячейки и всех её вложенных элементов;
 *   • находит ПУРПУРНЫЕ ячейки (фиолетовый текст или фон/рамка) и строки;
 *   • DIFF: какие маркеры есть у пурпурных строк и НЕТ у обычных;
 *   • находит в CSS страницы правила классов-кандидатов (color/background);
 *   • ловит ответы API интервалов (URL с «interval») и показывает, какие
 *     ПОЛЯ ДАННЫХ отличаются у пурпурных строк от обычных (связка по
 *     времени/выходу);
 *   • watch():MutationObserver — ловит сам МОМЕНТ покраски: что именно
 *     изменилось у строки («было → стало»).
 *
 * КАК ПОЛЬЗОВАТЬСЯ:
 *   1. Откройте таблицу интервалов и ПРОКРУТИТЕ так, чтобы фиолетовые
 *      время/номер были ВИДНЫ на экране (сетка виртуальная — видимое и
 *      сканируется).
 *   2. F12 → Console → вставьте скрипт целиком → Enter: отчёт сразу.
 *      Ещё раз: __atPurpleDom.now().
 *   3. Чтобы поймать и ДАННЫЕ: при вставленном скрипте смените дату/фильтр
 *      таблицы (перезагрузка) — отчёт перепечатается с полевым DIFF.
 *   4. Момент покраски: __atPurpleDom.watch() → смена даты/фильтра →
 *      __atPurpleDom.stop().
 *   5. HTML пурпурных строк (текст замаскирован — останутся времена и
 *      номера): __atPurpleDom.html().
 *   6. Отчёт в файл: __atPurpleDom.save().
 *
 * ПРИВАТНОСТЬ (правило оператора): в консоль и файл попадают ТОЛЬКО
 * операционные данные: цвета (hex), имена классов/атрибутов, CSS-правила,
 * времена и номера выходов, имена полей API и их операционные значения
 * (времена/числа/логические). НЕ попадают: текст ячеек (ФИО/№ ТС — в html()
 * заменён на «…»), значения-слова из данных (кроме латинских кодов),
 * URL, куки, заголовки. Полные ответы остаются только в памяти вкладки.
 */
(function () {
    'use strict';

    // ── Node-режим (юнит-тесты): экспорт чистых функций (объявлены ниже — hoisting) ──
    if (typeof window === 'undefined') {
        if (typeof module !== 'undefined' && module.exports) {
            module.exports = { parseColor: _pdParseColor, rgb2hsl: _pdRGB2HSL, isViolet: _pdIsViolet, hex: _pdHex, rowTokens: _pdRowTokens, apiTokens: _pdApiTokens, operVal: _pdOperVal, fieldDiff: _pdFieldDiff, colorsIn: _pdColorsIn };
        }
        return; // в Node браузерный код не нужен
    }
    if (window.__atPurpleDom) { console.log('[atPurpleDom] уже запущен — __atPurpleDom.now()'); return; }

    const V = 'braki_purple_dom_spy v2 (25.11.2026)';
    const ST = { api: [], apiSeen: 0, watch: null, watchEvents: [], lastText: '', hookF: null, hookS: null, hookO: null };
    const MAXROWS = 4000;      // строк DOM максимум
    const MAXCELLS = 24;       // ячеек на строку максимум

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
            L.push(`  — ${k}: пурпурные ${[...s.p].slice(0, 4).join('|')||'⟨скрыто⟩'}, обычные ${[...s.n].slice(0, 4).join('|')||'⟨скрыто⟩'}`);
        }
        if (!boolEnt.length && !valEnt.length) L.push('  (отличающихся полей не найдено)');
        return L;
    }

    // ═══ СКАН DOM: отпечатки строк ═══════════════════════════════════════
    const PURPLE_WORDS = /purp|viol|brak|incident|magenta|orchid|plum|lavender/i;
    function _pdRowCells(tr) {
        let cells = Array.from(tr.children).filter(el => /^(TD|TH)$/.test(el.tagName) || el.getAttribute('role') === 'cell');
        if (!cells.length && tr.getAttribute('role') === 'row') cells = Array.from(tr.children).slice(0, MAXCELLS);
        return cells.slice(0, MAXCELLS);
    }
    // ⭐ v2: ячейка → список ЦВЕТОВ ТЕКСТА (td + вложенные элементы) и фон/рамка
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
            // ⭐ v2: текст-цвета (td + вложенные) + фон/рамка — с переписью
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

    // ═══ ГЛАВНЫЙ ОТЧЁТ ══════════════════════════════════════════════════
    function _pdReport() {
        const { rows, bgCensus, textCensus } = _pdScanDom();
        const purple = rows.filter(r => r.violet), normal = rows.filter(r => !r.violet);
        const L = [];
        L.push('ПУРПУР-РАЗВЕДКА v2: как портал ЗАПИСЫВАЕТ фиолетовое в таблице интервалов');
        L.push(`строк: ${rows.length} · пурпурных: ${purple.length} · обычных: ${normal.length} · API-ответов поймано: ${ST.apiSeen} (строк в последнем: ${ST.api.length})`);
        if (!purple.length) {
            L.push('⚠️ пурпурных строк НЕ видно: ПРОКРУТИТЕ таблицу к фиолетовым времени/номеру и вызовите __atPurpleDom.now()');
            L.push('   (v2 проверяет и ЦВЕТ ТЕКСТА ячеек — если и сейчас пусто, смотрите перепись цветов ниже)');
        }
        // ⭐ v2: ПОЛНАЯ перепись цветов страницы — всегда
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
            L.push(`поля ДАННЫХ (шаг 2): пурпурных связано ${pApi.length}, обычных ${nApi.length}:`);
            if (pApi.length) L.push(..._pdFieldDiff(pApi, nApi));
        } else if (!ST.api.length) {
            L.push('API ещё не пойман: при вставленном скрипте СМЕНИТЕ дату/фильтр в таблице (перезагрузка) — увидим и данные');
        }
        const textS = L.join('\n');
        ST.lastText = textS;
        console.log('%c[atPurpleDom ' + V + ']\n' + textS + '\n\nкоманды: __atPurpleDom.html() — HTML строк · .watch()/.stop() — поймать момент покраски · .save()',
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
        console.log('%c[atPurpleDom] наблюдение ЗАПУЩЕНО. Теперь смените дату/фильтр в таблице интервалов (или обновите её) — скрипт запомнит, ЧТО изменилось у строк в момент покраски. Затем: __atPurpleDom.stop()',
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

    // ═══ перехват API (v2: любой URL с «interval») ══════════════════════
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

    // ═══ API оператора ══════════════════════════════════════════════════
    window.__atPurpleDom = {
        now: _pdReport,
        html: _pdHtml,
        watch: _pdWatch,
        stop: _pdWatchStop,
        help() {
            console.log(`[atPurpleDom] ${V}
  __atPurpleDom.now()          — отчёт прямо сейчас (ПРОКРУТИТЕ таблицу к фиолетовому!)
  __atPurpleDom.html()         — HTML пурпурных строк (текст ячеек замаскирован)
  __atPurpleDom.html('first')  — HTML первой строки (образец обычной)
  __atPurpleDom.watch()        — следить за покраской: затем смените дату/фильтр
  __atPurpleDom.stop()         — остановить и показать, что изменилось
  __atPurpleDom.save()         — отчёт в файл (json, без конф.данных)`);
            return 'ok';
        },
        save() {
            const blob = new Blob([JSON.stringify({ tool: V, when: new Date().toISOString(), text: ST.lastText, apiSeen: ST.apiSeen, watchEvents: ST.watchEvents.slice(-200) }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'at_purple_dom_' + Date.now() + '.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            return 'сохранено (в файле только операционные данные: цвета, классы, времена, счётчики)';
        }
    };
    _pdHook();
    _pdReport();
    console.log('%c[atPurpleDom] ' + V + ' — готов. Фиолетовые время/номер должны быть ВИДНЫ на экране (прокрутите и вызовите __atPurpleDom.now()). Справка: __atPurpleDom.help()',
        'font-family:monospace;font-size:12px;color:#c084fc');
})();
