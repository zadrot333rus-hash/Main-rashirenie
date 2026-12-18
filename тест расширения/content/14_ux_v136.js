// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 14_ux_v136.js [v136/v129/v222] — строки 14254–15161 исходного content.js
// Тёмная тема, экспорт/импорт профиля, дашборд статистики, поиск/фильтры, горячие клавиши, прогресс-бар, кнопки, панель только на рабочем домене
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// =====================================================================
// ⭐ v136: ТЁМНАЯ ТЕМА — CSS-переменные, auto-detect prefers-color-scheme
// =====================================================================
// Тема применяется к control-panel и его дочерним элементам.
// Состояние: 'light' | 'dark' | 'auto' (по умолчанию 'auto').
function _themeGet() {
    return _lsGet(BUSTOOLS_THEME_KEY) || 'auto';
}

function _themeIsDark() {
    const t = _themeGet();
    if (t === 'dark') return true;
    if (t === 'light') return false;
    // auto
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function _themeSet(theme) {
    _lsSet(BUSTOOLS_THEME_KEY, theme);
    _themeApply();
    _toast(`Тема: ${theme === 'auto' ? 'авто' : (theme === 'dark' ? 'тёмная' : 'светлая')}`, 'info', 1800);
}

function _themeToggle() {
    const cur = _themeGet();
    // auto → dark → light → auto
    const next = cur === 'auto' ? 'dark' : (cur === 'dark' ? 'light' : 'auto');
    _themeSet(next);
}

function _themeApply() {
    const isDark = _themeIsDark();
    const panel = document.getElementById('control-panel');
    if (!panel) return;
    // CSS-переменные на самой панели — наследуются всеми дочерними элементами
    const dark = isDark;
    panel.style.setProperty('--bt-bg', dark ? 'rgba(28,28,32,0.97)' : 'rgba(245,245,247,0.97)');
    panel.style.setProperty('--bt-fg', dark ? '#e8eaed' : '#1a1a1a');
    panel.style.setProperty('--bt-header-bg', dark ? '#0a0a0d' : '#1a1a1a');
    panel.style.setProperty('--bt-shadow', dark ? '0 4px 16px rgba(0,0,0,0.6)' : '0 4px 16px rgba(0,0,0,0.3)');
    // Обновляем фон/тени самой панели
    const isCollapsed = panel.dataset.collapsed === '1';
    if (!isCollapsed) {
        panel.style.background = dark ? 'rgba(28,28,32,0.97)' : 'rgba(33,33,33,0.95)';
        panel.style.boxShadow = dark ? '0 4px 16px rgba(0,0,0,0.6)' : '0 4px 16px rgba(0,0,0,0.3)';
    }
    // Обновляем statusOverlay
    if (statusOverlay) {
        statusOverlay.style.background = dark ? '#1e1e24' : '#fff';
        statusOverlay.style.color = dark ? '#e8eaed' : '#000';
        statusOverlay.style.borderColor = dark ? '#3a3a45' : '#333';
        // Лог-строки сохраняют цвет по типу (info/error/warn/...)
    }
    // Кнопка-индикатор темы (если есть)
    const themeBtn = document.getElementById('bt-theme-btn');
    if (themeBtn) {
        const icon = _themeGet() === 'auto' ? '🌓' : (isDark ? '🌙' : '☀️');
        themeBtn.textContent = icon;
        themeBtn.title = `Тема: ${_themeGet()} (клик для переключения)`;
    }
}

// Слушаем изменения системной темы — если auto, обновляем
if (window.matchMedia) {
    try {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (_themeGet() === 'auto') _themeApply();
        });
    } catch (_) {}
}

// =====================================================================
// ⭐ v136: ЭКСПОРТ/ИМПОРТ ПОЛНОГО ПРОФИЛЯ
// =====================================================================
// Сохраняет ВСЁ состояние CONFIG (queue, scheduleByDate, allStops summary,
// траектории, holidays) в один JSON-файл. Позволяет быстро восстановить
// рабочее окружение после перезагрузки браузера / переустановки расширения.

/**
 * Сериализует текущее состояние CONFIG в компактный объект.
 * @returns {Object} Объект профиля
 */
function _serializeProfile() {
    return {
        _meta: {
            version: 1,
            app: 'BusTools',
            appVersion: BUSTOOLS_VERSION,
            createdAt: new Date().toISOString(),
        },
        queue: CONFIG.queue,
        scheduleByDate: CONFIG.scheduleByDate,
        scheduleMap: CONFIG.scheduleMap.length > 0 ? CONFIG.scheduleMap : null,
        directCoords: CONFIG.directCoords,
        reverseCoords: CONFIG.reverseCoords,
        singleDirection: CONFIG.singleDirection,
        // allStops может быть большим — сохраняем как есть (массив объектов)
        allStops: CONFIG.allStops,
        holidays2026: CONFIG.holidays2026,
    };
}

/**
 * Восстанавливает состояние CONFIG из объекта профиля.
 * @param {Object} profile - Объект профиля
 * @returns {Object} Статус восстановления: { queue, schedule, stops, traj }
 */
function _deserializeProfile(profile) {
    const stats = { queue: 0, schedule: false, stops: 0, traj: 0 };
    if (!profile || typeof profile !== 'object') throw new Error('Невалидный профиль');
    if (profile._meta && profile._meta.app !== 'BusTools') {
        log('⚠️ Профиль от другого приложения', 'warn');
    }
    if (Array.isArray(profile.queue)) {
        CONFIG.queue = profile.queue;
        stats.queue = profile.queue.length;
    }
    if (profile.scheduleByDate) {
        CONFIG.scheduleByDate = profile.scheduleByDate;
        CONFIG.scheduleMap = [];
        stats.schedule = true;
    } else if (Array.isArray(profile.scheduleMap)) {
        CONFIG.scheduleMap = profile.scheduleMap;
        CONFIG.scheduleByDate = null;
        stats.schedule = true;
    }
    if (Array.isArray(profile.directCoords)) {
        CONFIG.directCoords = profile.directCoords;
        CONFIG.planCoords = profile.directCoords;
        stats.traj += profile.directCoords.length;
    }
    if (Array.isArray(profile.reverseCoords)) {
        CONFIG.reverseCoords = profile.reverseCoords;
        stats.traj += profile.reverseCoords.length;
    }
    if (profile.singleDirection !== undefined) {
        CONFIG.singleDirection = profile.singleDirection;
    }
    if (profile.allStops && typeof profile.allStops === 'object') {
        CONFIG.allStops = profile.allStops;
        stats.stops = Object.keys(profile.allStops).length;
        // Если 1 маршрут — устанавливаем активные остановки
        const keys = Object.keys(CONFIG.allStops);
        if (keys.length === 1) {
            CONFIG.stopsDirect = CONFIG.allStops[keys[0]].direct;
            CONFIG.stopsReverse = CONFIG.allStops[keys[0]].reverse;
        }
    }
    if (Array.isArray(profile.holidays2026)) {
        CONFIG.holidays2026 = profile.holidays2026;
    }
    return stats;
}

/**
 * Экспорт полного профиля в .json файл (через download).
 */
function plExportFullProfile() {
    try {
        const profile = _serializeProfile();
        const json = JSON.stringify(profile, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        a.href = url;
        a.download = `bustools-profile-${ts}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        const sizeKb = (json.length / 1024).toFixed(1);
        _toast(`Профиль экспортирован (${sizeKb} KB)`, 'success', 3000);
        log(`💾 Профиль экспортирован: ${sizeKb} KB, очередь=${profile.queue?.length || 0}`, 'info');
    } catch (e) {
        log('❌ Экспорт профиля: ' + e.message, 'error');
        _toast('Ошибка экспорта: ' + e.message, 'error', 5000);
    }
}

/**
 * Импорт профиля из .json файла.
 */
function plImportFullProfile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                let text = String(evt.target.result).replace(/^\uFEFF/, '');
                const profile = JSON.parse(text);
                const stats = _deserializeProfile(profile);
                _toast(`Профиль загружен: ${stats.queue} задач, ${stats.stops} маршр. остановок, ${stats.traj} т. траектории`, 'success', 4000);
                log(`📂 Профиль загружен из ${file.name}: tasks=${stats.queue}, schedule=${stats.schedule}, stops=${stats.stops}, traj=${stats.traj}`, 'info');
                checkReadyToStart();
                // Также сохраняем в IndexedDB для авто-восстановления
                _idbSet('progress', BUSTOOLS_PROFILE_KEY, profile).then(() => {
                    log('💾 Профиль сохранён в IndexedDB (авто-восстановление)', 'debug');
                }).catch(() => {});
            } catch (err) {
                log('❌ Импорт профиля: ' + err.message, 'error');
                _toast('Ошибка импорта: ' + err.message, 'error', 5000);
            }
        };
        reader.readAsText(file, 'UTF-8');
    };
    input.click();
}

/**
 * Авто-восстановление профиля из IndexedDB при загрузке страницы.
 * Если профиль есть — silently загружает его (лог в debug).
 */
async function _autoRestoreProfile() {
    try {
        const profile = await _idbGet('progress', BUSTOOLS_PROFILE_KEY);
        if (!profile) return;
        const stats = _deserializeProfile(profile);
        if (stats.queue > 0 || stats.stops > 0) {
            log(`📂 Авто-восстановление профиля: tasks=${stats.queue}, stops=${stats.stops}`, 'debug');
        }
    } catch (_) {}
}

// =====================================================================
// ⭐ v136: ДАШБОРД СТАТИСТИСТИКИ — модальное окно с canvas-графиками
// =====================================================================
let _dashboardModal = null;

/**
 * Показать модальное окно с дашбордом статистики.
 * Графики: история запусков (по времени), распределение по часам,
 * top маршрутов по числу задач, success rate.
 */
async function plShowDashboard() {
    if (_dashboardModal) { _dashboardModal.remove(); _dashboardModal = null; return; }

    const history = await plGetRunsHistory();
    const isDark = _themeIsDark();
    const bgColor = isDark ? '#1e1e24' : '#fff';
    const fgColor = isDark ? '#e8eaed' : '#1a1a1a';
    const cardBg = isDark ? '#2a2a32' : '#f5f5f7';
    const accent = '#d2b36e';

    _dashboardModal = document.createElement('div');
    _dashboardModal.id = 'bt-dashboard-modal';
    _dashboardModal.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:999999998;display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",sans-serif;`;
    _dashboardModal.innerHTML = `
        <div style="background:${bgColor};color:${fgColor};border-radius:3px;box-shadow:0 12px 48px rgba(0,0,0,0.4);width:min(900px, 95vw);max-height:92vh;overflow-y:auto;padding:24px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
                <div style="font:bold 20px sans-serif;color:${accent};">Дашборд статистики</div>
                <button id="bt-dash-close" style="background:${cardBg};color:${fgColor};border:none;width:32px;height:32px;border-radius:50%;cursor:pointer;font:16px sans-serif;">×</button>
            </div>
            <div id="bt-dash-content" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                <div style="background:${cardBg};border-radius:8px;padding:14px;grid-column:1 / -1;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">📈 История запусков (последние ${Math.min(history.length, 20)})</div>
                    <canvas id="bt-dash-history" width="800" height="180" style="width:100%;height:180px;"></canvas>
                    <div style="font:11px monospace;color:${isDark ? '#888' : '#666'};margin-top:4px;">Синяя = OK, красная = ошибки, оранжевая = «нет тр»</div>
                </div>
                <div style="background:${cardBg};border-radius:8px;padding:14px;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">⏱️ Сводка по запускам</div>
                    <div id="bt-dash-summary" style="font:12px monospace;line-height:1.7;"></div>
                </div>
                <div style="background:${cardBg};border-radius:8px;padding:14px;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">🚦 Успешность по маршрутам</div>
                    <canvas id="bt-dash-routes" width="400" height="180" style="width:100%;height:180px;"></canvas>
                </div>
                <div style="background:${cardBg};border-radius:8px;padding:14px;grid-column:1 / -1;">
                    <div style="font:bold 13px sans-serif;margin-bottom:8px;">🕐 Распределение задач по часам</div>
                    <canvas id="bt-dash-hours" width="800" height="160" style="width:100%;height:160px;"></canvas>
                </div>
            </div>
            <div style="margin-top:16px;font:11px monospace;color:${isDark ? '#888' : '#666'};text-align:center;">
                BusTools ${BUSTOOLS_VERSION} • дашборд обновляется при каждом запуске АВТОМАТ
            </div>
        </div>
    `;
    document.body.appendChild(_dashboardModal);

    // Закрытие
    _dashboardModal.querySelector('#bt-dash-close').onclick = () => {
        _dashboardModal.remove();
        _dashboardModal = null;
    };
    _dashboardModal.onclick = (e) => {
        if (e.target === _dashboardModal) {
            _dashboardModal.remove();
            _dashboardModal = null;
        }
    };

    // Сводка
    const summary = _dashboardModal.querySelector('#bt-dash-summary');
    if (history.length === 0) {
        summary.innerHTML = `<div style="opacity:0.6;">Запусков пока не было.<br>Запустите АВТОМАТ, чтобы собрать статистику.</div>`;
    } else {
        const last = history[history.length - 1];
        const totalTasks = history.reduce((s, r) => s + (r.totalTasks || 0), 0);
        const totalOk = history.reduce((s, r) => s + (r.ok || 0), 0);
        const totalErr = history.reduce((s, r) => s + (r.errors || 0), 0);
        const totalDur = history.reduce((s, r) => s + (r.durationSec || 0), 0);
        const avgDur = history.length > 0 ? Math.round(totalDur / history.length) : 0;
        const successRate = totalTasks > 0 ? ((totalOk / totalTasks) * 100).toFixed(1) : '0.0';
        summary.innerHTML = `
            <div>📊 Всего запусков: <b>${history.length}</b></div>
            <div>📋 Всего задач: <b>${totalTasks}</b></div>
            <div>✅ OK: <b style="color:#43a047;">${totalOk}</b> (${successRate}%)</div>
            <div>❌ Ошибки: <b style="color:#e53935;">${totalErr}</b></div>
            <div>⏱️ Среднее время: <b>${avgDur}с</b></div>
            <div>📦 Последний: <b>${new Date(last.timestamp).toLocaleString('ru-RU')}</b></div>
            <div>🚍 Маршруты: <b>${last.routes || '—'}</b></div>
        `;
    }

    // График истории запусков
    _drawHistoryChart(_dashboardModal.querySelector('#bt-dash-history'), history, isDark);

    // График успешности по маршрутам
    _drawRouteStatsChart(_dashboardModal.querySelector('#bt-dash-routes'), PIPELINE.lastResults, isDark);

    // График распределения по часам
    const stats = PIPELINE.lastResults.length > 0 ? _plCollectStats(PIPELINE.lastResults) : null;
    _drawHourlyChart(_dashboardModal.querySelector('#bt-dash-hours'), stats, isDark);
}

/**
 * Рисует график истории запусков: stacked bar chart (OK / errors / noTrack).
 */
function _drawHistoryChart(canvas, history, isDark) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (history.length === 0) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет данных — запустите АВТОМАТ хотя бы один раз', W / 2, H / 2);
        return;
    }
    const data = history.slice(-20);  // последние 20
    const maxTotal = Math.max(...data.map(r => r.totalTasks || 0), 1);
    const padL = 40, padR = 10, padT = 10, padB = 30;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const barW = chartW / data.length * 0.7;
    const gap = chartW / data.length * 0.3;
    // Ось Y
    ctx.strokeStyle = isDark ? '#3a3a45' : '#ccc';
    ctx.fillStyle = isDark ? '#888' : '#666';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
        const y = padT + chartH * (1 - i / 4);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(maxTotal * i / 4), padL - 4, y + 3);
    }
    // Бары
    for (let i = 0; i < data.length; i++) {
        const r = data[i];
        const x = padL + i * (barW + gap) + gap / 2;
        const total = r.totalTasks || 0;
        const ok = r.ok || 0;
        const err = r.errors || 0;
        const noTr = r.noTrack || 0;
        const hTotal = (total / maxTotal) * chartH;
        const hOk = (ok / maxTotal) * chartH;
        const hErr = (err / maxTotal) * chartH;
        const hNoTr = (noTr / maxTotal) * chartH;
        // OK (зелёный, снизу)
        ctx.fillStyle = '#43a047';
        ctx.fillRect(x, padT + chartH - hOk, barW, hOk);
        // noTrack (оранжевый, поверх OK)
        ctx.fillStyle = '#fb8c00';
        ctx.fillRect(x, padT + chartH - hOk - hNoTr, barW, hNoTr);
        // errors (красный, сверху)
        ctx.fillStyle = '#e53935';
        ctx.fillRect(x, padT + chartH - hOk - hNoTr - hErr, barW, hErr);
        // Подпись даты (каждая 2-я, чтобы не было тесно)
        if (i % 2 === 0 || data.length <= 8) {
            const dt = new Date(r.timestamp).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
            ctx.fillStyle = isDark ? '#888' : '#666';
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(dt, x + barW / 2, H - 12);
        }
    }
}

/**
 * Рисует горизонтальный график успешности по маршрутам.
 */
function _drawRouteStatsChart(canvas, results, isDark) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!results || results.length === 0) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет данных о маршрутах', W / 2, H / 2);
        return;
    }
    // Группируем по route
    const byRoute = {};
    for (const r of results) {
        const route = r.route || r.item?.route || '?';
        if (!byRoute[route]) byRoute[route] = { ok: 0, total: 0 };
        byRoute[route].total++;
        if (r.ok || r.success) byRoute[route].ok++;
    }
    const routes = Object.keys(byRoute).sort((a, b) => byRoute[b].total - byRoute[a].total).slice(0, 6);
    if (routes.length === 0) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.textAlign = 'center';
        ctx.font = '13px sans-serif';
        ctx.fillText('Нет данных о маршрутах', W / 2, H / 2);
        return;
    }
    const padL = 50, padR = 10, padT = 10, padB = 10;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const barH = chartH / routes.length * 0.6;
    const gap = chartH / routes.length * 0.4;
    const maxTotal = Math.max(...routes.map(r => byRoute[r].total), 1);
    for (let i = 0; i < routes.length; i++) {
        const r = routes[i];
        const s = byRoute[r];
        const y = padT + i * (barH + gap) + gap / 2;
        const w = (s.total / maxTotal) * chartW;
        const wOk = (s.ok / maxTotal) * chartW;
        // Фон (total — серый)
        ctx.fillStyle = isDark ? '#3a3a45' : '#ddd';
        ctx.fillRect(padL, y, w, barH);
        // OK (зелёный)
        ctx.fillStyle = '#43a047';
        ctx.fillRect(padL, y, wOk, barH);
        // Подпись маршрута
        ctx.fillStyle = isDark ? '#e8eaed' : '#1a1a1a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(r, padL - 6, y + barH / 2 + 4);
        // Подпись значения
        ctx.textAlign = 'left';
        ctx.font = '10px monospace';
        ctx.fillStyle = isDark ? '#888' : '#666';
        ctx.fillText(`${s.ok}/${s.total}`, padL + w + 4, y + barH / 2 + 4);
    }
}

/**
 * Рисует гистограмму распределения задач по часам дня.
 */
function _drawHourlyChart(canvas, stats, isDark) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!stats || !stats.byHour) {
        ctx.fillStyle = isDark ? '#666' : '#999';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет данных — запустите АВТОМАТ сначала', W / 2, H / 2);
        return;
    }
    const padL = 30, padR = 10, padT = 10, padB = 25;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    // Полный диапазон 0-23 часа
    const hours = [];
    for (let h = 0; h < 24; h++) hours.push(String(h));
    const maxTotal = Math.max(...hours.map(h => (stats.byHour[h]?.total) || 0), 1);
    const barW = chartW / 24 * 0.85;
    const gap = chartW / 24 * 0.15;
    // Ось Y
    ctx.strokeStyle = isDark ? '#3a3a45' : '#ccc';
    ctx.fillStyle = isDark ? '#888' : '#666';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
        const y = padT + chartH * (1 - i / 4);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(maxTotal * i / 4), padL - 4, y + 3);
    }
    for (let i = 0; i < 24; i++) {
        const h = String(i);
        const s = stats.byHour[h] || { total: 0, ok: 0, noTrack: 0 };
        const x = padL + i * (barW + gap) + gap / 2;
        const hTotal = (s.total / maxTotal) * chartH;
        const hOk = (s.ok / maxTotal) * chartH;
        const hNoTr = (s.noTrack / maxTotal) * chartH;
        // Total фон
        ctx.fillStyle = isDark ? '#3a3a45' : '#e0e0e0';
        ctx.fillRect(x, padT + chartH - hTotal, barW, hTotal);
        // noTrack (оранжевый, снизу)
        ctx.fillStyle = '#fb8c00';
        ctx.fillRect(x, padT + chartH - hNoTr, barW, hNoTr);
        // OK (зелёный, поверх)
        ctx.fillStyle = '#43a047';
        ctx.fillRect(x, padT + chartH - hNoTr - hOk, barW, hOk);
        // Подпись часа (каждый 3-й)
        if (i % 3 === 0) {
            ctx.fillStyle = isDark ? '#888' : '#666';
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(i + 'ч', x + barW / 2, H - 10);
        }
    }
}

// =====================================================================
// ⭐ v136: ПОИСК И ФИЛЬТРЫ — модальное окно поиска по CONFIG.queue
// =====================================================================
let _searchModal = null;
const _searchState = { query: '', filterDate: '', filterRoute: '', filterExit: '' };

/**
 * Показать модальное окно поиска/фильтра задач.
 * Позволяет найти задачу по дате, маршруту, выходу или произвольной строке.
 */
function plShowSearchBox() {
    if (_searchModal) { _searchModal.remove(); _searchModal = null; return; }
    if (CONFIG.queue.length === 0) { _toast('Сначала загрузите tasks.json', 'warn', 2500); return; }

    const isDark = _themeIsDark();
    const bgColor = isDark ? '#1e1e24' : '#fff';
    const fgColor = isDark ? '#e8eaed' : '#1a1a1a';
    const cardBg = isDark ? '#2a2a32' : '#f5f5f7';
    const inputBg = isDark ? '#1a1a20' : '#fff';

    _searchModal = document.createElement('div');
    _searchModal.id = 'bt-search-modal';
    _searchModal.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:999999998;display:flex;align-items:flex-start;justify-content:center;padding-top:60px;font:13px "Segoe UI",sans-serif;`;
    _searchModal.innerHTML = `
        <div style="background:${bgColor};color:${fgColor};border-radius:3px;box-shadow:0 8px 32px rgba(0,0,0,0.4);width:min(720px, 95vw);max-height:80vh;display:flex;flex-direction:column;">
            <div style="padding:16px 20px;border-bottom:1px solid ${isDark ? '#3a3a45' : '#e0e0e0'};display:flex;justify-content:space-between;align-items:center;">
                <div style="font:bold 16px sans-serif;color:#d2b36e;">Поиск задач</div>
                <button id="bt-search-close" style="background:${cardBg};color:${fgColor};border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;font:14px sans-serif;">×</button>
            </div>
            <div style="padding:14px 20px;display:grid;grid-template-columns:1fr 1fr;gap:10px;border-bottom:1px solid ${isDark ? '#3a3a45' : '#e0e0e0'};">
                <input id="bt-search-q" type="text" placeholder="Произвольный поиск (по всем полям)..." value="${_escapeHtml(_searchState.query)}" style="grid-column:1 / -1;padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px sans-serif;box-sizing:border-box;">
                <input id="bt-search-date" type="text" placeholder="Дата (DD.MM.YYYY)" value="${_escapeHtml(_searchState.filterDate)}" style="padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px monospace;box-sizing:border-box;">
                <input id="bt-search-route" type="text" placeholder="Маршрут" value="${_escapeHtml(_searchState.filterRoute)}" style="padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px monospace;box-sizing:border-box;">
                <input id="bt-search-exit" type="text" placeholder="Выход" value="${_escapeHtml(_searchState.filterExit)}" style="grid-column:1 / -1;padding:8px 12px;border:1px solid ${isDark ? '#3a3a45' : '#ccc'};border-radius:6px;background:${inputBg};color:${fgColor};font:13px monospace;box-sizing:border-box;">
            </div>
            <div id="bt-search-results" style="flex:1;overflow-y:auto;padding:8px 20px;font:12px monospace;"></div>
            <div style="padding:10px 20px;border-top:1px solid ${isDark ? '#3a3a45' : '#e0e0e0'};font:11px monospace;color:${isDark ? '#888' : '#666'};display:flex;justify-content:space-between;">
                <span id="bt-search-count">0 задач</span>
                <span>Enter — открыть, Esc — закрыть</span>
            </div>
        </div>
    `;
    document.body.appendChild(_searchModal);

    const qInput = _searchModal.querySelector('#bt-search-q');
    const dateInput = _searchModal.querySelector('#bt-search-date');
    const routeInput = _searchModal.querySelector('#bt-search-route');
    const exitInput = _searchModal.querySelector('#bt-search-exit');
    const resultsEl = _searchModal.querySelector('#bt-search-results');
    const countEl = _searchModal.querySelector('#bt-search-count');

    const runSearch = () => {
        _searchState.query = qInput.value.toLowerCase().trim();
        _searchState.filterDate = dateInput.value.trim();
        _searchState.filterRoute = routeInput.value.trim().toLowerCase();
        _searchState.filterExit = exitInput.value.trim().toLowerCase();

        let results = CONFIG.queue.map((item, idx) => ({ item, idx }));
        if (_searchState.filterDate) results = results.filter(r => String(r.item.date).includes(_searchState.filterDate));
        if (_searchState.filterRoute) results = results.filter(r => String(r.item.route).toLowerCase().includes(_searchState.filterRoute));
        if (_searchState.filterExit) results = results.filter(r => String(r.item.exit).toLowerCase().includes(_searchState.filterExit));
        if (_searchState.query) {
            results = results.filter(r => {
                const s = JSON.stringify(r.item).toLowerCase();
                return s.includes(_searchState.query);
            });
        }
        // Лимит 200 результатов — иначе DOM тяжело
        const limited = results.slice(0, 200);
        countEl.textContent = `${results.length} задач${results.length > 200 ? ' (показано 200)' : ''}`;
        if (limited.length === 0) {
            resultsEl.innerHTML = `<div style="opacity:0.6;text-align:center;padding:20px;">Ничего не найдено</div>`;
            return;
        }
        resultsEl.innerHTML = limited.map(({ item, idx }) => {
            const fn = generateFileName(item);
            return `<div data-idx="${idx}" style="padding:6px 8px;border-radius:4px;cursor:pointer;display:flex;justify-content:space-between;gap:8px;${isDark ? '' : 'background:#fafafa;'}border-bottom:1px solid ${isDark ? '#3a3a45' : '#eee'};">
                <span style="flex:1;"><b>#${idx}</b> ${_escapeHtml(fn)}</span>
                <span style="color:${isDark ? '#888' : '#666'};font-size:11px;">${_escapeHtml(item.date)} ${_escapeHtml(item.time)}</span>
            </div>`;
        }).join('');
        // Клик по результату — открыть детали
        resultsEl.querySelectorAll('[data-idx]').forEach(el => {
            el.onmouseenter = () => el.style.background = isDark ? '#3a3a45' : '#e8f0fe';
            el.onmouseleave = () => el.style.background = isDark ? '' : '#fafafa';
            el.onclick = () => {
                const idx = parseInt(el.dataset.idx);
                _searchModal.remove();
                _searchModal = null;
                runTest(idx);
            };
        });
    };

    // Debounced search
    const debouncedSearch = _debounce(runSearch, 150);
    [qInput, dateInput, routeInput, exitInput].forEach(el => {
        el.addEventListener('input', debouncedSearch);
    });
    // Enter — открыть первый результат
    qInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const first = resultsEl.querySelector('[data-idx]');
            if (first) first.click();
        }
    });
    _searchModal.querySelector('#bt-search-close').onclick = () => {
        _searchModal.remove();
        _searchModal = null;
    };
    _searchModal.onclick = (e) => {
        if (e.target === _searchModal) {
            _searchModal.remove();
            _searchModal = null;
        }
    };
    // Глобальный Esc — закрыть
    const escHandler = (e) => {
        if (e.key === 'Escape' && _searchModal) {
            _searchModal.remove();
            _searchModal = null;
            document.removeEventListener('keydown', escHandler);
        }
    };
    document.addEventListener('keydown', escHandler);
    // Первый показ
    qInput.focus();
    runSearch();
}

// =====================================================================
// ⭐ v136: ГОРЯЧИЕ КЛАВИШИ — глобальные шорткаты для частых действий
// =====================================================================
const _hotkeysRegistry = {};

/**
 * Зарегистрировать горячую клавишу.
 * @param {string} combo - Комбинация: 'Ctrl+Enter', 'Ctrl+Shift+P', 'Esc', 'Ctrl+1' и т.д.
 * @param {Function} fn - Колбэк
 * @param {string} [description] - Описание для подсказки
 */
function _registerHotkey(combo, fn, description = '') {
    _hotkeysRegistry[combo] = { fn, description };
}

function _parseHotkey(e) {
    const parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    // ⭐ v225 FIX: синтетические keydown-события портала приходят БЕЗ e.key
    // (undefined) → «Cannot read properties of undefined (reading 'length')»
    // в логе на каждой загрузке страницы. Теперь такая комбинация просто не
    // матчится с реестром (Ctrl / Ctrl+Shift) и слушатель не падает.
    let key = e.key;
    if (key == null) { parts.push(''); return parts.join('+'); }
    if (key === ' ') key = 'Space';
    else if (key.length === 1) key = key.toUpperCase();
    parts.push(key);
    return parts.join('+');
}

function _initHotkeys() {
    document.addEventListener('keydown', (e) => {
        // Не перехватываем, если фокус в input/textarea/contenteditable (кроме Esc)
        const tag = (e.target.tagName || '').toLowerCase();
        const isInput = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
        const combo = _parseHotkey(e);
        const hk = _hotkeysRegistry[combo];
        if (hk) {
            // Для Esc — срабатывает даже в input
            if (combo === 'Esc' || !isInput) {
                e.preventDefault();
                e.stopPropagation();
                try { hk.fn(); } catch (err) { log('Hotkey error: ' + err.message, 'error'); }
            }
        }
    });
}

/**
 * Показать модальное окно со списком доступных горячих клавиш.
 */
function plShowHotkeysHelp() {
    const isDark = _themeIsDark();
    const bgColor = isDark ? '#1e1e24' : '#fff';
    const fgColor = isDark ? '#e8eaed' : '#1a1a1a';
    const cardBg = isDark ? '#2a2a32' : '#f5f5f7';
    const comboColor = isDark ? '#d2b36e' : '#8a6d2f';
    let modal = document.createElement('div');
    modal.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:999999998;display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",sans-serif;`;
    const items = Object.entries(_hotkeysRegistry).map(([combo, hk]) =>
        `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid ${isDark ? '#3a3a45' : '#eee'};">
            <span style="font:bold 12px monospace;color:${comboColor};background:${cardBg};padding:2px 8px;border-radius:4px;">${_escapeHtml(combo)}</span>
            <span style="flex:1;text-align:right;">${_escapeHtml(hk.description || '(без описания)')}</span>
        </div>`
    ).join('');
    modal.innerHTML = `
        <div style="background:${bgColor};color:${fgColor};border-radius:3px;box-shadow:0 8px 32px rgba(0,0,0,0.4);width:min(460px, 95vw);max-height:80vh;overflow-y:auto;padding:20px 24px;">
            <div style="font:bold 18px sans-serif;color:${comboColor};margin-bottom:14px;">Горячие клавиши</div>
            <div>${items}</div>
            <div style="margin-top:14px;font:11px monospace;color:${isDark ? '#888' : '#666'};text-align:center;">Esc — закрыть</div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    const escH = (e) => { if (e.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', escH); } };
    document.addEventListener('keydown', escH);
}

/**
 * Инициализация всех горячих клавиш BusTools.
 * Вызывается один раз после создания панели.
 */
function _initBusToolsHotkeys() {
    // Ctrl+1 — Start (runBatch)
    _registerHotkey('Ctrl+1', () => {
        const btn = document.getElementById('start-btn');
        if (btn && !btn.disabled) { btn.click(); _toast('Запущено (Ctrl+1)', 'info', 1500); }
        else _toast('Start недоступен — загрузите данные', 'warn', 2000);
    }, 'Запуск batch-обработки');
    // Ctrl+2 — ПУЛЬТ (v223): панель АВТОМАТ живёт на отдельной странице расширения
    _registerHotkey('Ctrl+2', () => {
        // ⭐ v223: на странице ПУЛЬТа Ctrl+2 ничего не делает — панель уже здесь;
        // на любом другом сайте открывает ПУЛЬТ через роутер background
        if (window.__AT_DASHBOARD__) return;
        try { chrome.runtime.sendMessage({ action: 'at_open_dashboard' }).catch(() => {}); } catch (_) {}
    }, 'Открыть ПУЛЬТ (страница управления)');
    // Ctrl+3 — Match panel
    _registerHotkey('Ctrl+3', () => toggleMatchPanel(), 'Открыть/закрыть сопоставление');
    // Ctrl+4 — Batch panel
    _registerHotkey('Ctrl+4', () => toggleBatchPanel(), 'Открыть/закрыть пакетный режим');
    // Ctrl+5 — Search
    _registerHotkey('Ctrl+5', () => plShowSearchBox(), 'Поиск задач');
    // Ctrl+6 — Dashboard
    _registerHotkey('Ctrl+6', () => plShowDashboard(), 'Дашборд статистики');
    // Ctrl+7 — Export profile
    _registerHotkey('Ctrl+7', () => plExportFullProfile(), 'Экспорт профиля настроек');
    // Ctrl+8 — Import profile
    _registerHotkey('Ctrl+8', () => plImportFullProfile(), 'Импорт профиля настроек');
    // Ctrl+9 — Hotkeys help
    _registerHotkey('Ctrl+9', () => plShowHotkeysHelp(), 'Показать список горячих клавиш');
    // Ctrl+0 — Toggle theme
    _registerHotkey('Ctrl+0', () => _themeToggle(), 'Переключить тему (светлая/тёмная/авто)');
    // Ctrl+S — Save progress (export profile)
    _registerHotkey('Ctrl+S', () => {
        if (CONFIG.isRunning) saveProgress(); else plExportFullProfile();
    }, 'Сохранить прогресс (или экспорт профиля)');
    // Ctrl+F — Search
    _registerHotkey('Ctrl+F', () => plShowSearchBox(), 'Поиск задач (как Ctrl+5)');
    // Ctrl+H — History
    _registerHotkey('Ctrl+H', () => plShowHistory(), 'История запусков');
    // Ctrl+M — Metrics
    _registerHotkey('Ctrl+M', () => plShowMetrics(), 'Метрики производительности');
    // Esc — Stop / Close
    _registerHotkey('Esc', () => {
        // Приоритет: закрыть модалки → закрыть панели → stop
        if (_searchModal) { _searchModal.remove(); _searchModal = null; return; }
        if (_dashboardModal) { _dashboardModal.remove(); _dashboardModal = null; return; }
        const toolsMenu = document.getElementById('pl-tools-menu');
        if (toolsMenu) { toolsMenu.remove(); return; }
        // ⭐ v222: открыто эталон-ревью / окно удаления лишних — Esc обрабатывают
        // сами (отложить / не удалять); панель АВТОМАТ под ними не трогаем
        if (document.getElementById('v200-review-overlay') || document.getElementById('v206-delete-overlay')) return;
        // ⭐ v222: снимаем document-листенеры панели (drag/resize) перед закрытием
        // ⭐ v223: в ПУЛЬТе панель — это сама страница, Esc её НЕ закрывает
        if (_pipelinePanel && !window.__AT_DASHBOARD__) {
            if (typeof window._plPanelCleanup === 'function') { try { window._plPanelCleanup(); } catch (_) {} }
            _pipelinePanel.remove();
            _pipelinePanel = null;
            return;
        }
        if (_matchPanel) { _matchPanel.remove(); _matchPanel = null; return; }
        const bp = document.getElementById('batch-panel');
        if (bp) { bp.remove(); return; }
        if (CONFIG.isRunning) { stopBatch(); return; }
    }, 'Stop / закрыть модалки и панели');
    // Ctrl+/ — Toggle panel collapse
    _registerHotkey('Ctrl+/', () => {
        const header = document.querySelector('#control-panel > div');
        if (header) header.click();
    }, 'Свернуть/раскрыть главную панель');
    _initHotkeys();
}

// =====================================================================
// ⭐ v136: ДОБАВЛЕНИЕ НОВЫХ КНОПОК В pl-tools MENU
// =====================================================================
// Патчим существующий список инструментов, добавляя новые пункты.
// Оригинальный handler находится в togglePipelinePanel — мы расширяем его
// через обёртку, чтобы не ломать существующий код.
const _originalPipelineToggle = togglePipelinePanel;
togglePipelinePanel = function () {
    _originalPipelineToggle.apply(this, arguments);
    // После открытия панели — патчим pl-tools menu, добавляя новые пункты
    if (!_pipelinePanel) return;
    // Применяем тему к новой панели
    setTimeout(() => _themeApply(), 50);
};

// =====================================================================
// ⭐ v136: АВТО-ВОССТАНОВЛЕНИЕ ПРОФИЛЯ ПРИ ЗАГРУЗКЕ
// =====================================================================
// Запускаем после инициализации страницы (с задержкой, чтобы не мешать основному коду)
setTimeout(() => {
    _autoRestoreProfile().catch(() => {});
}, 1500);

// ===== КНОПКИ =====
// ⭐ v129: показываем панель ТОЛЬКО на рабочем домене ksupt.sldv.mosgortrans.com
// ⭐ v223 (ПУЛЬТ): лаунчер «🤖 АВТОМАТ» на портале больше НЕ строится —
// вход в ПУЛЬТ: чип «🛰 ПУЛЬТ» (15_comfort), Ctrl+2 или иконка расширения.
// Блок ниже оставлен мёртвым (история + точка входа для hotkeys-рефов);
// горячие клавиши инициализируются отдельно (см. _atHotkeysInit ниже).
const _ALLOWED_HOSTS = ['ksupt.sldv.mosgortrans.com'];
const _hostOK = _ALLOWED_HOSTS.some(h => window.location.hostname === h || window.location.hostname.endsWith('.' + h));

if (false && _hostOK && !document.getElementById('control-panel')) {
    const panel = document.createElement('div');
    panel.id = 'control-panel';
    // ⭐ v129: компактная свёрнутая плашка по умолчанию. Раскрытие — по клику.
    // Состояние сохраняется в localStorage, чтобы при перезагрузке страницы оставалось как было.
    // ⭐ v136: используем безопасную обёртку _lsGet вместо прямого localStorage
    const _collapsed = _lsGet('bustools_collapsed') !== '0'; // по умолчанию свёрнута
    panel.dataset.collapsed = _collapsed ? '1' : '0';
    panel.style.cssText = `position:fixed;top:12px;right:12px;z-index:999999;display:flex;gap:6px;flex-direction:column;align-items:flex-end;background:${_collapsed ? 'transparent' : 'rgba(13,13,26,0.95)'};padding:${_collapsed ? '0' : '8px'};border-radius:${_collapsed ? '0' : '8px'};box-shadow:${_collapsed ? 'none' : '0 4px 20px rgba(100,50,255,0.2)'};`;

    // ─── Header (космический минимализм — только кнопка АВТОМАТ) ───
    const header = document.createElement('div');
    header.style.cssText = 'position:relative;display:flex;gap:6px;align-items:center;background:linear-gradient(135deg,#0d0d1a 0%,#1a0a2e 50%,#0d0d1a 100%);color:#e0e0ff;padding:8px 12px;border-radius:8px;cursor:pointer;font:bold 12px sans-serif;box-shadow:0 2px 12px rgba(100,50,255,0.3);user-select:none;overflow:hidden;border:1px solid rgba(100,50,255,0.2);';
    const headerIcon = document.createElement('span');
    headerIcon.textContent = _collapsed ? '🤖' : '▼';
    headerIcon.style.cssText = 'font-size:16px;filter:drop-shadow(0 0 4px rgba(150,100,255,0.6));';
    const headerTitle = document.createElement('span');
    headerTitle.textContent = 'BusTools';
    headerTitle.style.cssText = 'font:bold 12px sans-serif;color:#c8b8ff;text-shadow:0 0 8px rgba(150,100,255,0.4);';
    const headerVer = document.createElement('span');
    headerVer.textContent = BUSTOOLS_VERSION;
    headerVer.style.cssText = 'font:9px monospace;color:#8888cc;background:rgba(100,50,255,0.15);padding:2px 6px;border-radius:4px;border:1px solid rgba(100,50,255,0.2);';
    header.appendChild(headerIcon);
    header.appendChild(headerTitle);
    header.appendChild(headerVer);
    // ⭐ v136: прогресс-бар внизу header (виден только когда есть прогресс)
    const headerProgress = document.createElement('div');
    headerProgress.id = 'bt-header-progress';
    headerProgress.style.cssText = 'position:absolute;bottom:0;left:0;height:2px;width:0%;background:linear-gradient(90deg,#7c5cff,#00e5ff);transition:width 0.3s ease, opacity 0.3s ease;opacity:0;box-shadow:0 0 8px rgba(124,92,255,0.6);';
    header.appendChild(headerProgress);
    const headerProgressLabel = document.createElement('div');
    headerProgressLabel.id = 'bt-header-progress-label';
    headerProgressLabel.style.cssText = 'position:absolute;bottom:-14px;right:0;font:9px monospace;color:#8888cc;opacity:0;transition:opacity 0.3s;';
    // Подпись появляется только при активном прогрессе
    const _updateProgressLabel = () => {
        const isVisible = parseFloat(headerProgress.style.width) > 0;
        headerProgressLabel.style.opacity = isVisible ? '1' : '0';
    };
    // Наблюдатель за изменением ширины прогресс-бара
    const _progressObs = new MutationObserver(_updateProgressLabel);
    _progressObs.observe(headerProgress, { attributes: true, attributeFilter: ['style'] });
    header.appendChild(headerProgressLabel);

    // ─── Body (только кнопка АВТОМАТ — космический стиль) ───
    const body = document.createElement('div');
    body.style.cssText = `display:${_collapsed ? 'none' : 'flex'};gap:6px;flex-direction:column;align-items:stretch;width:160px;`;

    // ⭐ v45: Единственная кнопка — АВТОМАТ (космический неон)
    const pipelineBtn = document.createElement('button');
    pipelineBtn.textContent = '🤖 АВТОМАТ';
    pipelineBtn.style.cssText = 'background:linear-gradient(135deg,#1a0a2e 0%,#2d1b69 50%,#1a0a2e 100%);color:#c8b8ff;padding:12px;border:1px solid rgba(124,92,255,0.4);border-radius:8px;cursor:pointer;font:bold 14px sans-serif;text-shadow:0 0 10px rgba(150,100,255,0.5);box-shadow:0 0 20px rgba(100,50,255,0.3),inset 0 0 10px rgba(124,92,255,0.1);transition:all 0.3s ease;margin-top:2px;';
    pipelineBtn.onmouseenter = () => {
        pipelineBtn.style.boxShadow = '0 0 30px rgba(124,92,255,0.5),inset 0 0 15px rgba(124,92,255,0.2)';
        pipelineBtn.style.borderColor = 'rgba(124,92,255,0.8)';
    };
    pipelineBtn.onmouseleave = () => {
        pipelineBtn.style.boxShadow = '0 0 20px rgba(100,50,255,0.3),inset 0 0 10px rgba(124,92,255,0.1)';
        pipelineBtn.style.borderColor = 'rgba(124,92,255,0.4)';
    };
    pipelineBtn.onclick = togglePipelinePanel;

    body.appendChild(pipelineBtn);

    panel.appendChild(header);
    panel.appendChild(body);

    // ⭐ v129: тоггл раскрытия по клику на header. Сохраняем состояние в localStorage.
    // ⭐ v136: используем безопасную обёртку _lsSet, обновляем dataset.collapsed
    header.onclick = () => {
        const isHidden = body.style.display === 'none';
        body.style.display = isHidden ? 'flex' : 'none';
        headerIcon.textContent = isHidden ? '▼' : '🤖';
        panel.style.background = isHidden ? 'rgba(13,13,26,0.95)' : 'transparent';
        panel.style.padding = isHidden ? '8px' : '0';
        panel.style.borderRadius = isHidden ? '8px' : '0';
        panel.style.boxShadow = isHidden ? '0 4px 20px rgba(100,50,255,0.2)' : 'none';
        panel.dataset.collapsed = isHidden ? '0' : '1';
        _lsSet('bustools_collapsed', isHidden ? '0' : '1');
    };

    document.body.appendChild(panel);

    // ⭐ v136: применяем тему и инициализируем горячие клавиши после создания панели
    setTimeout(() => {
        _themeApply();
        _initBusToolsHotkeys();
    }, 100);
}

// ⭐ v223 (ПУЛЬТ): горячие клавиши — инициализация ВСЕГДА (портал + ПУЛЬТ),
// раньше они регистрировались только вместе с лаунчером на портале.
(function _atHotkeysInit() {
    function init() {
        try { _initBusToolsHotkeys(); } catch (e) { console.warn('[BusTools] hotkeys init:', e && e.message); }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();

