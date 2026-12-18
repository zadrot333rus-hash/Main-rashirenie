// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 06_run_batch.js [v103/v137] — строки 2702–3373 исходного content.js
// Диагностика одной задачи runTest, адаптивный предел параллельности API-запросов
// (runBatch/Этап 1/Этап 2 удалены при чистке: конвейер АВТОМАТ их заменял, вызовов не осталось)
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

function stopBatch() {
    if (CONFIG.isRunning && !CONFIG.isStopped) { CONFIG.isStopped = true; log('⏹️ Остановка...', 'warn'); disableStopButton(); }
}

// ===== ТЕСТ ОДНОЙ ЗАДАЧИ (ДИАГНОСТИКА) =====
async function runTest(taskIndex) {
    if (CONFIG.isRunning) return;
    if (CONFIG.queue.length === 0) { log('❌ Сначала загрузи tasks.json', 'error'); return; }
    if (CONFIG.scheduleMap.length === 0 && CONFIG.scheduleByDate === null) { log('❌ Сначала загрузи schedule_map.json', 'error'); return; }
    if (CONFIG.directCoords.length === 0) { log('❌ Сначала загрузи траекторию', 'error'); return; }

    createStatusOverlay();

    // Если номер не передан — спрашиваем
    if (taskIndex === undefined) {
        const input = prompt(`Какую задачу тестировать? (0 — ${CONFIG.queue.length - 1})\nОставь пустым для первой задачи.`);
        if (input === null) return;
        taskIndex = input.trim() === '' ? 0 : parseInt(input);
        if (isNaN(taskIndex) || taskIndex < 0 || taskIndex >= CONFIG.queue.length) {
            log(`❌ Неверный номер: ${input}. Должно быть 0-${CONFIG.queue.length - 1}`, 'error');
            return;
        }
    }

    const item = CONFIG.queue[taskIndex];
    if (!item) {
        log(`❌ Задача №${taskIndex} не найдена (queue.length=${CONFIG.queue.length}). Перезагрузи страницу и загрузи файлы заново!`, 'error');
        return;
    }
    log('═══════════════════════════════════════', 'batch');
    log(`🧪 ТЕСТ [${taskIndex}]: ${item.folderName || item.date + ' ' + item.time}`, 'batch');
    log('═══════════════════════════════════════', 'batch');

    // Шаг 1: Задача
    log(`\n📋 ШАГ 1 — ЗАДАЧА:`, 'batch');
    log(`   Дата: ${item.date}`, 'batch');
    log(`   Выход: ${item.exit} (тип: ${typeof item.exit})`, 'batch');
    log(`   Время: ${item.time}`, 'batch');
    log(`   Гаражный: ${item.garageNum}`, 'batch');
    log(`   Направление: ${item.direction}`, 'batch');

    // Шаг 2: Дата и расписание
    log(`\n📋 ШАГ 2 — ДАТА: ${item.date} (${CONFIG.scheduleByDate ? 'v3 per-date' : 'v1/v2 DayType'})`, 'batch');

    // Шаг 3: Интервал
    log(`\n📋 ШАГ 3 — ПОИСК ИНТЕРВАЛА:`, 'batch');
    const interval = findScheduleInterval(item.exit, item.time, item.date, item.direction);
    if (!interval) { log('❌ ТЕСТ СТОП: интервал не найден', 'error'); return; }
    log(`   Интервал: ${interval.start} — ${interval.end}`, 'batch');

    // Шаг 3.5: Ночной интервал?
    const dateISO = convertDateToISO(item.date);
    const actualDateISO = getActualDateForInterval(dateISO, interval.start);
    if (actualDateISO !== dateISO) {
        log(`   🌙 НОЧНОЙ ИНТЕРВАЛ: данные будут запрошены за ${actualDateISO} (следующий день)`, 'batch');
    }

    // Шаг 4: Маппинг
    log(`\n📋 ШАГ 4 — МАППИНГ:`, 'batch');
    const taskMapping = await loadGarageMappingForDate(dateISO);
    if (!taskMapping) { log('❌ ТЕСТ СТОП: маппинг не загружен', 'error'); return; }
    log(`   Маппинг за дату задачи (${dateISO}): ${Object.keys(taskMapping).length} гаражных номеров`, 'batch');

    // Показываем ВСЕ записи для этого garage_num
    const allEntries = taskMapping[item.garageNum];
    if (allEntries) {
        log(`   garage_num=${item.garageNum}: ${allEntries.length} записей маппинга:`, 'batch');
        for (let j = 0; j < allEntries.length; j++) {
            const e = allEntries[j];
            log(`      [${j}] tr_id=${e.trId} | bgn=${e.bgn || '—'} | end=${e.end || '—'}`, 'batch');
            // Если есть другие поля — показываем
            if (e.row) {
                const extraKeys = Object.keys(e.row).filter(k => !['garage_num', 'tr_id'].includes(k) && e.row[k]);
                if (extraKeys.length > 0) {
                    log(`          другие поля: ${extraKeys.map(k => k + '=' + e.row[k]).join(', ')}`, 'batch');
                }
            }
        }
    } else {
        log(`   garage_num=${item.garageNum}: НЕ НАЙДЕН в маппинге!`, 'error');
    }

    let trIdResult = null;
    if (actualDateISO === dateISO) {
        trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
        log(`   → Итоговый tr_id=${trIdResult ? trIdResult.trId : 'НЕ НАЙДЕН'} (поиск по времени ${item.time})`, 'batch');
    } else {
        // Ночной интервал — сначала пробуем маппинг за дату ЗАДАЧИ
        trIdResult = findTrIdForTime(taskMapping, item.garageNum, item.time, dateISO);
        if (!trIdResult) {
            const nightMapping = await loadGarageMappingForDate(actualDateISO);
            if (!nightMapping) { log('❌ ТЕСТ СТОП: маппинг не загружен (ночной)', 'error'); return; }
            log(`   Маппинг за ${actualDateISO} (ночной): ${Object.keys(nightMapping).length} гаражных номеров`, 'batch');
            trIdResult = findTrIdForTime(nightMapping, item.garageNum, item.time, actualDateISO);
            if (trIdResult) log(`   ⚠️ tr_id=${trIdResult.trId} взят из ночного маппинга ${actualDateISO} (нет в ${dateISO})`, 'batch');
        } else {
            log(`   🌙 tr_id=${trIdResult.trId} из даты задачи ${dateISO} (ночной интервал, GPS за ${actualDateISO})`, 'batch');
        }
        log(`   → Итоговый tr_id=${trIdResult ? trIdResult.trId : 'НЕ НАЙДЕН'}`, 'batch');
    }
    if (!trIdResult) { log('❌ ТЕСТ СТОП: tr_id не найден', 'error'); return; }

    // Шаг 5: API запрос — перебор tr_id с GPS
    log(`\n📋 ШАГ 5 — API ЗАПРОС (интервал + UTC+3, перебор tr_id):`, 'batch');
    const tIntSp = String(interval.start).split(':');
    const tIntEp = String(interval.end).split(':');
    const tIntEndMin = parseInt(tIntEp[0]) * 60 + parseInt(tIntEp[1]);
    const tRequestEndMin = Math.min(1439, tIntEndMin + 12);
    const tReqStartH = String(tIntSp[0]).padStart(2, '0');
    const tReqStartM = String(tIntSp[1]).padStart(2, '0');
    const tReqEndH = String(Math.floor(tRequestEndMin / 60)).padStart(2, '0');
    const tReqEndM = String(tRequestEndMin % 60).padStart(2, '0');
    const tRequestStart = `${tReqStartH}:${tReqStartM}`;
    const tRequestEnd = `${tReqEndH}:${tReqEndM}`;

    const tCandidates = trIdResult.allCandidates || [trIdResult.trId || trIdResult];
    log(`   🔀 Кандидаты tr_id: ${tCandidates.join(', ')}`, 'batch');
    let tApiData = null;
    let tGps = null;
    for (let cIdx = 0; cIdx < tCandidates.length; cIdx++) {
        const tryTrId = tCandidates[cIdx];
        log(`   [${cIdx + 1}/${tCandidates.length}] tr_id=${tryTrId}...`, 'batch');
        tApiData = await fetchGpsData(actualDateISO, tryTrId, tRequestStart, tRequestEnd);
        if (!tApiData) {
            const tFbEndMin = Math.min(1439, tIntEndMin + 15);
            const tFbEndH = String(Math.floor(tFbEndMin / 60)).padStart(2, '0');
            const tFbEndM = String(tFbEndMin % 60).padStart(2, '0');
            tApiData = await fetchGpsData(actualDateISO, tryTrId, tRequestStart, `${tFbEndH}:${tFbEndM}`);
        }
        if (tApiData) {
            tGps = extractGPS(tApiData);
            if (tGps && tGps.length > 0) {
                if (cIdx > 0) log(`   ✅ GPS найден у запасного tr_id=${tryTrId}!`, 'batch');
                break;
            }
        }
        if (cIdx < tCandidates.length - 1) {
            log(`   ⚠️ tr_id=${tryTrId} — нет GPS, пробуем следующий...`, 'batch');
        }
    }

    if (!tApiData || tApiData.length === 0) {
        log(`   ❌ Нет данных даже в расширенном диапазоне`, 'batch');
        log('❌ ТЕСТ СТОП: нет данных от API', 'error');
        return;
    }
    log(`   Получено: ${tApiData.length} записей`, 'batch');

    // Шаг 6: Сырые данные (показываем данные найденного tr_id)
    log(`\n📋 ШАГ 6 — СЫРЫЕ ДАННЫЕ: ${tApiData.length} записей`, 'batch');
    log(`   Поля: ${Object.keys(tApiData[0]).join(', ')}`, 'batch');

    // Статистика по скоростям
    const speeds = tApiData.map(r => parseFloat(r.speed) || 0);
    const validCount = tApiData.filter(r => r.location_valid === true || r.location_valid === 1).length;
    const movingCount = speeds.filter(s => s >= 8 && s <= 40).length;
    const zeroCount = speeds.filter(s => s === 0).length;
    log(`   Статистика: location_valid=${validCount}, speed=0: ${zeroCount}, speed 8-40: ${movingCount}`, 'batch');

    // Показываем записи со скоростью > 0 (если есть)
    const movingRecords = tApiData.filter(r => parseFloat(r.speed) > 0);
    if (movingRecords.length > 0) {
        log(`   Записи со speed>0 (${movingRecords.length} шт):`, 'batch');
        for (let i = 0; i < Math.min(10, movingRecords.length); i++) {
            const r = movingRecords[i];
            log(`   event_time=${r.event_time} speed=${r.speed} lon=${r.lon} lat=${r.lat} location_valid=${r.location_valid}`, 'batch');
        }
        if (movingRecords.length > 10) log(`   ... и ещё ${movingRecords.length - 10}`, 'batch');
    } else {
        log(`   ❌ ВСЕ записи speed=0 — автобус стоял на месте!`, 'batch');
    }

    // Показываем первые 3 и последние 3 записи (сырые)
    log(`   Первые 3 записи:`, 'batch');
    for (let i = 0; i < Math.min(3, tApiData.length); i++) {
        const r = tApiData[i];
        log(`   [${i}] event_time=${r.event_time} speed=${r.speed} lon=${r.lon} lat=${r.lat} location_valid=${r.location_valid}`, 'batch');
    }
    log(`   Последние 3 записи:`, 'batch');
    for (let i = Math.max(0, tApiData.length - 3); i < tApiData.length; i++) {
        const r = tApiData[i];
        log(`   [${i}] event_time=${r.event_time} speed=${r.speed} lon=${r.lon} lat=${r.lat} location_valid=${r.location_valid}`, 'batch');
    }

    // Шаг 7: extractGPS
    log(`\n📋 ШАГ 7 — EXTRACT GPS: ${tGps ? tGps.length : 0} точек (location_valid=true)`, 'batch');
    if (tGps && tGps.length > 0) {
        log(`   Первые 5:`, 'batch');
        for (let i = 0; i < Math.min(5, tGps.length); i++) {
            log(`   [${i}] time=${tGps[i].time} speed=${tGps[i].speed} lng=${tGps[i].lng} lat=${tGps[i].lat}`, 'batch');
        }
    }

    // Шаг 8: Рисуем
    if (tGps && tGps.length > 0) {
        log(`\n📋 ШАГ 8 — РИСОВАНИЕ (логика выбора точки):`, 'batch');
        // ⭐ v207: drawAndDownload теперь бросает ошибку, если тайлы карты не загрузились — ловим
        try { await drawAndDownload(tGps, item.garageNum, item, interval); }
        catch (err) { log(`❌ Ошибка рисования: ${err.message}`, 'error'); }
    } else {
        log(`\n❌ ТЕСТ СТОП: ни один tr_id не дал GPS (${tCandidates.join(', ')})`, 'error');
    }

    log('═══════════════════════════════════════', 'batch');
    log('🧪 ТЕСТ ЗАВЕРШЁН', 'batch');
    log('═══════════════════════════════════════', 'batch');
}

// ===== АДАПТИВНЫЙ ПРЕДЕЛ ПАРАЛЛЕЛЬНОСТИ API-ЗАПРОСОВ =====
// Помогает конвейеру АВТОМАТ (модули 09/12): параллельная скачка GPS-треков.
// но это всё равно лучше, чем ждать 15 последовательных батчей по 100 запросов.
function getAdaptiveConcurrency(n){return n<50?20:n<150?40:60}  // ⭐ v32: увеличены пороги
