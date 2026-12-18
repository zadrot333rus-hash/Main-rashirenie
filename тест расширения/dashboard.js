// ═══════════════════════════════════════════════════════════════════════
// dashboard.js — v240 «ОТМЕТКИ + МАРШРУТ» — оркестратор ПУЛЬТа.
//
// 1. adoptPanel(): вызывает togglePipelinePanel (11_pipeline) и РАЗБИРАЕТ
//    панель по слотам каркаса (макет v228+, визуальный язык v234 —
//    нейтральный графит без жёлтого оттенка, золото только в акцентах):
//      • #pl-ready + #pl-run + .pl-run-ctl      → ПУСК-ДЕК в шапке;
//      • #pl-phases + #pl-progress              → правая колонка (таймлайн);
//      • #pl-progress-bar + #pl-eta             → статус-бар внизу;
//      • .pl-card--log                          → док журнала внизу;
//      • Параметры / Ресурсы / Утилиты          → вкладки рабочей зоны
//        (переключаются рельсом слева, состояние запоминается).
//    Все id сохранены — обработчики модулей 11–16 продолжают работать
//    (обращения идут через document.getElementById; слоты-ресурсы
//    остаются внутри #pipeline-panel для _pipelinePanel.querySelector).
// 2. Статус портала: GPS-API исполняется на портале (нужны его куки),
//    поэтому ПУЛЬТ следит, что вкладка портала жива, и умеет её открыть.
// 3. Часы; кнопка «Вернуть доступ» (замороженные копии файлов).
// Этот файл грузится ПЕРВЫМ (до модулей) и при загрузке не зовёт chrome.*
// — только определяет функции. Вызов __atOnModulesReady делает boot.
// ═══════════════════════════════════════════════════════════════════════
(function () {
    'use strict';

    var AT_PORTAL_URL = 'https://ksupt.sldv.mosgortrans.com/';
    var VIEW_KEY = 'dash_view_v234';
    var VIEWS = ['params', 'files', 'utils'];   // ⭯ v252: вкладка «Браки» удалена
    var PICK_IDS = [
        'pl-pick-xlsx', 'pl-pick-work', 'pl-pick-target', 'pl-pick-plan',
        'pl-pick-braki', 'pl-pick-val', 'pl-pick-traj', 'pl-pick-stops',
        'pl-pick-marks', 'pl-pick-normatives'
    ];
    var UTILS_DESC = {
        'pl-export-log':   'сохранить весь журнал в txt-файл',
        'pl-report':       'сводка по последнему прогону',
        'pl-verify':       'tasks против эталона «Общая»',
        'pl-plan-sverka':  'количество рейсов против плана'
    };

    function hasBg() {
        return typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
    }

    // ── 1. Сборка «командной палубы» ────────────────────────────────────
    function adoptPanel() {
        if (typeof togglePipelinePanel !== 'function') {
            throw new Error('Модули конвейера не загрузились (нет togglePipelinePanel)');
        }
        togglePipelinePanel(); // строит #pipeline-panel

        var panel = document.getElementById('pipeline-panel');
        if (!panel) throw new Error('Панель АВТОМАТ не построилась');

        // Панель — в рабочую зону, плавающие стили снимаем
        var slot = document.getElementById('dash-panel-slot');
        slot.innerHTML = '';
        slot.appendChild(panel);
        panel.removeAttribute('style');
        panel.classList.add('dash-adopted');

        // Кнопки ? и 🗑️ панели — в шапку (обработчики уже висят)
        var actions = document.getElementById('dash-actions');
        var helpBtn = panel.querySelector('#pl-help-btn');
        var cacheBtn = panel.querySelector('#pl-cache-btn');
        if (cacheBtn) actions.appendChild(cacheBtn);
        if (helpBtn) actions.appendChild(helpBtn);

        // (а) ПУСК-ДЕК: готовность + запуск + управление прогоном → шапка
        var readySlot = document.getElementById('dash-ready-slot');
        var runSlot = document.getElementById('dash-run-slot');
        var readyEl = panel.querySelector('#pl-ready');
        var runEl = panel.querySelector('#pl-run');
        var ctlEl = panel.querySelector('.pl-run-ctl');
        if (readyEl) readySlot.appendChild(readyEl);
        if (runEl) runSlot.appendChild(runEl);
        if (ctlEl) runSlot.appendChild(ctlEl);

        // (б) Таймлайн: этапы + ход выполнения → правая колонка
        var phasesSlot = document.getElementById('dash-phases-slot');
        var progressSlot = document.getElementById('dash-progress-slot');
        var phasesEl = panel.querySelector('#pl-phases');
        var progTxtEl = panel.querySelector('#pl-progress');
        if (phasesEl) phasesSlot.appendChild(phasesEl);
        if (progTxtEl) progressSlot.appendChild(progTxtEl);

        // (в) Статус-бар: полоса прогресса + ETA → самый низ
        var barSlot = document.getElementById('dash-bar-slot');
        var etaSlot = document.getElementById('dash-eta-slot');
        var barEl = panel.querySelector('#pl-progress-bar');
        var etaEl = panel.querySelector('#pl-eta');
        if (barEl) barSlot.appendChild(barEl);
        if (etaEl) etaSlot.appendChild(etaEl);

        // (г) Журнал: карточка целиком → док внизу
        var dock = document.getElementById('dash-dock');
        var logCard = panel.querySelector('.pl-card--log');
        if (logCard) dock.appendChild(logCard);

        // (д) Опустевшие карточки Пуска/Прогресса скрывает CSS (.pl-card--*)

        // (е) Подписи к плиткам «Утилит» (только внешний вид)
        Object.keys(UTILS_DESC).forEach(function (id) {
            var b = document.getElementById(id);
            if (!b) return;
            var s = document.createElement('small');
            s.textContent = UTILS_DESC[id];
            b.appendChild(s);
        });

        return panel;
    }

    // ── 2. Вкладки рабочей зоны (рельс) ─────────────────────────────────
    function wireViews() {
        var btns = Array.prototype.slice.call(document.querySelectorAll('.dash-rail__btn'));
        if (btns.length === 0) return;

        var saved = null;
        try { saved = localStorage.getItem(VIEW_KEY); } catch (_) {}
        var initial = VIEWS.indexOf(saved) >= 0 ? saved : 'files';

        var setView = function (name) {
            document.body.setAttribute('data-dash-view', name);
            btns.forEach(function (b) {
                b.classList.toggle('is-on', b.getAttribute('data-dash-view-btn') === name);
            });
            try { localStorage.setItem(VIEW_KEY, name); } catch (_) {}
        };
        btns.forEach(function (b) {
            b.addEventListener('click', function () {
                setView(b.getAttribute('data-dash-view-btn'));
            });
        });
        setView(initial);
    }

    // ── 3. Счётчик ресурсов на рельсе («N/10») ──────────────────────────
    function wireResBadge(panel) {
        var badge = document.getElementById('dash-res-badge');
        if (!badge) return;

        var update = function () {
            var n = 0;
            PICK_IDS.forEach(function (id) {
                var b = document.getElementById(id);
                if (!b) return;
                var s = b.getAttribute('data-status');
                if (s === 'ok' || s === 'frozen') n++;
            });
            badge.textContent = n + '/' + PICK_IDS.length;
            badge.classList.toggle('is-full', n === PICK_IDS.length);
            badge.title = n === PICK_IDS.length
                ? 'Все слоты ресурсов заполнены'
                : 'Заполнено слотов: ' + n + ' из ' + PICK_IDS.length;
        };

        // статусы меняет _plUpdatePickStatus / автовосстановление — следим
        try {
            var body = panel.querySelector('#pl-body');
            if (body && typeof MutationObserver !== 'undefined') {
                new MutationObserver(update).observe(body, {
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['data-status']
                });
            }
        } catch (_) {}
        update();
    }

    // ── 4. Чип готовности: полный текст — в подсказку (в шапке он обрезан) ──
    function wireReadyTooltip() {
        var el = document.getElementById('pl-ready');
        if (!el) return;
        var sync = function () { el.title = el.textContent; };
        sync();
        try {
            if (typeof MutationObserver !== 'undefined') {
                new MutationObserver(sync).observe(el, {
                    childList: true,
                    characterData: true,
                    subtree: true
                });
            }
        } catch (_) {}
    }

    // ── 5. Перед прогоном: развернуть журнал, если свёрнут ─────────────
    function wireRunExpandsDock() {
        var run = document.getElementById('pl-run');
        if (!run) return;
        run.addEventListener('click', function () {
            var wrap = document.getElementById('pl-log-wrap');
            if (wrap && wrap.style.display === 'none') {
                var t = document.getElementById('pl-log-toggle');
                if (t) t.click();     // модуль сам развернёт и запомнит
            }
        });
    }

    // ── 6. Статус портала (нужен для GPS-API) ───────────────────────────
    var pillEl, pillTxt, openBtn;

    function setPill(state, text) {
        pillEl.className = state;
        pillTxt.textContent = text;
    }

    function refreshPortal() {
        if (!hasBg()) {
            setPill('err', 'Страница открыта вне расширения');
            return;
        }
        chrome.runtime.sendMessage({ action: 'at_get_portal' }).then(function (r) {
            if (r && r.ok && r.host) {
                setPill('ok', 'Портал подключён: ' + r.host);
            } else {
                setPill('err', 'Портал не найден — откройте вкладку портала');
            }
        }).catch(function () {
            setPill('err', 'Нет связи с фоном расширения');
        });
    }

    function wirePortalStatus() {
        pillEl = document.getElementById('dash-portal-pill');
        pillTxt = document.getElementById('dash-portal-text');
        openBtn = document.getElementById('dash-open-portal');
        if (!pillEl || !pillTxt || !openBtn) return;

        openBtn.addEventListener('click', function () {
            try { window.open(AT_PORTAL_URL, '_blank'); } catch (_) {}
            setTimeout(refreshPortal, 2500);
        });

        if (hasBg()) {
            // Версия расширения в шапку
            try {
                var v = chrome.runtime.getManifest().version;
                var vEl = document.getElementById('dash-ver');
                if (vEl && v) vEl.textContent = 'v' + v;
            } catch (_) {}

            // Мгновенное обновление при изменениях портала
            try {
                chrome.runtime.onMessage.addListener(function (m) {
                    if (m && m.type === 'AT_PORTAL_CHANGED') refreshPortal();
                });
            } catch (_) {}

            refreshPortal();
            setInterval(refreshPortal, 15000);
            document.addEventListener('visibilitychange', function () {
                if (!document.hidden) refreshPortal();
            });
        } else {
            refreshPortal();
        }
    }

    // ── 7. Часы диспетчерской ───────────────────────────────────────────
    function wireClock() {
        var el = document.getElementById('dash-clock');
        if (!el) return;
        var tick = function () {
            var d = new Date();
            var p = function (n) { return (n < 10 ? '0' : '') + n; };
            el.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
        };
        tick();
        setInterval(tick, 1000);
    }

    // ── 8. Кнопка «🔓 Вернуть доступ» (замороженные файлы) ─────────────
    function wireFrozenPill() {
        var pill = document.getElementById('dash-frozen-pill');
        if (!pill) return;
        pill.addEventListener('click', function () {
            if (typeof window._plFrozen !== 'object' || !window._plFrozen) return;
            var ids = Object.keys(window._plFrozen);
            if (ids.length === 0) return;
            ids.forEach(function (btnId) {
                if (typeof window._plResumeFile === 'function') {
                    window._plResumeFile(btnId, false);
                }
            });
        });
        // первый рендер состояния (панель могла уже собрать _plFrozen)
        if (typeof window._plFrozenSync === 'function') window._plFrozenSync();
    }

    // ── 9. Готово: палуба собрана ───────────────────────────────────────
    window.__atOnModulesReady = function () {
        var panel = null;
        try {
            panel = adoptPanel();
        } catch (e) {
            var slot = document.getElementById('dash-panel-slot');
            if (slot) {
                slot.innerHTML = '';
                var d = document.createElement('div');
                d.className = 'dash-boot-error';
                d.textContent = '❌ ' + (e && e.message ? e.message : String(e));
                slot.appendChild(d);
            }
            console.error('[ПУЛЬТ] adoptPanel:', e);
            return;
        }
        wireViews();
        wireResBadge(panel);
        wireReadyTooltip();
        wireRunExpandsDock();
        wirePortalStatus();
        wireClock();
        wireFrozenPill();
        if (typeof window.atCrossCheckInit === 'function') window.atCrossCheckInit(panel);
        window.__atPultReady = true;

        if (typeof plLog === 'function') {
            plLog('🛰 ПУЛЬТ v261 «ПЕРЕКРЁСТНАЯ СВЕРКА» готов — «Сделано ДО правок» и «ОСТАЛОСЬ» в журнале правок считает один парсер: арифметика секции сходится (кейс 290 «531 − 202 ≠ 485» не повторится), не-разобранные имена папок видны в ИТОГО. Прежнее v259: скриншоты/валидация пишут в фактическую папку даты, слияние дублей с переносом уникальных рейсов, удаление лишних не падает с «НЕ удалён: …could not be found». Утилиты: 🚫 Браки (ревизия: находит браки, пролезшие как выполненные рейсы, по свежему «N браки.xlsx» — окно с галочками, удаление с пересчётом дат), 🎯 План, Сверка, Отчёт, Лог. Вкладка «Браки» остаётся удалённой (v252): ревизия — это кнопка-инструмент, а не экран.');
            plLog('   • 🪄 Автонастройка — герой-кнопка на вкладке «Ресурсы»: одна папка, всё раскидается само.');
            plLog('   • Держите вкладку портала открытой — GPS-API ходит через неё.');
        }
    };
})();
