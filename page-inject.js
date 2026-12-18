// page-inject.js — v98 API INTERCEPTOR (⭯ v252: чистка)
// 1. Прямые API-запросы (без ExtJS)
// 2. Клик по picker-строке
// 3. ПЕРЕХВАТЧИК ВСЕХ API-запросов к /rest/jofl.getRows.aws
// ⭯ v252: блок AT_MARKS_NAV (переход на «Отметки выхода» для вкладки
//    «Браки» ПУЛЬТа, вся линия v239–v243) УДАЛЁН вместе с самой вкладкой.
//

(function () {
    // FIX (audit 4.4): защита от повторной инъекции (по образцу dir-picker.js) —
    // иначе повторный запуск патчит XHR поверх обёрток и дублирует обработку сообщений
    if (window.__garagePageInject) return;
    window.__garagePageInject = true;

    // ===== ПЕРЕХВАТЧИК API ЗАПРОСОВ =====
    // Логируем ВСЕ запросы к /rest/jofl.getRows.aws
    // чтобы определить какой метод и параметры использует приложение
    const _origOpen = XMLHttpRequest.prototype.open;
    const _origSend = XMLHttpRequest.prototype.send;
    let interceptorEnabled = false;
    let interceptedCalls = [];
    let _directApiInFlight = 0; // FIX (audit 7.4): счётчик вместо флага — нет гонки при перекрывающихся запросах

    window.addEventListener('message', function (event) {
        if (event.source !== window) return;

        // Включить/выключить перехватчик
        if (event.data && event.data.type === 'TOGGLE_API_INTERCEPTOR') {
            interceptorEnabled = !interceptorEnabled;
            if (interceptorEnabled) {
                interceptedCalls = [];
                window.postMessage({ type: 'INTERCEPTOR_STATUS', enabled: true, message: 'Перехватчик ВКЛЮЧЁН. Откройте навигационные данные в приложении.' }, '*');
            } else {
                window.postMessage({ type: 'INTERCEPTOR_STATUS', enabled: false, calls: interceptedCalls, message: 'Перехватчик ВЫКЛЮЧЁН. Перехвачено запросов: ' + interceptedCalls.length }, '*');
            }
        }

        // Очистить лог перехватчика
        if (event.data && event.data.type === 'CLEAR_INTERCEPTOR_LOG') {
            interceptedCalls = [];
            window.postMessage({ type: 'INTERCEPTOR_CLEARED' }, '*');
        }
    });

    XMLHttpRequest.prototype.open = function (method, url) {
        this._interceptUrl = url;
        return _origOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function (body) {
        if (interceptorEnabled && _directApiInFlight === 0 && this._interceptUrl && this._interceptUrl.includes('/rest/jofl.getRows.aws')) {
            try {
                // Парсим параметры из body
                const params = new URLSearchParams(body);
                const apiMethod = params.get('m') || 'unknown';
                const attrStr = params.get('attr') || '{}';
                let attrObj = {};
                try { attrObj = JSON.parse(attrStr); } catch (e) {}

                const callInfo = {
                    timestamp: new Date().toISOString(),
                    method: apiMethod,
                    attr: attrObj,
                    bodyPreview: body.substring(0, 500)
                };

                interceptedCalls.push(callInfo);

                // Отправляем в content script
                window.postMessage({
                    type: 'API_INTERCEPTED',
                    call: callInfo,
                    totalCalls: interceptedCalls.length
                }, '*');

                console.log('%c[INTERCEPTOR] API call: ' + apiMethod, 'color: #ff5722; font-weight: bold; font-size: 14px;');
                console.log('  attr:', attrObj);
            } catch (e) {
                console.error('[INTERCEPTOR] Error parsing request:', e);
            }

            // Перехватываем ответ
            const xhr = this;
            const _origOnLoad = xhr.onload;
            xhr.onload = function () {
                if (interceptorEnabled) {
                    try {
                        const respData = JSON.parse(xhr.responseText);
                        const lastCall = interceptedCalls[interceptedCalls.length - 1];
                        if (lastCall) {
                            lastCall.responseCount = Array.isArray(respData) ? respData.length : 0;
                            lastCall.responseFields = Array.isArray(respData) && respData.length > 0 ? Object.keys(respData[0]) : [];
                            // Сохраняем первые 3 записи ответа для анализа
                            lastCall.responseSample = Array.isArray(respData) ? respData.slice(0, 3) : null;
                        }
                        window.postMessage({
                            type: 'API_INTERCEPTED_RESPONSE',
                            method: lastCall ? lastCall.method : 'unknown',
                            responseCount: Array.isArray(respData) ? respData.length : 0,
                            responseFields: lastCall ? lastCall.responseFields : []
                        }, '*');
                    } catch (e) {}
                }
                if (_origOnLoad) _origOnLoad.apply(this, arguments);
            };
        }
        return _origSend.apply(this, arguments);
    };

    // ===== КЛИК ПО PICKER СТРОКЕ (через postMessage) =====
    window.addEventListener('message', function (event) {
        if (event.source !== window) return;

        if (event.data && event.data.type === 'GARAGE_CLICK_PICKER') {
            const num = String(event.data.garageNum);
            try {
                const rows = document.querySelectorAll('.x-boundlist .x-grid-row, .x-picker .x-grid-row, .x-grid-view .x-grid-row');
                let clicked = false;
                for (const row of rows) {
                    const cells = row.querySelectorAll('td');
                    for (const cell of cells) {
                        if (cell.innerText && cell.innerText.trim().includes(num)) {
                            // FIX (audit 7.5): естественный порядок событий mousedown → mouseup → click
                            row.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                            row.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                            row.click();
                            clicked = true;
                            break;
                        }
                    }
                    if (clicked) break;
                }
                window.postMessage({ type: 'GARAGE_PICKER_CLICKED', status: clicked ? 'ok' : 'not_found' }, '*');
            } catch (e) {
                window.postMessage({ type: 'GARAGE_PICKER_CLICKED', status: 'error' }, '*');
            }
        }

        // ===== ПРЯМОЙ API ЗАПРОС (из контекста страницы, с куками) =====
        if (event.data && event.data.type === 'GARAGE_DIRECT_API') {
            const xhr = new XMLHttpRequest();
            // FIX (audit 7.4): перехватчик не выключается глобально — пока идёт прямой запрос,
            // send-обёртка просто не логирует наши собственные вызовы (счётчик _directApiInFlight)
            _directApiInFlight++;

            // ⭐ v225 (ПУЛЬТ): мост принимает URL запроса. Раньше был жёстко
            // /rest/jofl.getRows.aws, но скачивателю расписаний нужен и
            // /rest/oud.round_interval_item_v2/OF_ROWS (запись OF_ROWS).
            // Безопасность: допускаются ТОЛЬКО относительные /rest/... пути с
            // «чистыми» сегментами (без '..', без '//', без чужого origin) —
            // мост не может быть использован для похода куда-либо, кроме /rest.
            var _atUrl = '/rest/jofl.getRows.aws';
            if (typeof event.data.url === 'string' && event.data.url.startsWith('/rest/')) {
                var _segs = event.data.url.split('/').slice(1);
                var _segsOk = _segs.length > 0;
                for (var si = 0; si < _segs.length && _segsOk; si++) {
                    var sg = _segs[si];
                    if (!sg || sg === '.' || sg === '..' || !/^[A-Za-z0-9._-]+$/.test(sg)) _segsOk = false;
                }
                if (_segsOk) _atUrl = event.data.url;
            }
            xhr.open('POST', _atUrl, true);
            xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
            // ⭐ v245: таймаут у XHR релея — раньше зависший запрос висел вечно
            // (ПУЛЬТ через 60 с говорил «API timeout», причину не видно).
            // 50 с < 60 с таймаута ПУЛЬТа — ошибка успеет дойти с объяснением.
            // ⭯ v245.4: ПУЛЬТ может просить КОРОТКИЙ таймаут (массовая докачка
            // кэша идёт с 30 с) — зависшая строка списка не горит 50 с
            var _tmoMs = 50000;
            if (typeof event.data.timeoutMs === 'number' && event.data.timeoutMs >= 3000 && event.data.timeoutMs <= 50000) {
                _tmoMs = Math.round(event.data.timeoutMs);
            }
            xhr.timeout = _tmoMs;

            const startTime = Date.now();
            xhr.onload = function () {
                _directApiInFlight--;
                const elapsed = Date.now() - startTime;
                // ⭐ v245: HTTP-статус и внятная причина — например, сессия
                // портала истекла и сервер отвечает заглавием вместо JSON
                if (xhr.status !== 200) {
                    window.postMessage({
                        type: 'GARAGE_DIRECT_API_RESULT',
                        reqId: event.data.reqId,
                        data: null,
                        error: 'портал ответил HTTP ' + xhr.status + ' (сессия истекла?) — обновите вкладку портала',
                        elapsed: elapsed
                    }, '*');
                    return;
                }
                try {
                    let data = JSON.parse(xhr.responseText);
                    window.postMessage({
                        type: 'GARAGE_DIRECT_API_RESULT',
                        reqId: event.data.reqId,
                        data: data,
                        count: Array.isArray(data) ? data.length : 0,
                        elapsed: elapsed
                    }, '*');
                } catch (e) {
                    window.postMessage({
                        type: 'GARAGE_DIRECT_API_RESULT',
                        reqId: event.data.reqId,
                        data: null,
                        error: 'портал вернул не JSON (сессия истекла?) — обновите вкладку портала',
                        elapsed: elapsed
                    }, '*');
                }
            };

            xhr.onerror = function () {
                _directApiInFlight--;
                window.postMessage({
                    type: 'GARAGE_DIRECT_API_RESULT',
                    reqId: event.data.reqId,
                    data: null,
                    error: 'network_error',
                    elapsed: Date.now() - startTime
                }, '*');
            };

            xhr.ontimeout = function () {
                _directApiInFlight--;
                window.postMessage({
                    type: 'GARAGE_DIRECT_API_RESULT',
                    reqId: event.data.reqId,
                    data: null,
                    error: 'портал не ответил за ' + Math.round(_tmoMs / 1000) + ' с (сеть?) — повторите, это лечится само',
                    elapsed: Date.now() - startTime
                }, '*');
            };

            xhr.send(event.data.body);
        }
        // ⭯ v252: переход на «Отметки выхода» (AT_MARKS_NAV, вкладка
        // «Браки» ПУЛЬТа) УДАЛЁН вместе с самой вкладкой.
    

    });

})();
