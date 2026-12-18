// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 16_init_v138.js [v138/v142/v148] — строки 16276–16821 исходного content.js
// Оптимизация PNG, кэш проекций, пост-батч валидация, очистка IndexedDB v142, финальная инициализация _xi()
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ═══════════════════════════════════════════════════════════════════════
//  v138: ОПТИМИЗАЦИЯ PNG + ПАРАЛЛЕЛЬНАЯ ВАЛИДАЦИЯ
// ═══════════════════════════════════════════════════════════════════════
// Две самые времязатратные операции (по результатам тестов пользователя):
//   1. Рисовка PNG файлов
//   2. Закидывание валидации + пересчёт рейсов
//
// v138.1 — КЭШ ПРОЕКЦИИ МАРШРУТА + drawAndDownloadFast
// v138.2 — ПАРАЛЛЕЛЬНАЯ ВАЛИДАЦИЯ + ПЕРЕСЧЁТ
// v138.3 — ПОСТ-БАТЧЕВАЯ ВАЛИДАЦИЯ в plRunBatchParallel
// ═══════════════════════════════════════════════════════════════════════

// ─── v138.1: Кэш проекций маршрута ──────────────────────────────────────
// Ключ: "route|directCount|reverseCount|stopsDirectCount|stopsReverseCount"
// Значение: bProjObj (параметры проекции + пререндер остановок в offscreen canvas)
const _plProjCache = new Map();
const _PL_PROJ_CACHE_MAX = 30; // ~30 маршрутов в памяти

// Загрузить траекторию для маршрута, если она ещё не загружена
async function _plEnsureTrajectoryLoaded(route) {
    if (CONFIG.directCoords && CONFIG.directCoords.length > 0) return true;
    // Ищем траекторию через PIPELINE.trajDir или BATCH.trajDir
    const trajDir = (typeof PIPELINE !== 'undefined' && PIPELINE.trajDir) ? PIPELINE.trajDir
                : (typeof BATCH !== 'undefined' && BATCH.trajDir) ? BATCH.trajDir : null;
    if (!trajDir) return false;

    try {
        // ⭐ v192: читаем ОДИН раз (толерантный парсер уже внутри batchReadTrajectory)
        const _trajD = await batchReadTrajectory(trajDir, route, 'main');
        const _trajR = await batchReadTrajectory(trajDir, route, 'back');
        const hasDirect = _trajD !== null;
        const hasReverse = _trajR !== null;
        const hasRing = !hasDirect && !hasReverse && await batchReadTrajectory(trajDir, route, 'ring') !== null;

        CONFIG.directCoords = _trajD || [];
        CONFIG.reverseCoords = _trajR || [];
        if (hasRing && !hasDirect) {
            CONFIG.directCoords = await batchReadTrajectory(trajDir, route, 'ring') || [];
            CONFIG.singleDirection = true;
        } else {
            CONFIG.singleDirection = hasRing;
        }
        return CONFIG.directCoords.length > 0 || CONFIG.reverseCoords.length > 0;
    } catch (e) {
        log(`⚠️ _plEnsureTrajectoryLoaded(${route}): ${e.message}`, 'warn');
        return false;
    }
}

// Построить bProjObj для текущего CONFIG.directCoords/reverseCoords/stopsDirect/stopsReverse
// Код почти идентичен pipeline lines 6750-6851, но вынесен для переиспользования
function _plBuildProjObj() {
    if (!CONFIG.directCoords || CONFIG.directCoords.length === 0) return null;

    const bAllCoords = CONFIG.directCoords.concat(CONFIG.reverseCoords || []);
    let bMinLat=90, bMaxLat=-90, bMinLng=180, bMaxLng=-180;
    for (const c of bAllCoords) {
        if (c[1]<bMinLat) bMinLat=c[1];
        if (c[1]>bMaxLat) bMaxLat=c[1];
        if (c[0]<bMinLng) bMinLng=c[0];
        if (c[0]>bMaxLng) bMaxLng=c[0];
    }
    const bPad=0.12, bLatR=bMaxLat-bMinLat, bLngR=bMaxLng-bMinLng;
    bMinLat-=bLatR*bPad; bMaxLat+=bLatR*bPad; bMinLng-=bLngR*bPad; bMaxLng+=bLngR*bPad;
    const bCLat=(bMinLat+bMaxLat)/2, bCLng=(bMinLng+bMaxLng)/2;
    const bW=window.innerWidth, bH=window.innerHeight, bLatRad=Math.PI/180;
    const bZoom=_adaptiveZoom(bMinLat, bMaxLat, bMinLng, bMaxLng, bW, bH);
    const bMapN=Math.pow(2,bZoom);
    const bTileCX=((bCLng+180)/360)*bMapN*256;
    const bTileCY=((1-Math.log(Math.tan(bCLat*bLatRad)+1/Math.cos(bCLat*bLatRad))/Math.PI)/2)*bMapN*256;
    const bHalfW=bW/2, bHalfH=bH/2;
    const bProject = (lng,lat) => ({
        x: ((lng+180)/360)*bMapN*256 - bTileCX + bHalfW,
        y: ((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN*256 - bTileCY + bHalfH
    });
    const bDirectPixels = CONFIG.directCoords.map(([lng,lat]) => bProject(lng,lat));
    const bReversePixels = (CONFIG.reverseCoords && CONFIG.reverseCoords.length > 0)
        ? CONFIG.reverseCoords.map(([lng,lat]) => bProject(lng,lat)) : null;
    const bProjectedSegs = [];
    for (let i=0; i<bDirectPixels.length-1; i++) bProjectedSegs.push([bDirectPixels[i], bDirectPixels[i+1]]);
    if (bReversePixels) for (let i=0; i<bReversePixels.length-1; i++) bProjectedSegs.push([bReversePixels[i], bReversePixels[i+1]]);
    const bRLats=CONFIG.directCoords.map(c=>c[1]), bRLngs=CONFIG.directCoords.map(c=>c[0]);
    const bBoundsLat=[Math.min(...bRLats)-0.05, Math.max(...bRLats)+0.05];
    const bBoundsLng=[Math.min(...bRLngs)-0.05, Math.max(...bRLngs)+0.05];

    const bDpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const bTileSuffix = '';
    const bTileXS=Math.floor(((bMinLng+180)/360)*bMapN);
    const bTileXE=Math.floor(((bMaxLng+180)/360)*bMapN);
    const bLat2tY=(lat)=>Math.floor(((1-Math.log(Math.tan(lat*bLatRad)+1/Math.cos(lat*bLatRad))/Math.PI)/2)*bMapN);
    const bTileYS=bLat2tY(bMaxLat), bTileYE=bLat2tY(bMinLat);

    const bProjObj = {
        directPixels: bDirectPixels,
        reversePixels: bReversePixels,
        projectedSegs: bProjectedSegs,
        boundsLat: bBoundsLat,
        boundsLng: bBoundsLng,
        project: bProject,
        zoom: bZoom,
        mapN: bMapN,
        W: bW,
        H: bH,
        tileXS: bTileXS,
        tileXE: bTileXE,
        tileYS: bTileYS,
        tileYE: bTileYE,
        _tileSuffix: bTileSuffix,
        _dpr: bDpr,
        _stopsCanvas: null,
        _stopsCanvasRev: null,
        _stopsPx: null
    };

    // ⭐ v32: Пререндер ОБЕИХ наборов остановок — красные + синие
    if ((CONFIG.stopsDirect && CONFIG.stopsDirect.length > 0) || (CONFIG.stopsReverse && CONFIG.stopsReverse.length > 0)) {
        try {
            const _stopsCanvas = document.createElement('canvas');
            _stopsCanvas.width = bW * bDpr;
            _stopsCanvas.height = bH * bDpr;
            const _sCtx = _stopsCanvas.getContext('2d');
            _sCtx.scale(bDpr, bDpr);
            _sCtx.imageSmoothingEnabled = true;
            _sCtx.imageSmoothingQuality = 'high';
            const _stopsPx = [];
            // Прямые — красные
            for (let si = 0; si < (CONFIG.stopsDirect || []).length; si++) {
                const s = CONFIG.stopsDirect[si];
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) { _stopsPx.push(null); continue; }
                const sp = bProject(s.lng, s.lat);
                if (isNaN(sp.x) || isNaN(sp.y)) { _stopsPx.push(null); continue; }
                _stopsPx.push(sp);
                _drawBusStopMarker(_sCtx, sp.x, sp.y, false);
                if (si < 5 && s.name) _drawStopLabel(_sCtx, sp.x, sp.y, s.name, false);
            }
            // Обратные — синие
            for (let si = 0; si < (CONFIG.stopsReverse || []).length; si++) {
                const s = CONFIG.stopsReverse[si];
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                const sp = bProject(s.lng, s.lat);
                if (isNaN(sp.x) || isNaN(sp.y)) continue;
                _drawBusStopMarker(_sCtx, sp.x, sp.y, true);
                if (si < 5 && s.name) _drawStopLabel(_sCtx, sp.x, sp.y, s.name, true);
            }
            bProjObj._stopsCanvas = _stopsCanvas;
            bProjObj._stopsPx = _stopsPx;
        } catch (e) {
            log(`⚠️ Пререндер остановок не удался: ${e.message}`, 'warn');
        }
    }

    return bProjObj;
}

// Предзагрузить тайлы маршрута в tileCache (вызывается один раз на маршрут)
async function _plPreloadTiles(proj) {
    const bSubs = ['a', 'b', 'c'];
    const allTiles = [];
    for (let tx=proj.tileXS; tx<=proj.tileXE; tx++)
        for (let ty=proj.tileYS; ty<=proj.tileYE; ty++)
            allTiles.push({tx, ty, key: `${proj.zoom}/${tx}/${ty}`});

    // Пачками по 20 параллельно
    for (let b=0; b<allTiles.length; b+=20) {
        await Promise.all(allTiles.slice(b, b+20).map(async ({tx, ty, key}) => {
            const fullKey = key + proj._tileSuffix;
            if (tileCache.has(fullKey)) return;
            try {
                const img = await new Promise((res, rej) => {
                    const i = new Image();
                    i.crossOrigin = 'Anonymous';
                    i.onload = () => res(i);
                    i.onerror = rej;
                    i.src = `https://${bSubs[Math.floor(Math.random()*3)]}.tile.openstreetmap.org/${fullKey}.png`;
                });
                if (tileCache.size >= TILE_MAX) tileCache.delete(tileCache.keys().next().value);
                tileCache.set(fullKey, img);
            } catch (e) { /* skip */ }
        }));
    }
}

// Получить (с кэшем) проекцию для маршрута
async function _plGetRouteProjection(item) {
    const opts = plLoadParallelOpts();
    if (!opts.fastDrawing) return null;

    const route = String(item.route || '');
    if (!route) return null;

    // Загрузить траекторию если нужно
    const trajOk = await _plEnsureTrajectoryLoaded(route);
    if (!trajOk) return null;

    // Загрузить остановки
    loadStopsForRoute(route);

    // Ключ кэша: route + длина траектории + длина остановок
    const cacheKey = `${route}|${CONFIG.directCoords.length}|${(CONFIG.reverseCoords||[]).length}|${(CONFIG.stopsDirect||[]).length}|${(CONFIG.stopsReverse||[]).length}|${window.innerWidth}x${window.innerHeight}`;

    if (_plProjCache.has(cacheKey)) {
        return _plProjCache.get(cacheKey);
    }

    // Построить новую проекцию
    const proj = _plBuildProjObj();
    if (!proj) return null;

    // Предзагрузить тайлы (без блокировки)
    await _plPreloadTiles(proj);

    // Сохранить в кэш (LRU)
    if (_plProjCache.size >= _PL_PROJ_CACHE_MAX) {
        _plProjCache.delete(_plProjCache.keys().next().value);
    }
    _plProjCache.set(cacheKey, proj);

    log(`🗺️ v138: проекция для "${route}" построена и закэширована (zoom=${proj.zoom}, stops=${(CONFIG.stopsDirect||[]).length}+${(CONFIG.stopsReverse||[]).length})`, 'debug');

    return proj;
}

// ─── v138.2: Параллельная валидация ─────────────────────────────────────
// Обрабатывает несколько рейсовых папок одновременно (concurrency 4)
async function orgRunValidationParallel(targetHandleId, valHandleId, valMap, route, dateStr) {
    if (!valMap || Object.keys(valMap).length === 0) return;
    await v208_ensureMarks();   // ⭐ v208: гос номера из «Отметок выхода» (лениво, один раз)
    const routeStr = String(route);
    // ⭐ v259: реальная папка даты на диске («дата» ИЛИ «дата (N пр., M обр.)») —
    //   раньше пересчитанные папки валидация молча пропускала
    const dateDirName = await orgResolveDateDirName(targetHandleId, routeStr, dateStr, true);
    let vp = 0, vn = 0;
    const CONCURRENCY = 4;

    try {
        let tripFolders = [];
        try {
            const dateEntries = await orgReadDir(targetHandleId, [routeStr, dateDirName]);
            tripFolders = dateEntries.filter(e => e.kind === 'directory');
        } catch (e) { return; }

        // Сначала — фильтруем и готовим задачи
        const tasks = [];
        for (const tf of tripFolders) {
            const tripName = tf.name;
            if (tripName.includes('нет вал')) continue;
            const hasNt = tripName.includes(' нет тр');
            const exitNum = _extractExitNum(tripName);
            if (!exitNum) continue;
            const valKey = `${dateStr}|${exitNum}|${routeStr}`;
            const valEntry = valMap[valKey];
            tasks.push({ tripName, hasNt, exitNum, valEntry });
        }

        // Параллельная обработка с лимитом
        let idx = 0;
        async function processOne() {
            while (idx < tasks.length) {
                const curIdx = idx++;
                const { tripName, hasNt, exitNum, valEntry } = tasks[curIdx];

                if (valEntry) {
                    const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                    const destXlsxName = `${xlsxBase}.xlsx`;
                    try {
                        const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                        const alreadyHas = tripFiles.some(f => f.name === destXlsxName);
                        if (!alreadyHas) {
                            const data = await orgReadFile(valHandleId, valEntry.filePath);
                            await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, destXlsxName], data);
                            vp++;
                        }
                    } catch (e) { /* skip */ }
                } else {
                    const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                    const noValName = `${xlsxBase} нет вал.xlsx`;
                    // ⭐ v208: строка рейса — дата, маршрут «А_NNN», выход, гос номер из отметок
                    const _dPure = (String(dateStr).match(/^(\d{2}\.\d{2}\.\d{4})/) || [])[1] || String(dateStr);
                    const _dirL = /(?:^|\s)обр(?=\s|$)/.test(tripName) ? 'Б' : (/(?:^|\s)пр(?=\s|$)/.test(tripName) ? 'А' : '');
                    const _gos = v208_lookupGos(_dPure, routeStr, exitNum, _dirL);
                    const _noValInfo = { date: _dPure, route: routeStr, exit: exitNum, gos: _gos };
                    try {
                        const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                        const alreadyHas = tripFiles.some(f => f.name === noValName);
                        if (!alreadyHas) {
                            const placeholder = _createNoValXlsxBlob(_noValInfo);
                            await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], placeholder);
                            vn++;
                        } else {
                            // ⭐ v208: старый «нет вал.xlsx» мог остаться ПУСТЫМ (v207 и раньше) —
                            //   перезаписываем с данными, чтобы не удалять руками
                            try {
                                const oldBytes = new Uint8Array(await orgReadFile(targetHandleId, [routeStr, dateDirName, tripName, noValName]));
                                if (!_novalXlsxHasRows(oldBytes)) {
                                    await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], _createNoValXlsxBlob(_noValInfo));
                                    vn++;
                                }
                            } catch (_) { /* skip */ }
                        }
                    } catch (e) { /* skip */ }

                    if (!tripName.includes('нет вал')) {
                        // ⭐ v212 FIX: суффикс вставляется ПЕРЕД хвостом «(рейс N)» —
                        //   «… (рейс 2) нет вал» не разбиралось парсером и рейс
                        //   выпадал из счёта сверки с планом
                        const _tail212 = (tripName.match(/\s+\(рейс\s+\d+\)\s*$/) || [''])[0];
                        const _base212 = _tail212 ? tripName.slice(0, tripName.length - _tail212.length) : tripName;
                        let newName;
                        if (hasNt) newName = _base212.replace(' нет тр', ' нет тр и нет вал') + _tail212;
                        else newName = _base212 + ' нет вал' + _tail212;
                        try {
                            await orgRenameDir(targetHandleId, [routeStr, dateDirName], tripName, newName);
                            // ⭐ v212: журнал правок — рейс изменён валидацией
                            RJ.rec(routeStr, 'changed', dateStr,
                                `${dateStr}/${tripName} → ${newName} — ${hasNt ? 'нет трека и нет валидации' : 'нет валидации'}`);
                        } catch (e) { /* skip */ }
                    }
                }
            }
        }

        const runners = [];
        for (let i = 0; i < Math.min(CONCURRENCY, tasks.length); i++) runners.push(processOne());
        await Promise.all(runners);

        batchLog(`  📋 ${route}/${dateStr}: ${vp} скопировано, ${vn} нет вал`);
    } catch (e) {
        batchLog(`  ❌ Валидация ${route}/${dateStr}: ${e.message}`);
    }
}

// ─── v138.2: Параллельный пересчёт ─────────────────────────────────────
// Обрабатывает несколько папок дат одновременно (concurrency 3)
async function orgRecountRouteParallel(targetHandleId, route) {
    const CONCURRENCY = 3;
    try {
        const entries = await orgReadDir(targetHandleId, []);
        const routeDirEntries = entries.filter(e => e.kind === 'directory' && /^\d+$/.test(e.name));

        for (const de of routeDirEntries) {
            if (de.name !== String(route)) continue;

            const dateFolders = await orgReadDir(targetHandleId, [de.name]);

            // ── Шаг 1: найти и убрать дубли ──
            const dateGroups = {};
            for (const df of dateFolders) {
                if (df.kind !== 'directory') continue;
                // ⭐ v44.4: Пропускать папку "НЕТ ТР И ВАЛ" при поиске дублей дат
                if (df.name === 'НЕТ ТР И ВАЛ') continue;
                const cleanDate = df.name.replace(/\s+\(.*\)$/, '');
                if (!/^\d{2}\.\d{2}\.\d{4}/.test(cleanDate)) continue;
                if (!dateGroups[cleanDate]) dateGroups[cleanDate] = [];
                dateGroups[cleanDate].push(df.name);
            }

            for (const [cleanDate, names] of Object.entries(dateGroups)) {
                if (names.length <= 1) continue;
                const stats = [];
                // Параллельная статистика
                await Promise.all(names.map(async (n) => {
                    try {
                        const items = await orgReadDir(targetHandleId, [de.name, n]);
                        stats.push({ name: n, count: items.length, trips: items.filter(e => e.kind === 'directory').map(e => e.name) });
                    } catch (e) {
                        stats.push({ name: n, count: 0, trips: [] });
                    }
                }));
                stats.sort((a, b) => b.count - a.count);
                // Удалить дубли параллельно — ⭐ v259: сначала перенос УНИКАЛЬНЫХ рейсов
                //   в оставленную (раньше дубль удалялся ЦЕЛИКОМ — свежие папки
                //   восстановленных/переделанных рейсов гибли), затем опустевший остаток
                await Promise.all(stats.slice(1).map(async (s) => {
                    const keep = stats[0];
                    let movedN = 0;
                    for (const t of s.trips) {
                        if (keep.trips.includes(t)) continue;
                        try {
                            await _v210_copyDirRecursive(targetHandleId, [de.name, s.name, t], [de.name, keep.name, t]);
                            await orgRemove(targetHandleId, [de.name, s.name, t]);
                            movedN++;
                        } catch (e) { /* перенос не удался — рейс остаётся в дубле */ }
                    }
                    try {
                        await orgRemove(targetHandleId, [de.name, s.name]);
                        // ⭐ v212: журнал правок — удалён дубль папки даты; ⭐ v259: + перенос уникальных
                        try { await rjBeginIfNeeded(targetHandleId, de.name); } catch (_) { }
                        RJ.rec(de.name, 'deleted', cleanDate,
                            `дубль: ${de.name}/${s.name} удалён (оставлен ${keep.name}${movedN ? `, перенесено уникальных рейсов: ${movedN}` : ''})`);
                        batchLog(`  🗑️ дубль: ${de.name}/${s.name} удалён${movedN ? ` (перенесено ${movedN})` : ''}`);
                    } catch (e) { /* skip */ }
                }));
            }

            // ── Шаг 2: пересчитать (читаем свежий список один раз) ──
            const freshDateFolders = await orgReadDir(targetHandleId, [de.name]);
            const recountTasks = [];
            for (const df of freshDateFolders) {
                if (df.kind !== 'directory') continue;
                // ⭐ v44.4: Пропускать папку "НЕТ ТР И ВАЛ" при пересчёте
                if (df.name === 'НЕТ ТР И ВАЛ') continue;
                const dname = df.name;
                const cleanDate = dname.replace(/\s+\(.*\)$/, '');
                if (!/^\d{2}\.\d{2}\.\d{4}/.test(cleanDate)) continue;
                recountTasks.push({ dname, cleanDate });
            }

            // Параллельный пересчёт
            let taskIdx = 0;
            async function recountOne() {
                while (taskIdx < recountTasks.length) {
                    const cur = taskIdx++;
                    const { dname, cleanDate } = recountTasks[cur];
                    let prCount = 0, obrCount = 0, hasDir = false;
                    try {
                        const tripFolders = await orgReadDir(targetHandleId, [de.name, dname]);
                        for (const tf of tripFolders) {
                            if (tf.kind !== 'directory') continue;
                            // ⭐ v211: помеченные «нет тр и нет вал» НЕ считаем —
                            //   в конце прогона они уедут в «НЕТ ТР И ВАЛ»
                            if (_v211_isNoTrackNoVal(tf.name)) continue;
                            // ⭐ v209: направление с учётом «(рейс N)» и суффиксов валидации
                            const dir = _v209_tripDirOf(tf.name);
                            if (dir) {
                                hasDir = true;
                                if (dir === 'пр') prCount++;
                                else obrCount++;
                            }
                        }
                    } catch (e) { continue; }

                    let newName;
                    if (hasDir && (prCount > 0 || obrCount > 0)) {
                        const parts = [];
                        if (prCount > 0) parts.push(prCount + ' пр.');
                        if (obrCount > 0) parts.push(obrCount + ' обр.');
                        newName = cleanDate + ' (' + parts.join(', ') + ')';
                    } else {
                        try {
                            const items = await orgReadDir(targetHandleId, [de.name, dname]);
                            // ⭐ v211: помеченные «нет тр и нет вал» не считаем
                            const totalCount = (items || []).filter(e => !(e.kind === 'directory' && _v211_isNoTrackNoVal(e.name))).length;
                            newName = cleanDate + ' (' + totalCount + ')';
                        } catch (e) { continue; }
                    }

                    // ⭐ v44.2: Принудительный пересчёт — всегда переименовываем
                    batchLog(`  📊 ${de.name}/${dname}: ${prCount} пр, ${obrCount} обр → ${newName}${newName === dname ? ' (без изменений)' : ''}`);
                    if (newName !== dname) {
                        const alreadyExists = freshDateFolders.some(e => e.name === newName && e.kind === 'directory');
                        if (alreadyExists) continue;
                        try {
                            await orgRenameDir(targetHandleId, [de.name], dname, newName);
                            batchLog(`  📁 ${de.name}/${dname} → ${newName}`);
                        } catch (e) { /* skip */ }
                    }
                }
            }
            const runners = [];
            for (let i = 0; i < Math.min(CONCURRENCY, recountTasks.length); i++) runners.push(recountOne());
            await Promise.all(runners);
        }
        batchLog(`  📁 Пересчёт ${route}: готово`);
    } catch (e) {
        batchLog(`  ❌ Пересчёт ${route}: ${e.message}`);
    }
}

// ─── v138.3: Пост-батчевая валидация (вызывается из plRunBatchParallel) ─
// Группирует задачи по маршрутам, для каждого маршрута:
//   1. Строит val_map (один раз)
//   2. Параллельно валидирует все даты
//   3. Параллельно пересчитывает
// Маршруты тоже обрабатываются параллельно (concurrency 2)
async function _plRunPostBatchValidation(tasks) {
    if (!tasks || tasks.length === 0) return;
    const opts = plLoadParallelOpts();
    if (!opts.runPostValidation) return;

    // Группируем по route
    const routeMap = {};
    for (const t of tasks) {
        const r = String(t.route || '');
        if (!r) continue;
        if (!routeMap[r]) routeMap[r] = new Set();
        if (t.date) routeMap[r].add(t.date);
    }
    const routes = Object.keys(routeMap);
    if (routes.length === 0) return;

    log(`\n📋 v138: ПОСТ-БАТЧ ВАЛИДАЦИЯ — ${routes.length} маршрутов`, 'batch');
    const t0 = Date.now();

    const valHandleId = (typeof ORG !== 'undefined' && ORG.valDir) ? ORG.valDir.handleId : null;

    // Обрабатываем маршруты с ограничением параллельности (2 маршрута одновременно)
    const ROUTE_CONCURRENCY = 2;
    let routeIdx = 0;

    async function processRoute() {
        while (routeIdx < routes.length) {
            const cur = routeIdx++;
            const route = routes[cur];
            const dates = [...routeMap[route]];

            try {
                // Строим val_map один раз на маршрут
                let valMap = {};
                if (valHandleId) {
                    valMap = await _buildValMap(valHandleId);
                    log(`📋 [${route}] Валидация: ${dates.length} дат (par=${opts.parallelValidation})`, 'batch');

                    // Даты — параллельно (3 одновременно)
                    if (opts.parallelValidation) {
                        let dateIdx = 0;
                        async function procDate() {
                            while (dateIdx < dates.length) {
                                const di = dateIdx++;
                                await orgRunValidationParallel(
                                    ORG.targetDir.handleId, valHandleId, valMap, route, dates[di]
                                );
                            }
                        }
                        const dr = [];
                        for (let i = 0; i < Math.min(3, dates.length); i++) dr.push(procDate());
                        await Promise.all(dr);
                    } else {
                        for (const dateStr of dates) {
                            await orgRunValidation(ORG.targetDir.handleId, valHandleId, valMap, route, dateStr);
                        }
                    }
                }

                // Пересчёт
                log(`📁 [${route}] Пересчёт`, 'batch');
                if (opts.parallelValidation) {
                    await orgRecountRouteParallel(ORG.targetDir.handleId, route);
                } else {
                    await orgRecountRoute(ORG.targetDir.handleId, route);
                }
            } catch (e) {
                log(`❌ [${route}] ${e.message}`, 'error');
            }
        }
    }

    const runners = [];
    for (let i = 0; i < Math.min(ROUTE_CONCURRENCY, routes.length); i++) runners.push(processRoute());
    await Promise.all(runners);

    // ⭐ v212: журналы правок в папки маршрутов (переименования валидации,
    //   дубли дат и пр. этого пост-батча)
    try {
        if (ORG.targetDir) await rjFlushAll(ORG.targetDir.handleId,
            (typeof PIPELINE !== 'undefined' && PIPELINE.workDir) ? PIPELINE.workDir.handleId : null,
            (m) => log(m, 'batch'), 'пост-батч валидация');
        else RJ.reset();
    } catch (e) { }

    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    log(`🏁 v138: Пост-батч валидация завершена за ${elapsed}с`, 'batch');
}

// v143: ПОЛНЫЙ ОТКАТ day-based GPS кэша (v138.4) и предзагрузки (v139.2) — оставлен из v142.
// Удалены: _gpsDayInflight, fetchGpsDataForDayExtracted, _plPreloadGpsForBatch.
// Возвращён оригинальный interval-based подход через fetchGpsDataExtracted (как в upload/content.js).
// При первом запуске v142+ IndexedDB 'bustools_gps_cache' полностью очищается.

// ⭐ v142: АВТООЧИСТКА IndexedDB GPS кэша при первом запуске этой версии.
// Удаляет ВСЕ старые записи (включая null от v139/v140/v141) — старт с чистого листа.
// Используем localStorage флаг 'bustools_v142_gps_cache_cleared', чтобы очистка выполнилась только 1 раз.
(async () => {
    try {
        if (localStorage.getItem('bustools_v142_gps_cache_cleared') !== '1') {
            console.log('[BusTools v148] 🧹 Очистка IndexedDB bustools_gps_cache (одноразовая, v142 compat)...');
            await new Promise((resolve) => {
                try {
                    const req = indexedDB.deleteDatabase('bustools_gps_cache');
                    req.onsuccess = () => resolve();
                    req.onerror = () => resolve();
                    req.onblocked = () => resolve();
                    // Таймаут на случай если БД заблокирована — через 3с всё равно продолжаем
                    setTimeout(resolve, 3000);
                } catch (_) { resolve(); }
            });
            localStorage.setItem('bustools_v142_gps_cache_cleared', '1');
            console.log('[BusTools v148] ✅ IndexedDB bustools_gps_cache очищена');
        }
    } catch (e) {
        console.warn('[BusTools v148] Очистка IndexedDB не удалась:', e);
    }
})();

// async loader init
_xi();

log('✅ BusTools v148 загружен: GPS допуск 8px + минимум 3 точки · v148 кольцевой direction compat + Incident не брак · v146 двухпроходный matching · v145 rasp-transition · v144 AltRecovery · UI с «▼ Ещё»', 'batch');
