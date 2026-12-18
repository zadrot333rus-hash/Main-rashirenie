/* braki_purple_spy_v1.js — «разведчик пурпура» для КОНСОЛИ РАЗРАБОТЧИКА
 * (страница портала с ТАБЛИЦЕЙ ИНТЕРВАЛОВ — той самой, где браки во время
 * рейса помечаются фиолетовым).
 *
 * ЗАЧЕМ: ревизия браков v254 уже видит «пурпур» по данным API
 * (current_is_incident / arrival_is_incident → расписание). Этот скрипт
 * ПРОВЕРЯЕТ на живой странице, что фиолетовая строка в самом деле
 * соответствует этим полям (а не чему-то другому): ловит ответы
 * /rest/oud.round_interval_item_v2/OF_ROWS, сканирует строки таблицы по
 * фону ячеек и показывает, какие поля API TRUE у строк каждого цвета.
 *
 * КАК ПОЛЬЗОВАТЬСЯ:
 *   1. Откройте на портале таблицу интервалов (маршрут/дата — как при
 *      проверке глазами; дождитесь загрузки строк).
 *   2. F12 → Console → вставьте скрипт целиком → Enter.
 *   3. Переключите фильтр/дату (страница перезарузит таблицу — скрипт
 *      поймает ответ) или нажмите «обновить» в таблице.
 *   4. Отчёт печатается сам; ещё раз: __atPurple.now().
 *      Сохранить в файл: __atPurple.save() (JSON без конф.данных).
 *
 * ПРИВАТНОСТЬ (правило оператора): в консоль и в отчёт попадают ТОЛЬКО
 * операционные данные: количество строк, ЦВЕТ ячеек (hex/hue), время и
 * номер выхода пурпурных строк, ИМЕНА полей API и счётчики true/false.
 * НЕ попадают: текст ячеек (там могут быть ФИО/№ ТС), куки, токены,
 * заголовки, ответы целиком, хранилища, userAgent. Полные ответы
 * остаются только в вашей вкладке (память __atPurple._api), в отчёт не идут.
 */
(function () {
    'use strict';
    if (window.__atPurple) { console.log('[atPurple] уже запущен — __atPurple.now()'); return; }

    const V = 'braki_purple_spy v1 (24.11.2026)';
    const ST = { api: [], apiSeen: 0, hooks: false, lastReport: '', autoPrinted: 0, origFetch: null, origSend: null, origOpen: null };
    const MAXROWS = 6000;          // память: столько API-строк держим

    // ── классификация цвета ячейки ──────────────────────────────────────
    // «bg » → {r,g,b,a} | null. Понимает rgb()/rgba() и hex.
    function _purpParseColor(s) {
        if (!s) return null;
        s = String(s).trim();
        let m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+))?\)/);
        if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
        m = s.match(/^#([0-9a-f]{6})$/i);
        if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
        return null;
    }
    // rgb → {h,s,l} (0..360 / 0..1 / 0..1); серые/белые/чёрные → s≈0
    function _purpRGB2HSL(c) {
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
    // «фиолетовое семейство»: hue 240–320, насыщенность заметная (не серый)
    function _purpIsViolet(c) {
        const hsl = _purpRGB2HSL(c);
        return hsl.h >= 240 && hsl.h <= 320 && hsl.s >= 0.18 && hsl.l > 0.08 && hsl.l < 0.95;
    }
    function _purpHex(c) { return '#' + [c.r, c.g, c.b].map(x => Math.round(x).toString(16).padStart(2, '0')).join(''); }

    // ── токены строки DOM ↔ API (операционные: время и числа) ────────────
    // Время забираем ПЕРВЫМ, чтобы «20:33» не распадался на «20»/«33».
    // В перепись/отчёт попадают только времена и 2–3-значные выходы;
    // 4-значные числа (борт/гараж) — токены только для СВЯЗИ с API,
    // в печать не идут.
    function _purpRowTokens(text) {
        const toks = new Set();
        let s = String(text || '');
        for (const m of s.matchAll(/\b\d{1,2}:\d{2}(:\d{2})?\b/g)) toks.add(m[0].slice(0, 5));
        s = s.replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ');
        for (const m of s.matchAll(/\b\d{2,4}\b/g)) toks.add(m[0]);
        return toks;
    }
    function _purpApiTokens(row) {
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

    // ── ГЛАВНОЕ: перепись «цвет строк ↔ поля API» ────────────────────────
    // domRowInfos: [{bg:[{color,hue}…], tokens:Set}] (готовим в scan());
    // apiRows: строки OF_ROWS. Чистая функция — тестируется в Node.
    // Возвращает отчёт-строку (консоль) и объект (save).
    function _purpCensus(apiRows, domRowInfos) {
        const apiTok = (apiRows || []).map(r => _purpApiTokens(r));
        const groups = {};                 // цветовой ключ → {n, linked, fields}
        const plain = { n: 0, linked: 0, fields: {} };
        function groupOf(key) {
            if (!groups[key]) groups[key] = { n: 0, linked: 0, fields: {}, sample: [] };
            return groups[key];
        }
        function addApi(g, row) {
            for (const k in row) {
                if (typeof row[k] === 'boolean' && row[k] === true) {
                    g.fields[k] = (g.fields[k] || 0) + 1;
                }
            }
        }
        for (const info of (domRowInfos || [])) {
            const vio = (info.bg || []).filter(c => c.violet);
            let g;
            if (vio.length > 0) {
                const key = vio.map(c => c.hex).join('|');
                g = groupOf(key);
                if (g.sample.length < 5) g.sample.push({ time: [...info.tokens].filter(t => /:/.test(t)).slice(0, 2), exit: [...info.tokens].filter(t => /^\d{2,3}$/.test(t)).slice(0, 2) });
            } else {
                g = plain;                       // обычная строка без фиолетового фона
            }
            g.n++;
            // связь с API по совпадению времени/выхода
            let best = -1, bestScore = 0;
            for (let i = 0; i < apiTok.length; i++) {
                let score = 0;
                for (const t of info.tokens) if (apiTok[i].has(t)) score++;
                if (score > bestScore) { bestScore = score; best = i; }
            }
            if (bestScore >= 2 && best >= 0) { g.linked++; addApi(g, apiRows[best]); }
        }
        // ── текст отчёта (только операционные данные) ──
        const L = [];
        L.push('перепись «цвет строк таблицы ↔ поля API» — какие поля TRUE у строк каждого цвета');
        L.push(`строк DOM: ${domRowInfos.length} · строк API: ${apiRows.length} · связано по времени/выходу: ` +
            Object.values(groups).reduce((s, g) => s + g.linked, 0) + ` (+${plain.linked} обычных)`);
        const gk = Object.keys(groups);
        if (!gk.length) L.push('цветных (фиолетовых) строк НЕ НАЙДЕНО — фон строки, где браки, задаётся не background-color ячейки? (тогда пришлите __atPurple.save(): там будет перепись цветов)');
        for (const key of gk) {
            const g = groups[key];
            const hue = _purpRGB2HSL(_purpParseColor(key.split('|')[0]) || { r: 0, g: 0, b: 0 });
            L.push(`🟣 цвет ${key} (hue≈${Math.round(hue.h)}, ${g.n} строк, с API связаны ${g.linked}):`);
            const fl = Object.entries(g.fields).sort((a, b) => b[1] - a[1]).slice(0, 10);
            L.push(fl.length ? '   поля TRUE: ' + fl.map(([k, n]) => `${k} ${n}/${g.linked}`).join(', ')
                : '   полей TRUE нет (связи маловато — перезагрузите таблицу и вызовите __atPurple.now())');
            if (g.sample.length) L.push('   примеры: ' + g.sample.map(s => `${(s.time[0] || '—')}${s.exit[0] ? ' вых.' + s.exit[0] : ''}`).slice(0, 5).join(' · '));
        }
        if (plain.linked > 0) {
            const fl = Object.entries(plain.fields).sort((a, b) => b[1] - a[1]).slice(0, 6);
            L.push(`обычные строки (без фиолетового): ${plain.n}, связаны ${plain.linked}; поля TRUE: ` +
                (fl.length ? fl.map(([k, n]) => `${k} ${n}/${plain.linked}`).join(', ') : 'нет'));
        }
        L.push('если у фиолетовых строк true дают current_is_incident/arrival_is_incident —');
        L.push('правило «пурпур» ревизии v254 видит ТО ЖЕ САМОЕ (расписание качает эти поля).');
        return { text: L.join('\n'), stats: { dom: domRowInfos.length, api: apiRows.length, groups, plain: { n: plain.n, linked: plain.linked, fields: plain.fields } } };
    }

    // ── скан DOM: строки таблицы + фон ячеек ────────────────────────────
    function _purpScanDom() {
        const rows = document.querySelectorAll('tr, [role="row"]');
        const infos = [];
        const colorCensus = {};
        for (const tr of rows) {
            if ((tr.textContent || '').trim().length < 4) continue;
            const cells = tr.querySelectorAll('td, [role="cell"]');
            if (cells.length < 2) continue;
            const bg = [];
            for (const td of cells) {
                let c = null;
                try { c = _purpParseColor(getComputedStyle(td).backgroundColor); } catch (_) {}
                if (!c) continue;
                if (c.a === 0) continue;                      // прозрачный = нет фона
                const violet = _purpIsViolet(c);
                const hex = _purpHex(c);
                colorCensus[hex + (violet ? ' [violet]' : '')] = (colorCensus[hex + (violet ? ' [violet]' : '')] || 0) + 1;
                if (violet) bg.push({ hex, violet: true });
            }
            infos.push({ bg, tokens: _purpRowTokens(tr.textContent) });
        }
        return { infos, colorCensus };
    }

    function _purpReport() {
        const { infos, colorCensus } = _purpScanDom();
        const cen = _purpCensus(ST.api, infos);
        const cc = Object.entries(colorCensus).sort((a, b) => b[1] - a[1]).slice(0, 12)
            .map(([hex, n]) => `${hex}×${n}`).join(', ');
        console.log(`%c[atPurple ${V}] ${cen.text}\nперепись фонов ячеек: ${cc || '—'}`,
            'font-family:monospace;font-size:12px;color:#c084fc');
        ST.lastReport = cen.text + '\nперепись фонов ячеек: ' + cc;
        ST.autoPrinted++;
        return cen;
    }

    // ── перехват ответов OF_ROWS ─────────────────────────────────────────
    function _purpSwallow(rows) {
        if (!Array.isArray(rows) || rows.length === 0) return;
        ST.api = rows.slice(0, MAXROWS);
        ST.apiSeen++;
        console.log(`[atPurple] поймал таблицу интервалов: ${rows.length} строк (ответ #${ST.apiSeen}) — через 1.5с напечатаю перепись; ещё раз: __atPurple.now()`);
        setTimeout(() => { try { _purpReport(); } catch (e) { console.log('[atPurple] scan: ' + e.message); } }, 1500);
    }
    function _purpHook() {
        if (ST.hooks) return;
        ST.hooks = true;
        try {
            const of = window.fetch;
            ST.origFetch = of;
            window.fetch = function () {
                const p = of.apply(this, arguments);
                try {
                    const url = String(arguments[0] || '');
                    if (url.indexOf('round_interval_item_v2') >= 0) {
                        p.then(r => r.clone().text().then(t => { try { _purpSwallow(JSON.parse(t)); } catch (_) {} })).catch(() => {});
                    }
                } catch (_) {}
                return p;
            };
        } catch (_) {}
        try {
            const os = XMLHttpRequest.prototype.send;
            const oo = XMLHttpRequest.prototype.open;
            ST.origSend = os; ST.origOpen = oo;
            XMLHttpRequest.prototype.send = function (body) {
                try {
                    if (String(this._atPu || '').indexOf('round_interval_item_v2') >= 0) {
                        this.addEventListener('load', () => {
                            try { _purpSwallow(JSON.parse(this.responseText)); } catch (_) {}
                        });
                    }
                } catch (_) {}
                return os.apply(this, arguments);
            };
            XMLHttpRequest.prototype.open = function (m, u) { this._atPu = u; return oo.apply(this, arguments); };
        } catch (_) {}
    }

    // ── API для оператора ────────────────────────────────────────────────
    window.__atPurple = {
        now: _purpReport,
        help() { console.log(`[atPurple] ${V}\n  __atPurple.now() — скан сейчас\n  __atPurple.save() — отчёт в файл (json, без конф.данных)\n  __atPurple.stop() — снять перехват\n  Переключите фильтр/дату в таблице — отчёт напечатается сам.`); return 'ok'; },
        save() {
            const { infos, colorCensus } = _purpScanDom();
            const cen = _purpCensus(ST.api, infos);
            const blob = new Blob([JSON.stringify({
                tool: V, when: new Date().toISOString(),
                domRows: cen.stats.dom, apiRows: cen.stats.api,
                apiResponses: ST.apiSeen,
                colorGroups: Object.fromEntries(Object.entries(cen.stats.groups).map(([k, g]) => [k, { rows: g.n, linked: g.linked, fieldsTrue: g.fields }])),
                plainRows: { rows: cen.stats.plain.n, linked: cen.stats.plain.linked, fieldsTrue: cen.stats.plain.fields },
                colorCensus
            }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'at_purple_census_' + Date.now() + '.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            return 'сохранено (в файле только операционные данные: цвета, счётчики, имена полей, времена/выходы)';
        },
        stop() {
            try { if (ST.origFetch) window.fetch = ST.origFetch; } catch (_) {}
            try {
                if (ST.origSend) XMLHttpRequest.prototype.send = ST.origSend;
                if (ST.origOpen) XMLHttpRequest.prototype.open = ST.origOpen;
            } catch (_) {}
            console.log('[atPurple] перехват снят (DOM-скан ещё доступен: __atPurple.now())');
            return 'ok';
        }
    };
    _purpHook();
    console.log(`%c[atPurple] ${V} — готов. Откройте/перезагрузите таблицу интервалов (фильтр, дата) — отчёт появится сам. Команды: __atPurple.help()`,
        'font-family:monospace;font-size:12px;color:#c084fc');
})();
