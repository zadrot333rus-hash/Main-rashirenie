// ═══════════════════════════════════════════════════════════════════════
// dashboard-boot.js — v253 «ПУЛЬТ + РЕВИЗИЯ БРАКОВ» — загрузчик конвейера.
//
// Порядок обязателен: сначала здесь ставится window.__AT_DASHBOARD__=true
// (модули по нему понимают, что работают НЕ на портале), затем
// последовательно (не параллельно!) грузятся:
//   1. dir-picker.js      — мост к File System Access API на ЭТОЙ странице
//                           (выбор файлов/папок, запись; handles живут
//                           в IndexedDB источника chrome-extension://…);
//   2. content/01…18      — модули конвейера; ИЛИ один content.js, если
//                           расширение загружено одиночным файлом;
//   3. dashboard.js::__atOnModulesReady() — «усыновление» панели.
// Никаких inline-скриптов: CSP extension-страниц это запрещает.
// ⭯ v252: модули 17/18/19 (вкладка «Браки», экран выхода, консольный
//    качатель) удалены — ПУЛЬТ вернулся к чистому конвейеру АВТОМАТ.
// ⭯ v253: НОВЫЙ модуль 17_braki_audit (КНОПКА «🚫 Браки», Утилиты):
//    ревизия построенных папок против свежего «N браки.xlsx».
//    Это НЕ возврат вкладки: без экрана и фильтров — один скан + окно
//    удаления, как у «Плана».
// ⭯ v254: модуль переименован в 17_braki_audit_v253_v254.js — добавлены
//    правило «пурпур» (фиолетовые строки таблицы интервалов видны по
//    инцидент-флагам данных шага 2) и АВТО-подгрузка расписания из
//    портала (schedule_map в рабочей папке не обязателен).
//    ⚠️ Имя файла в MODULES ниже обязано совпадать с манифестом!
// ═══════════════════════════════════════════════════════════════════════
(function () {
    'use strict';

    window.__AT_DASHBOARD__ = true;

    var MODULES = [
        'content/01_utils.js',
        'content/02_core.js',
        'content/03_api_gps.js',
        'content/04_files_intervals.js',
        'content/05_render.js',
        'content/06_run_batch.js',
        'content/07_batch_org_v113_v114.js',
        'content/09_braki_sverka_v191_v199_v205.js',
        'content/10_schedule_v119.js',
        'content/11_pipeline_v120.js',
        'content/12_etalon_v200_phases.js',
        'content/13_match_exits_v118.js',
        'content/14_ux_v136.js',
        'content/15_comfort_v137.js',
        'content/16_init_v138.js',
        'content/17_braki_audit_v253_v254.js',
        'content/18_cross_check_v1.js'
    ];

    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.onload = function () { resolve(); };
            s.onerror = function () { reject(new Error('Не удалось загрузить ' + src)); };
            (document.head || document.documentElement).appendChild(s);
        });
    }

    // Модульная ли это сборка (есть ли content/01_utils.js)?
    // file:// не даёт fetch → считаем одиночной сборкой (content.js).
    function detectLayout() {
        return fetch('content/01_utils.js', { method: 'HEAD' })
            .then(function (r) { return r.ok ? 'modular' : 'single'; })
            .catch(function () { return 'single'; });
    }

    function bootError(msg) {
        var slot = document.getElementById('dash-panel-slot');
        if (slot) {
            slot.innerHTML = '';
            var d = document.createElement('div');
            d.className = 'dash-boot-error';
            d.textContent = '❌ ' + msg;
            slot.appendChild(d);
        }
        console.error('[ПУЛЬТ] boot:', msg);
    }

    (function boot() {
        Promise.resolve()
            .then(function () { return loadScript('dir-picker.js'); })
            .then(detectLayout)
            .then(function (layout) {
                var list = (layout === 'modular') ? MODULES : ['content.js'];
                var chain = Promise.resolve();
                list.forEach(function (f) {
                    chain = chain.then(function () { return loadScript(f); });
                });
                return chain;
            })
            .then(function () {
                if (typeof window.__atOnModulesReady === 'function') {
                    window.__atOnModulesReady();
                } else {
                    bootError('dashboard.js не определил __atOnModulesReady');
                }
            })
            .catch(function (e) {
                bootError(e && e.message ? e.message : String(e));
            });
    })();
})();
