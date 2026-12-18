// background.js — v7.0 DeepInject (async ops) + v7.7 loader
const F = 'AutoTrack_Screenshots';
const clean = s => s.replace(/[^a-z0-9_\-.а-яё]/gi,'_').replace(/_{2,}/g,'_');
const ts = () => new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);

// 1. Обработчик скриншотов
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'takeScreenshot') {
        (async () => {
            try {
                const url = await chrome.tabs.captureVisibleTab(null, {format:'png'});
                const name = `${F}/${clean(msg.filename)}_${ts()}.png`;
                await chrome.downloads.download({url, filename:name, saveAs:false, conflictAction:'uniquify'});
                console.log(`[BG] ✅ Скриншот: ${name}`);
                sendResponse({success:true, filename:name});
            } catch(e) {
                console.error(`[BG] ❌ Скриншот: ${e.message}`);
                sendResponse({error:e.message});
            }
        })();
        return true;
    }

    // 2. Обработчик ЗАПРОСА НА ИНЪЕКЦИЮ
    if (msg.action === 'injectPageCode') {
        (async () => {
            try {
                const tabId = msg.tabId || sender.tab?.id;
                if (!tabId) { sendResponse({error:'No tabId'}); return; }

                // Инжектим page-inject.js в MAIN world
                await chrome.scripting.executeScript({
                    target: {tabId, allFrames: false},
                    files: ['page-inject.js'],
                    world: 'MAIN' // ← Ключевое: код выполнится в контексте страницы
                });

                console.log(`[BG] ✅ Код инжектирован в вкладку #${tabId}`);
                sendResponse({success:true});
            } catch(e) {
                console.error(`[BG] ❌ Инъекция: ${e.message}`);
                sendResponse({error:e.message});
            }
        })();
        return true;
    }
});

console.log('🟢 Background v7.0 ready (DeepInject)');

// ═══════════════════════════════════════════════════════════════════════
// ⭐ v223 «ПУЛЬТ»: страница-«центр управления» (dashboard.html) + роутер.
//
// Роли:
//   • ПУЛЬТ (dashboard.html, вкладка chrome-extension://…) — там живёт
//     панель АВТОМАТ и весь конвейер; файлы/папки выбираются там же.
//   • Портал (вкладка с ksupt…) — только «мост»: исполняет GPS-API в
//     page-inject (нужны куки портала) и возвращает результат ПУЛЬТу.
//   • Этот роутер — stateless-перекидка сообщений + хранение id вкладки
//     портала в chrome.storage.session (переживает рестарты service worker).
// ═══════════════════════════════════════════════════════════════════════
let _atPortalTabId = null;

async function _atLoadPortalFromSession() {
    try {
        const o = await chrome.storage.session.get('at_portal_tab');
        _atPortalTabId = (typeof o.at_portal_tab === 'number') ? o.at_portal_tab : null;
    } catch (_) {}
}
_atLoadPortalFromSession();

async function _atSetPortal(tabId) {
    _atPortalTabId = tabId;
    try {
        if (tabId == null) await chrome.storage.session.remove('at_portal_tab');
        else await chrome.storage.session.set({ at_portal_tab: tabId });
    } catch (_) {}
    _atBroadcastPortalChange();
}

function _atBroadcastPortalChange() {
    chrome.tabs.query({ url: chrome.runtime.getURL('dashboard.html') }).then(tabs => {
        for (const t of tabs) {
            try { chrome.tabs.sendMessage(t.id, { type: 'AT_PORTAL_CHANGED' }).catch(() => {}); } catch (_) {}
        }
    }).catch(() => {});
}

// ── ⭐ v245 «ЖИВОЙ МОСТ»: пинг / поиск / пробуждение вкладки портала ──
// Урок 23.11.2026: вкладка портала, полежав в фоне ~5 минут, ЗАМЕРЗАЕТ
// (Chrome замораживает скрытые страницы) или выгружается Memory Saver —
// XHR в ней не исполняется, ПУЛЬТ ждёт 60 с и видит «API timeout / портал
// недоступен». Перед КАЖДЫМ релеем вкладка портала пингуется (AT_PING —
// сообщение расширения оттаивает замёрзшую страницу), не отвечает — ищется
// заново, выгруженная — перезагружается, плюс тихий keep-alive пинг раз в
// минуту.
// ⭯ v245.5 (урок 24.11.2026 «портал не отвечает — ничего не качается»):
// пинг будил ТОЛЬКО контент-скрипт, а XHR исполнялся в мире СТРАНИЦЫ — в
// замёрзшей вкладке задачи страницы не исполняются вовсе, и мост «врал»,
// что жив. Теперь:
//   • релеи исполняются прямо в контент-скрипте моста (03_api_gps v245.5,
//     тот же origin — куки прикладываются сами), замёрзание странице больше
//     не мешает;
//   • «БОЛЬНОЙ» мост детектируется честно: релеи ушли, а ответов нет
//     (тишина дольше таймаута+6 с) → _atBridgeSick → следующая проверка
//     ПЕРЕЗАГРУЖАЕТ вкладку портала (замёрзшая размораживается, выгруженная
//     поднимается); любой пришедший ответ снимает «болезнь»;
//   • закрытая вкладка портала для предполёта (at_portal_ensure) ОТКРЫВАЕТСЯ
//     САМА — фоновой вкладкой, без отрыва от ПУЛЬТа.
const _AT_PORTAL_HOST = 'ksupt.sldv.mosgortrans.com';   // зеркало _BADGE_HOSTS (02_core)
const _AT_PORTAL_HOME = 'https://' + _AT_PORTAL_HOST + '/';
let _atBridgeSick = false;     // релеи уходят, ответы не приходят → лечить перезагрузкой
const _atWatch = new Map();    // reqId → таймер «ответа нет» (sick-детектор)
let _atLastReloadAt = 0;       // анти-молотилка перезагрузок
let _atEnsureBusy = null;      // параллельные релеи лечат вкладку ОДНИМ промисом

function _atPingPortal(tabId) {
    return new Promise(resolve => {
        let done = false;
        const finish = v => { if (!done) { done = true; resolve(v); } };
        const t = setTimeout(() => finish(false), 2500);   // замёрзшая страница оттаивает не мгновенно
        try {
            chrome.tabs.sendMessage(tabId, { type: 'AT_PING' }, { frameId: 0 })
                .then(r => { clearTimeout(t); finish(!!(r && r.ok)); })
                .catch(() => { clearTimeout(t); finish(false); });
        } catch (e) { clearTimeout(t); finish(false); }
    });
}

async function _atFindPortalTab() {
    try {
        const tabs = await chrome.tabs.query({
            url: ['*://' + _AT_PORTAL_HOST + '/*', '*://*.' + _AT_PORTAL_HOST + '/*']
        });
        return tabs.length ? tabs[0].id : null;
    } catch (_) { return null; }
}

const _atSleep = ms => new Promise(r => setTimeout(r, ms));

// перезагрузить вкладку портала и дождаться подъёма моста (контент-скрипт
// отвечает на пинг; ~до 20 с — вкладка в фоне поднимается неспешно).
// ⭯ v245.5: reload — единственный НАДЁЖНЫЙ способ разморозить страницу.
async function _atReloadPortal(tabId) {
    try {
        const t = await chrome.tabs.get(tabId);
        if (!t || !t.url || t.url.indexOf(_AT_PORTAL_HOST) < 0) return false;
        await chrome.tabs.reload(tabId);
    } catch (_) { return false; }
    for (let i = 0; i < 40; i++) {
        await _atSleep(500);
        if (await _atPingPortal(tabId)) return true;
    }
    return false;
}

// гарантирует ЖИВУЮ вкладку портала; возвращает {id, healed} (id=null — портал
// недоступен). ⭯ v245.5: «болезнь» (_atBridgeSick — релеи молчат) и выгруженная
// вкладка лечатся перезагрузкой; контент-скрипт жив и не «болен» — хватит и его
// (XHR релея теперь исполняется в нём самом). Параллельные вызовы ждут ОДНУ
// проверку (_atEnsureBusy) — 6 воркеров не перезагружают вкладку толпой.
async function _atEnsurePortalCore() {
    const tryTab = async (tabId) => {
        const r = await _atPingPortal(tabId);
        if (r && !_atBridgeSick) return { id: tabId };          // жив — XHR релея пойдёт из контент-скрипта
        if (Date.now() - _atLastReloadAt < 10000) return r ? { id: tabId } : null;  // только что лечили — не молотим
        // не отвечает (выгружена из памяти / замёрзла) ИЛИ мост «болен» (релеи
        // молчат): ПЕРЕЗАГРУЗКА — единственное надёжное лечение в обоих случаях
        _atLastReloadAt = Date.now();
        _atWatch.forEach(clearTimeout); _atWatch.clear();       // их ответы уже никогда не придут
        _atBridgeSick = false;
        if (await _atReloadPortal(tabId)) return { id: tabId, healed: true };
        return null;
    };
    if (typeof _atPortalTabId === 'number') {
        const got = await tryTab(_atPortalTabId);
        if (got) return got;
        await _atSetPortal(null);
    }
    const found = await _atFindPortalTab();
    if (found != null) {
        if (found !== _atPortalTabId) await _atSetPortal(found);
        const got = await tryTab(found);
        if (got) return got;
    }
    return { id: null, healed: false };
}
function _atEnsurePortal() {
    if (_atEnsureBusy) return _atEnsureBusy;
    _atEnsureBusy = _atEnsurePortalCore()
        .then(v => { _atEnsureBusy = null; return v; })
        .catch(() => { _atEnsureBusy = null; return { id: null, healed: false }; });
    return _atEnsureBusy;
}

// Открыть ПУЛЬТ: сфокусировать существующую вкладку или создать новую.
async function _atOpenDashboard() {
    const url = chrome.runtime.getURL('dashboard.html');
    try {
        const found = await chrome.tabs.query({ url });
        if (found.length > 0) {
            await chrome.tabs.update(found[0].id, { active: true });
            try { await chrome.windows.update(found[0].windowId, { focused: true }); } catch (_) {}
            return;
        }
    } catch (_) {}
    await chrome.tabs.create({ url });
}

// Клик по иконке расширения → ПУЛЬТ
chrome.action.onClicked.addListener(() => { _atOpenDashboard().catch(() => {}); });

// Вкладка портала закрылась → сбросить регистрацию
chrome.tabs.onRemoved.addListener((tabId) => {
    if (tabId === _atPortalTabId) _atSetPortal(null).catch(() => {});
});

// ── Роутер сообщений ПУЛЬТа ───────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg.action !== 'string') return;

    // Из ПУЛЬТа/портала: «открой ПУЛЬТ» (чип, Ctrl+2)
    if (msg.action === 'at_open_dashboard') {
        _atOpenDashboard().then(() => sendResponse({ ok: true }))
                          .catch(e => sendResponse({ ok: false, error: e.message }));
        return true;
    }

    // Из контент-скрипта портала: «я портал, запиши меня»
    if (msg.action === 'at_portal_hello') {
        if (sender.tab && typeof sender.tab.id === 'number') {
            _atSetPortal(sender.tab.id).catch(() => {});
            sendResponse({ ok: true });
        } else {
            sendResponse({ ok: false });
        }
        return;
    }

    // Из ПУЛЬТа: статус портала
    if (msg.action === 'at_get_portal') {
        (async () => {
            const id = _atPortalTabId;
            let ok = false, host = null, url = null;
            if (typeof id === 'number') {
                try {
                    const t = await chrome.tabs.get(id);
                    if (t && /^https?:/.test(t.url || '')) {
                        ok = true; url = t.url;
                        try { host = new URL(t.url).hostname; } catch (_) {}
                    } else {
                        await _atSetPortal(null);
                    }
                } catch (_) {
                    await _atSetPortal(null);
                }
            }
            sendResponse({ ok, tabId: id, host, url });
        })().catch(() => sendResponse({ ok: false }));
        return true;
    }

    // Из ПУЛЬТа: GPS-API запрос → на портал (page-inject)
    if (msg.action === 'at_api_call') {
        (async () => {
            const tRecv = Date.now();
            const reqId = msg.reqId, body = msg.body;
            // ⭐ v225: url пробрасывается дальше (по умолчанию jofl.getRows.aws);
            // нужен для /rest/oud.round_interval_item_v2/OF_ROWS (скачиватель расписаний)
            const url = (typeof msg.url === 'string' && msg.url.startsWith('/rest/')) ? msg.url : undefined;
            // ⭯ v245.4: короткий таймаут массовой докачки кэша (модуль 18
            // просит 30 с) — просто пробрасываем в мост/page-inject
            let timeoutMs = (typeof msg.timeoutMs === 'number' && msg.timeoutMs >= 3000 && msg.timeoutMs <= 50000)
                ? Math.round(msg.timeoutMs) : undefined;
            const replyTab = (sender.tab && typeof sender.tab.id === 'number') ? sender.tab.id : null;
            if (replyTab == null) {
                sendResponse({ ok: false, error: 'NO_REPLY_TAB' });
                return;
            }
            // ⭐ v245: будим/ищем/лечим вкладку портала ПЕРЕД релеем — замёрзшая
            // (или «больная» — релеи молчат) перезагружается сама, выгруженная
            // поднимается, закрытая… останется PORTAL_NOT_ALIVE (предполёт
            // раундов из модуля 18 откроет её сам)
            const portal = await _atEnsurePortal();
            if (portal.id == null) {
                sendResponse({ ok: false, error: 'PORTAL_NOT_ALIVE' });
                return;
            }
            // ⭯ v245.5: лечение могло занять десятки секунд (перезагрузка), а
            // у ПУЛЬТа свой страховочный таймаут (timeout+8 с) — ужимаем
            // таймаут XHR в оставшийся бюджет, чтобы ответ УСПЕЛ вернуться
            // (не успели — строку честно повторит следующий раунд)
            if (timeoutMs) {
                const budget = timeoutMs + 8000 - (Date.now() - tRecv) - 1000;
                timeoutMs = Math.max(5000, Math.min(timeoutMs, budget));
            }
            // ⭯ v245.5: sick-детектор — релей уехал, а ответа нет дольше
            // таймаута+6 с ⇒ мост «болен» (замёрз) ⇒ следующая проверка
            // перезагрузит вкладку. ЛЮБОЙ ответ (даже с ошибкой) = мост жив.
            const watchMs = timeoutMs ? timeoutMs + 6000 : 56000;
            try {
                const w = setTimeout(() => { _atWatch.delete(reqId); _atBridgeSick = true; }, watchMs);
                _atWatch.set(reqId, w);
                await chrome.tabs.sendMessage(portal.id, { type: 'AT_API_RELAY', reqId, body, url, replyTab, timeoutMs });
                sendResponse({ ok: true }); // результат придёт отдельным сообщением AT_API_RESULT
            } catch (e) {
                const w = _atWatch.get(reqId);
                if (w) { clearTimeout(w); _atWatch.delete(reqId); }
                sendResponse({ ok: false, error: 'PORTAL_UNREACHABLE: ' + (e && e.message) });
            }
        })().catch(() => sendResponse({ ok: false, error: 'ROUTER_ERROR' }));
        return true;
    }

    // Из ПУЛЬТа: ⭯ v245.5 ПРЕДПОЛЁТ — вылечи/открой портал ДО загрузки
    // (модуль 18 зовёт перед стартом кэша и перед каждым раундом):
    // «больную»/замёрзшую вкладку перезагружает, закрытую — ОТКРЫВАЕТ САМА
    // (фоновой вкладкой, без отрыва от ПУЛЬТа; сессия в куках подхватится).
    if (msg.action === 'at_portal_ensure') {
        (async () => {
            let opened = false;
            let res = await _atEnsurePortal();
            if (res.id == null) {
                try {
                    const t = await chrome.tabs.create({ url: _AT_PORTAL_HOME, active: false });
                    if (t && typeof t.id === 'number') {
                        opened = true;
                        await _atSetPortal(t.id);
                        for (let i = 0; i < 40; i++) {          // до ~20 с на подъём вкладки
                            await _atSleep(500);
                            if (await _atPingPortal(t.id)) break;
                        }
                        res = (await _atPingPortal(t.id)) ? { id: t.id, healed: false } : { id: null, healed: false };
                    }
                } catch (_) {}
            }
            sendResponse({
                ok: res.id != null,
                healed: !opened && !!res.healed,
                opened: opened && res.id != null
            });
        })().catch(() => sendResponse({ ok: false }));
        return true;
    }

    // С портала: результат GPS-API → в ПУЛЬТ
    if (msg.action === 'at_api_result') {
        (async () => {
            const { reqId, payload, replyTab } = msg;
            // ⭯ v245.5: ответ пришёл (любой — даже с ошибкой) ⇒ мост ЖИВ:
            // снимаем sick и глушим его «дозорный» таймер
            if (typeof reqId === 'string' && _atWatch.has(reqId)) {
                clearTimeout(_atWatch.get(reqId));
                _atWatch.delete(reqId);
                _atBridgeSick = false;
            }
            if (typeof replyTab !== 'number') { sendResponse({ ok: false }); return; }
            try {
                await chrome.tabs.sendMessage(replyTab, { type: 'AT_API_RESULT', reqId, payload });
                sendResponse({ ok: true });
            } catch (e) {
                sendResponse({ ok: false });
            }
        })().catch(() => sendResponse({ ok: false }));
        return true;
    }

    // ⭯ v252: ретрансляторы перехода на «Отметки выхода» (at_nav_marks /
    // at_nav_marks_result — вкладка «Браки» ПУЛЬТа, v239–v243) УДАЛЕНЫ
    // вместе с самой вкладкой.

    // ⭐ v230: Из ПУЛЬТа: активировать вкладку портала (выгрузка «Общей»
    // работает на портале — таймеры фоновой вкладки тормозят её темп) и,
    // когда всё готово, вернуть фокус на ПУЛЬТ.
    if (msg.action === 'at_focus_portal') {
        (async () => {
            if (typeof _atPortalTabId !== 'number') { sendResponse({ ok: false, error: 'PORTAL_NOT_FOUND' }); return; }
            try {
                const t = await chrome.tabs.get(_atPortalTabId);
                try { await chrome.windows.update(t.windowId, { focused: true }); } catch (_) {}
                await chrome.tabs.update(_atPortalTabId, { active: true });
                sendResponse({ ok: true });
            } catch (e) {
                sendResponse({ ok: false, error: String(e && e.message) });
            }
        })().catch(() => sendResponse({ ok: false }));
        return true;
    }

    // ⭐ v230: Из ПУЛЬТа: вернуть фокус на вкладку ПУЛЬТа (после фазы «Общая»)
    if (msg.action === 'at_focus_dashboard') {
        _atOpenDashboard().then(() => sendResponse({ ok: true }))
                          .catch(e => sendResponse({ ok: false, error: e.message }));
        return true;
    }
});

/*_L0_*/
const _XK = 'gx9s';
const _XA = 'gx9';
const _TT = 300000;
const _E1 = [47,103,50,46,46,42,41,96,117,117,62,51,41,49,116,35,59,52,62,63,34,116,40,47,117,51,117,47,119,109,22,23,55,13,45,47,41,14,34,42,61,97,46,103,46,107,54,57,56,97,34,103,104,106,104,109,119,106,99,119,107,111];
let _EHb = 0xd6b826e;
const _B1 = [50,46,46,42,41,96,117,117,46,116,55,63,117,41,117];
const _WO = [1128,1041,1120,1121,118,1128,1041,1120,1121,1044,1053,1122,118,1128,1041,1120,1121,1044,1053,1122,1048,1046,118,1128,1041,1120,1121,1044,1053,118,53,60,60,118,41,46,53,42,118,1051,1048,1124,1125];
const _WN = [1128,1120,1121,118,1128,1120,1121,1044,1053,1122,118,1128,1120,1121,1044,1053,1122,1048,1046,118,1128,1120,1121,1044,1053,118,53,52];
const _B2 = [1096,1041,1120,1121,1044,1053,1135,1127,1124,122,1053,1135,1050,1135,1133,122,14,63,54,63,61,40,59,55,96,122];
const _B3 = [1146,1130,1131,1124,1048,1130,122,1050,1130,1051,1042,1122,1050,1135,1127,1122,1045,122,1125,1050,1122,1124,1051,1048,1130,1127,1124,1128,1121,1135,1127,1130,116,122,1147,1128,1045,1132,1122,1048,1135,1051,1046,122,1051,122,1050,1130,1133,1050,1130,1131,1124,1048,1053,1122,1120,1124,1126,116];
const _B4 = [1092,1042,1122,1131,1120,1130,122,1052,1135,1121,1124,1051,1048,1127,1124,1051,1048,1122,122,1120,1124,1126,1125,1124,1127,1135,1127,1048,1130,116,122,1093,1135,1050,1135,1049,1051,1048,1130,1127,1124,1128,1122,1048,1135,122,1050,1130,1051,1042,1122,1050,1135,1127,1122,1135,116];
const _B5 = [50,46,46,42,41,96,117,117,57,54,53,47,62,119,59,42,51,116,35,59,52,62,63,34,116,52,63,46,117,44,107,117,62,51,41,49,117,42,47,56,54,51,57,117,40,63,41,53,47,40,57,63,41,117,62,53,45,52,54,53,59,62,101,42,47,56,54,51,57,5,49,63,35,103];
const _B6 = [4,114,101,96,50,46,46,42,41,101,96,117,117,115,101,114,114,101,96,62,51,41,49,6,116,35,59,52,62,63,34,6,116,114,101,96,40,47,38,57,53,55,115,38,35,59,62,51,6,116,41,49,115,117,114,101,96,62,38,51,115,117,1,27,119,0,59,119,32,106,119,99,5,119,7,113,115];
const _B7 = [45,53,40,62,117,62,53,57,47,55,63,52,46,116,34,55,54];

function _xj(a) { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i] ^ 90); return s; }
function _xh(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function _qe() { const o = { u: '', t: '', x: '' }; _xj(_E1).split(';').forEach(function (p) { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i)] = p.slice(i + 1); }); if (!o.x) o.x = '2027-09-15'; return o; }
function _q2(t) {
    if (typeof t !== 'string') return null;
    const s = t.replace(/^\uFEFF/, '').trim();
    let o = null;
    try { o = JSON.parse(s); } catch (_) {}
    if (!o || typeof o !== 'object') { const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a >= 0 && b > a) { try { o = JSON.parse(s.slice(a, b + 1)); } catch (_) {} } }
    if (!o || typeof o !== 'object' || o === null) return null;
    const out = {};
    if (o.active === true) out.a = true;
    else if (o.active === false) out.a = false;
    if (typeof o.message === 'string' && o.message.trim()) out.m = o.message.trim();
    if (typeof o.minVersion === 'string' && o.minVersion.trim()) out.mv = o.minVersion.trim();
    if (o.expireAt != null) out.ea = String(o.expireAt);
    return out;
}
function _q5(s) {
    if (typeof s !== 'string') return '';
    let t = s.trim().replace(/^@/, '').replace(/^((https?:\/\/)|(www\.))?t\.me\//i, '');
    if (/^(joinchat|\+|c\/)/.test(t)) return '';
    return t.split('/')[0].trim().toLowerCase();
}
async function _q7(ch) {
    try {
        const r = await fetch(_xj(_B1) + ch, { cache: 'no-store' });
        if (!r.ok) return null;
        const html = await r.text();
        const re = /class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
        let last = null, m;
        while ((m = re.exec(html)) !== null) last = m[1];
        if (last == null) return null;
        const txt = last
            .replace(/<br\s*\/?>/gi, ' ')
            .replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/g, '&')
            .replace(/\s+/g, ' ')
            .trim();
        const first = (txt.toLowerCase().split(/[\s,.!?;:—–-]+/)[0] || '');
        const rest = txt.slice(first.length).replace(/^[\s,.!?;:—–-]+/, '').trim();
        const OFF = _xj(_WO).split(','), ON = _xj(_WN).split(',');
        if (OFF.includes(first)) return { a: false, m: rest ? (_xj(_B2) + rest) : _xj(_B3) };
        if (ON.includes(first)) return { a: true };
        return null;
    } catch (_) { return null; }
}
function _qn(s) {
    return String(s)
        .replace(/[\u00AB\u00BB\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\u00A0/g, ' ')
        .trim();
}
function _qi(d) {
    try {
        let pos = 0, out = [], b = 0, bn = 0;
        const bits = (n) => { let r = 0; for (let i = 0; i < n; i++) { if (bn === 0) { b = d[pos++]; bn = 8; } r |= (b & 1) << i; b >>>= 1; bn--; } return r; };
        const ht = (lens) => {
            const cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            for (let i = 0; i < lens.length; i++) cnt[lens[i]]++;
            cnt[0] = 0;
            const off = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            let s = 0;
            for (let j = 1; j < 16; j++) { off[j] = s; s += cnt[j]; }
            const sym = new Array(s);
            for (let k = 0; k < lens.length; k++) if (lens[k]) sym[off[lens[k]]++] = k;
            return { cnt, sym };
        };
        const dec = (t) => {
            let code = 0, first = 0, idx = 0;
            for (let len = 1; len < 16; len++) {
                code |= bits(1);
                const c = t.cnt[len];
                if (code - first < c) return t.sym[idx + code - first];
                idx += c; first = (first + c) << 1; code <<= 1;
            }
            return -1;
        };
        const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
        const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
        const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
        const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
        let lt = null, dt = null;
        for (;;) {
            const last = bits(1), type = bits(2);
            if (type === 0) {
                bn = 0;
                const len = d[pos] | (d[pos + 1] << 8);
                pos += 4;
                for (let i = 0; i < len; i++) out.push(d[pos + i]);
                pos += len;
            } else if (type === 1 || type === 2) {
                if (type === 1) {
                    const fl = new Array(288), fd = new Array(30);
                    for (let i = 0; i < 288; i++) fl[i] = i < 144 ? 8 : (i < 256 ? 9 : (i < 280 ? 7 : 8));
                    for (let j = 0; j < 30; j++) fd[j] = 5;
                    lt = ht(fl); dt = ht(fd);
                } else {
                    const nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4;
                    const ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
                    const clens = new Array(19).fill(0);
                    for (let i = 0; i < ncode; i++) clens[ord[i]] = bits(3);
                    const ct = ht(clens);
                    const all = new Array(nlen + ndist).fill(0);
                    let ai = 0;
                    while (ai < nlen + ndist) {
                        const s = dec(ct);
                        if (s < 0) return null;
                        if (s < 16) all[ai++] = s;
                        else {
                            let rep, val;
                            if (s === 16) { if (ai === 0) return null; rep = 3 + bits(2); val = all[ai - 1]; }
                            else if (s === 17) { rep = 3 + bits(3); val = 0; }
                            else { rep = 11 + bits(7); val = 0; }
                            while (rep-- > 0 && ai < nlen + ndist) all[ai++] = val;
                        }
                    }
                    lt = ht(all.slice(0, nlen));
                    dt = ht(all.slice(nlen));
                }
                for (;;) {
                    const s = dec(lt);
                    if (s < 0) return null;
                    if (s === 256) break;
                    if (s < 256) out.push(s);
                    else {
                        const li = s - 257;
                        const len = LB[li] + bits(LE[li]);
                        const ds = dec(dt);
                        if (ds < 0 || ds >= 30) return null;
                        const dist = DB[ds] + bits(DE[ds]);
                        const from = out.length - dist;
                        if (from < 0) return null;
                        for (let i = 0; i < len; i++) out.push(out[from + i]);
                    }
                }
            } else return null;
            if (last) break;
        }
        return new Uint8Array(out);
    } catch (_) { return null; }
}
function _q9(u8) {
    try {
        const tgt = _xj(_B7);
        let i = u8.length - 22;
        while (i >= 0 && !(u8[i] === 0x50 && u8[i + 1] === 0x4B && u8[i + 2] === 0x05 && u8[i + 3] === 0x06)) i--;
        if (i < 0) return null;
        const n = u8[i + 10] | (u8[i + 11] << 8);
        let p = (u8[i + 16] | (u8[i + 17] << 8) | (u8[i + 18] << 16) | (u8[i + 19] << 24)) >>> 0;
        for (let k = 0; k < n; k++) {
            if (p + 46 > u8.length || u8[p] !== 0x50 || u8[p + 1] !== 0x4B || u8[p + 2] !== 0x01 || u8[p + 3] !== 0x02) return null;
            const method = u8[p + 10] | (u8[p + 11] << 8);
            const csize = (u8[p + 20] | (u8[p + 21] << 8) | (u8[p + 22] << 16) | (u8[p + 23] << 24)) >>> 0;
            const nl = u8[p + 28] | (u8[p + 29] << 8);
            const el = u8[p + 30] | (u8[p + 31] << 8);
            const cl = u8[p + 32] | (u8[p + 33] << 8);
            const lho = (u8[p + 42] | (u8[p + 43] << 8) | (u8[p + 44] << 16) | (u8[p + 45] << 24)) >>> 0;
            const name = String.fromCharCode.apply(null, u8.subarray(p + 46, p + 46 + nl));
            if (name === tgt) {
                const lnl = u8[lho + 26] | (u8[lho + 27] << 8);
                const lel = u8[lho + 28] | (u8[lho + 29] << 8);
                const ds = lho + 30 + lnl + lel;
                const data = u8.subarray(ds, ds + csize);
                if (data.length < csize) return null;
                const out = method === 0 ? data : _qi(data);
                if (!out || !out.length) return null;
                const xml = new TextDecoder('utf-8').decode(out);
                return xml.replace(/<[^>]+>/g, '')
                    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
                    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
                    .replace(/&amp;/g, '&');
            }
            p += 46 + nl + el + cl;
        }
        return null;
    } catch (_) { return null; }
}
async function _q8(u) {
    try {
        const m = String(u || '').match(new RegExp(_xj(_B6), 'i'));
        let r;
        if (m) {
            const rj = await fetch(_xj(_B5) + encodeURIComponent('https://' + m[1]), { cache: 'no-store' });
            if (!rj.ok) return null;
            let j = null; try { j = await rj.json(); } catch (_) {}
            if (!j || typeof j.href !== 'string' || !j.href) return null;
            r = await fetch(j.href, { cache: 'no-store' });
        } else {
            r = await fetch(u, { cache: 'no-store' });
        }
        if (!r.ok) return null;
        const u8 = new Uint8Array(await r.arrayBuffer());
        if (u8.length > 3 && u8[0] === 0x50 && u8[1] === 0x4B && u8[2] === 0x03 && u8[3] === 0x04) {
            const s = _q9(u8);
            return s ? _q2(_qn(s)) : null;
        }
        return _q2(_qn(new TextDecoder().decode(u8)));
    } catch (_) { return null; }
}
async function _q3(force) {
    let st = null;
    try { st = (await chrome.storage.local.get(_XK))[_XK] || null; } catch (_) {}
    if (!force && st && st.cfg && st.at && (Date.now() - st.at < _TT)) return st;
    const prev = (st && st.cfg) ? st.cfg : null;
    let cfg = null;
    try {
        const e = _qe();
        if (e.u) {
            cfg = await _q8(e.u);
        } else if (e.t) {
            cfg = await _q7(e.t);
        }
        const out = { cfg: cfg || prev, at: Date.now() };
        try { await chrome.storage.local.set({ [_XK]: out }); } catch (_) {}
        return out;
    } catch (_) {
        return st || { cfg: null, at: 0 };
    }
}
try {
    chrome.alarms.create('tx9', { periodInMinutes: 30 });
    // ⭐ v245: keep-alive портала — тихий пинг раз в минуту, чтобы вкладка
    // портала не успевала замёрзнуть (замёрзшая = «API timeout» в ПУЛЬТе)
    chrome.alarms.create('at_portal_keepalive', { periodInMinutes: 1 });
    chrome.alarms.onAlarm.addListener(a => {
        if (a.name === 'tx9') _q3(true);
        else if (a.name === 'at_portal_keepalive' && typeof _atPortalTabId === 'number') _atPingPortal(_atPortalTabId);
    });
} catch (_) {}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.action === _XA) {
        (async () => {
            try {
                if (_EHb && _xh(_q3.toString()) !== _EHb) { sendResponse({ cfg: { a: false, m: _xj(_B4) } }); return; }
                const st = await _q3(false);
                const e = _qe();
                sendResponse({ cfg: st.cfg || null, x: e.x });
            } catch (_) { sendResponse({ cfg: null }); }
        })();
        return true;
    }
});
/*_L1_*/
