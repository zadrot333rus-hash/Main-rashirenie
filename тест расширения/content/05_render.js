// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 05_render.js [v112/v122/v204] — строки 1711–2701 исходного content.js
// Отрисовка карты: маркеры остановок, базовая и быстрая отрисовка, факт-начало рейса, фильтрация точек по скорости
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ===== ОТРИСОВКА =====

// v122: Маркер остановки в стиле Яндекс — синий скруглённый квадрат с белым автобусом
function _drawBusStopMarker(ctx, cx, cy, isRev) {
    const sq = 5.5; // половина стороны → 11×11 маркер
    const size = sq * 2;
    // Тень
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 1;
    ctx.shadowOffsetX = 0.5;
    ctx.shadowOffsetY = 0.5;
    // Синий/красный скруглённый квадрат (фон маркера)
    const bg = isRev ? '#64B5F6' : '#EF5350';
    const border = isRev ? '#1E88E5' : '#C62828';
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(cx - sq, cy - sq, size, size, 2);
    ctx.fill();
    ctx.restore();
    // Рамка
    ctx.strokeStyle = border;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.roundRect(cx - sq, cy - sq, size, size, 2);
    ctx.stroke();
    // Белая точка в центре (вместо автобуса — для маленького размера)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();
}

// ⭐ v133: Подпись названия остановки (только при высоком zoom — иначе будет каша).
// Размер и фон подстраиваются, чтобы текст был читаем.
function _drawStopLabel(ctx, cx, cy, name, isRev) {
    if (!name || zoom_level_for_labels === undefined || zoom_level_for_labels < 16) return;
    ctx.save();
    ctx.font = 'bold 11px sans-serif';
    const metrics = ctx.measureText(name);
    const padX = 4, padY = 2;
    const w = metrics.width + padX * 2;
    const h = 14 + padY * 2;
    // Позиция: справа от маркера, чуть выше
    const bx = cx + 12;
    const by = cy - h / 2;
    // Фон
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = isRev ? '#1E88E5' : '#C62828';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, h, 3);
    ctx.fill();
    ctx.stroke();
    // Текст
    ctx.fillStyle = '#1a1a1a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, bx + padX, by + h / 2);
    ctx.restore();
}
let zoom_level_for_labels = 0; // устанавливается в drawAndDownloadFast перед отрисовкой остановок

// ⭐ v133: Адаптивный zoom — для коротких маршрутов zoom выше (детальнее),
// для длинных — ниже (чтобы весь маршрут влез). Диапазон 13-17.
// Основано на длине маршрута в км (приблизительно, по bounds).
// ⭐ v136: memoization — для одного маршрута в batch-режиме (100+ задач) zoom не меняется,
// тригонометрические расчёты кэшируются по хэшу bounds.
const _adaptiveZoomCache = new Map();
const _ADAPTIVE_ZOOM_CACHE_MAX = 100;
function _adaptiveZoom(minLat, maxLat, minLng, maxLng, canvasW, canvasH) {
    // Хэш по bounds с округлением до 4 знаков — этого достаточно для точности zoom.
    // canvasW/canvasH почти всегда константны в одной сессии.
    const key = `${minLat.toFixed(4)}_${maxLat.toFixed(4)}_${minLng.toFixed(4)}_${maxLng.toFixed(4)}_${canvasW}x${canvasH}`;
    if (_adaptiveZoomCache.has(key)) return _adaptiveZoomCache.get(key);
    const latRad = Math.PI / 180;
    const cLat = (minLat + maxLat) / 2;
    // Длина маршрута в км (приблизительно)
    const latKm = (maxLat - minLat) * 111.32;
    const lngKm = (maxLng - minLng) * 111.32 * Math.cos(cLat * latRad);
    const routeKm = Math.sqrt(latKm * latKm + lngKm * lngKm);
    // Логарифмическая шкала: 2км → 17, 5км → 16, 10км → 15, 20км → 14, 40км → 13
    let z = Math.log2(400 / Math.max(2, routeKm)) + 9;
    // Корректировка по размеру canvas
    z = Math.min(z, Math.log2((360 / (maxLng - minLng)) * (canvasW / 256)));
    const latN = Math.PI / (Math.log(Math.tan(cLat * latRad) + 1 / Math.cos(cLat * latRad)) - Math.log(Math.tan(minLat * latRad) + 1 / Math.cos(minLat * latRad)));
    z = Math.min(z, Math.log2(latN * (canvasH / 256)));
    // Финальный clamp 13-17
    const result = Math.max(13, Math.min(17, Math.floor(z)));
    if (_adaptiveZoomCache.size >= _ADAPTIVE_ZOOM_CACHE_MAX) {
        // Удаляем самый старый элемент (первый ключ в Map)
        _adaptiveZoomCache.delete(_adaptiveZoomCache.keys().next().value);
    }
    _adaptiveZoomCache.set(key, result);
    return result;
}

// ===== v112: БЫСТРАЯ ОТРИСОВКА =====
// ⭐ v204: ФАКТ-начало рейса для ТОЧКИ НА КАРТЕ (чистая функция — тестируется).
//   Запрос оператора: «точка на карте по фактическому времени + 2 минуты от
//   начала рейса по фактическому времени» → цель выбора GPS-точки = факт + 2мин.
//   Источник факта — item.factTime:
//   · обычные задачи — «Фактическое время» строки «Общей» (FTP);
//   · punctuality-recovery / punctuality-fix — GPS-факт выезда (записывается
//     в factTime при восстановлении/подмене, см. v33.1/v204).
//   «00:00» при «дневном» плане = пустая ячейка Общей → считаем «факта нет»
//   (то же правило, что в матчере _matchRow: factMin===0 при плане 00:30–23:00).
//   Возвращает минуты от полуночи (0..1439) или null.
function v204_factStartMin(item, planMin) {
    if (!item) return null;
    const src = (item.factTime === undefined || item.factTime === null) ? '' : String(item.factTime).trim();
    const m = src.match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const min = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    if (min >= 1440) return null;                       // мусор вида 24:99
    if (min === 0 && planMin !== null && planMin !== undefined && planMin >= 30 && planMin <= 1380) return null;
    return min;
}

async function drawAndDownloadFast(gpsData, garageNum, item, interval, proj, writeBlob) {
    const { directPixels, reversePixels, projectedSegs, boundsLat, boundsLng,
            project, zoom, mapN, W, H, tileXS, tileXE, tileYS, tileYE } = proj;
    const fileNameBase = generateFileName(item);
    const direction = item.direction || "main";
    // ⭐ v125: DPI-масштаб — рендерим в (W*dpr × H*dpr) пикселей, чтобы на retina/4K скрин был резким.
    // canvas.style не задаём (он не нужен, мы не показываем canvas в DOM — сразу toBlob).
    const dpr = 1;  // ⭐ v44: было 2x
    const canvas = document.createElement('canvas');
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    // ⭐ v44: medium quality + белый фон (для JPEG)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.scale(dpr, dpr);
    let suffix = "", bestPoint = null, onRoute = false, bestPointScreen = null;
    const hasDirect = directPixels.length > 0;
    const hasReverse = reversePixels && reversePixels.length > 0;

    if (!hasDirect && !hasReverse) {
        ctx.fillStyle = '#f5f5f5'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#999'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Траектория не задана', W/2, H/2);
        suffix = " нет тр";
    } else {
        // ⭐ v125: используем @2x тайлы при dpr>=1.5 — детализация выше без существенной нагрузки.
        // Ключ тайла в кэше различается по суффиксу, поэтому 1x и 2x тайлы не конфликтуют.
        const tileSuffix = '';
        // ⭐ v207: надёжная загрузка (ретраи + таймаут + волны + зеркало OSM) вместо одной попытки.
        // Если тайлы так и не загрузились — БРОСАЕМ ошибку и НЕ сохраняем битый PNG:
        // при следующем запуске файл отсутствует → existing-check пропустит его → перегенерация.
        const tileReqs = [];
        for (let tx=tileXS; tx<=tileXE; tx++) for (let ty=tileYS; ty<=tileYE; ty++) tileReqs.push({tx,ty,key:`${zoom}/${tx}/${ty}`});
        const _ts = await loadTileSetRobust(tileReqs, tileSuffix);
        if (_ts.failed.length > 0) {
            throw new Error(`тайлы карты не загрузились (${_ts.failed.length} шт после ${TILE_CFG.waves} волн): ${_ts.failed.slice(0,3).join(', ')}${_ts.failed.length>3?'…':''}`);
        }
        const tiles = _ts.ok;

        const latRad = Math.PI/180;
        for (const tile of tiles) {
            if (!tile) continue;
            const p = project((tile.tx/mapN)*360-180, (180/Math.PI)*(2*Math.atan(Math.exp((1-(tile.ty/mapN)*2)*Math.PI))-Math.PI/2));
            ctx.drawImage(tile.img, p.x, p.y, 256, 256);
        }

        const isRev = _RE_DIRECTION.test(direction);
        // ⭐ v32: ОБЕ траектории видны одновременно
        //   Нижняя (фон) = широкая 7px, верхняя (активная) = узкая 4px
        if (isRev) {
            // Обратное активно → прямая фон (7px), обратная поверх (4px)
            if (hasDirect) { ctx.strokeStyle='#e53935'; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<directPixels.length;i++){i===0?ctx.moveTo(directPixels[i].x,directPixels[i].y):ctx.lineTo(directPixels[i].x,directPixels[i].y);} ctx.stroke(); }
            if (hasReverse) { ctx.strokeStyle='#2196f3'; ctx.lineWidth=4; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<reversePixels.length;i++){i===0?ctx.moveTo(reversePixels[i].x,reversePixels[i].y):ctx.lineTo(reversePixels[i].x,reversePixels[i].y);} ctx.stroke(); }
        } else {
            // Прямое активно → обратная фон (7px), прямая поверх (4px)
            if (hasReverse) { ctx.strokeStyle='#2196f3'; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<reversePixels.length;i++){i===0?ctx.moveTo(reversePixels[i].x,reversePixels[i].y):ctx.lineTo(reversePixels[i].x,reversePixels[i].y);} ctx.stroke(); }
            if (hasDirect) { ctx.strokeStyle='#e53935'; ctx.lineWidth=4; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); for (let i=0;i<directPixels.length;i++){i===0?ctx.moveTo(directPixels[i].x,directPixels[i].y):ctx.lineTo(directPixels[i].x,directPixels[i].y);} ctx.stroke(); }
        }

        if (gpsData && gpsData.length > 0) {
            const MAX_PX = 8, INT_TOL = 0, MIN_ROUTE_CANDIDATES = 3; // ⭐ v147: допуск 8px, минимум 3 точки
            let targetMinutes = null;
            const rawTime = String(item.time || "");
            const tp = rawTime.split(':');
            if (tp.length >= 2) targetMinutes = parseInt(tp[0])*60+parseInt(tp[1]);
            if (targetMinutes === null && item.folderName) {
                const fm = item.folderName.match(_RE_FOLDER_TIME);
                if (fm) targetMinutes = parseInt(fm[1])*60+parseInt(fm[2]);
            }

            function parseTmMin(p) { const m=p.time.match(_RE_TIME_SIMPLE); return m?parseInt(m[1])*60+parseInt(m[2]):null; }

            let iStartMin=null, iEndMin=null;
            if (interval) {
                const sp=String(interval.start).split(':'), ep=String(interval.end).split(':');
                iStartMin=parseInt(sp[0])*60+parseInt(sp[1]); iEndMin=parseInt(ep[0])*60+parseInt(ep[1]);
            }
            const isMidnight = iStartMin!==null && iEndMin!==null && iStartMin>iEndMin;

            function inInterval(tm) {
                if (iStartMin===null) return true;
                return iStartMin<=iEndMin ? (tm>=iStartMin&&tm<=iEndMin+INT_TOL) : (tm>=iStartMin||tm<=iEndMin+INT_TOL);
            }

            const priPx = (isRev&&hasReverse)?reversePixels:directPixels;
            const secPx = (isRev&&hasReverse)?directPixels:(hasReverse?reversePixels:null);
            const priSegC = priPx.length-1, secSegC = secPx?secPx.length-1:0;

            function distTr(px, pixels, segC) {
                let d=Infinity;
                for (let i=0;i<segC;i++) {const dd=distanceToSegment(px,pixels[i],pixels[i+1]); if(dd<d){d=dd;if(d<=MAX_PX)break;}}
                return d;
            }

            const candidates = [];
            // ⭐ v125: Определяем набор остановок для проверки "на конечной"
            const stopsForTermCheck = (isRev && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
            for (const p of gpsData) {
                if (p.speed<8||p.speed>40) continue;
                if (p.lat<boundsLat[0]||p.lat>boundsLat[1]||p.lng<boundsLng[0]||p.lng>boundsLng[1]) continue;
                const tm=parseTmMin(p);
                if (tm===null||!inInterval(tm)) continue;
                const px=project(p.lng,p.lat);
                let dl=distTr(px,priPx,priSegC);
                if (dl>MAX_PX&&secPx) {const d2=distTr(px,secPx,secSegC); if(d2<dl) dl=d2;}
                if (dl>MAX_PX) continue;
                p._dist=dl; p._tm=tm;
                // ⭐ v125: помечаем, находится ли точка на конечной (первая/последняя остановка)
                p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck);
                candidates.push(p);
            }

            function wDelta(t,tgt) { return isMidnight?Math.min(((t-tgt)+1440)%1440,((tgt-t)+1440)%1440):Math.abs(t-tgt); }

            // v121: фоллбэк-цель = плановое время (item.time), затем interval.start + 2мин
            const FIRST_STOP_OFFSET_FAST = 2;
            let _nearStartFast = null;
            if (iStartMin!==null) {
                _nearStartFast = (isMidnight) ? (iStartMin+FIRST_STOP_OFFSET_FAST)%1440 : iStartMin+FIRST_STOP_OFFSET_FAST;
            }
            // ⭐ v204: Цель = ФАКТ начала рейса + 2 мин (точка на карте — по
            //   фактическому времени; нет факта → прежнее правило v121).
            const FACT_POINT_OFFSET_FAST = 2;
            const _factStartFast = v204_factStartMin(item, targetMinutes);
            let _factTargetFast = null;
            if (_factStartFast !== null) {
                _factTargetFast = (isMidnight) ? (_factStartFast+FACT_POINT_OFFSET_FAST)%1440 : _factStartFast+FACT_POINT_OFFSET_FAST;
            }
            // Приоритет v204: факт+2 > план (targetMinutes) > interval.start+2
            const intervalMidFast = _factTargetFast!==null ? _factTargetFast : (targetMinutes!==null ? targetMinutes : _nearStartFast);
            if (_factTargetFast !== null) {
                log(`⏰ v204: точка по факту ${String(item.factTime).trim()} +${FACT_POINT_OFFSET_FAST}мин (план ${rawTime || '—'})`, 'debug');
            }

            if (candidates.length > 0) {
                // ⭐ v125: Сортировка с приоритетом "не на конечной"
                // Ключ: (_atTerminal ? 1 : 0), затем по близости к целевому времени, затем по dist.
                if (intervalMidFast!==null) candidates.sort((a,b)=>{
                    const ta = a._atTerminal ? 1 : 0;
                    const tb = b._atTerminal ? 1 : 0;
                    if (ta !== tb) return ta - tb; // не-на-конечной (0) идёт раньше на-конечной (1)
                    const da = isMidnight ? Math.min(((a._tm-intervalMidFast)+1440)%1440,((intervalMidFast-a._tm)+1440)%1440) : Math.abs(a._tm-intervalMidFast);
                    const db = isMidnight ? Math.min(((b._tm-intervalMidFast)+1440)%1440,((intervalMidFast-b._tm)+1440)%1440) : Math.abs(b._tm-intervalMidFast);
                    return da-db || a._dist-b._dist;
                });
                else candidates.sort((a,b)=>{
                    const ta = a._atTerminal ? 1 : 0;
                    const tb = b._atTerminal ? 1 : 0;
                    if (ta !== tb) return ta - tb;
                    return a._dist-b._dist;
                });
                bestPoint=candidates[0]; onRoute=candidates.length>=MIN_ROUTE_CANDIDATES; if(!onRoute) log(`⚠️ Мало кандидатов: ${candidates.length}<${MIN_ROUTE_CANDIDATES} → «нет тр» (v147)`,'warn');
            } else {
                // Fallback chain
                // ⭐ v125: fb2 оживает — extractGPSLean больше не отсекает speed<8 / >40
                const fb1 = gpsData.filter(p=>{const tm=parseTmMin(p);return tm!==null&&p.speed>=8&&p.speed<=40&&inInterval(tm);});
                // fb2: точки с любой скоростью >0 (медленный старт, разгон, остановка) — берём даже вне интервала
                const fb2 = gpsData.filter(p=>p.speed>0&&p.speed<=40);

                for (const fb of [fb1,fb2]) {
                    if (fb.length>0) {
                        const fbMid = intervalMidFast;   // ⭐ v204: та же цель (факт+2 > план > start+2)
                        fb.forEach(p=>{p._tm=parseTmMin(p); p._atTerminal=_isAtTerminal(p.lat,p.lng,stopsForTermCheck);});
                        // Та же двухфазная сортировка: сначала не-на-конечной, потом по близости к цели
                        fb.sort((a,b)=>{
                            const ta = a._atTerminal ? 1 : 0;
                            const tb = b._atTerminal ? 1 : 0;
                            if (ta !== tb) return ta - tb;
                            return wDelta(a._tm,fbMid)-wDelta(b._tm,fbMid);
                        });
                        bestPoint=fb[0]; onRoute=false; break;
                    }
                }
                if (!bestPoint) suffix=' нет тр';
            }

        } else { suffix=" нет тр"; }

        // v122: Рисуем остановки — маркеры в стиле Яндекс (синий квадрат + белый автобус)
        const STOPS_DRAW_FAST = 999; // все остановки
        // v123: Use pre-computed stop projections if available (batch mode), else compute
        const stopsFast = (isRev && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
        const stopsPxArr = proj._stopsPx || null;
        // ⭐ v133: устанавливаем zoom для подписей названий (показываем только при zoom >= 16)
        zoom_level_for_labels = zoom;
        // ⭐ v134: если есть пререндер в offscreen canvas — рисуем через drawImage (в 30-40× быстрее)
        // ⭐ v32: Всегда используем _stopsCanvas (оба набора — прямые красные + обратные синие)
        const _stopsCanvasToUse = proj._stopsCanvas;
        if (_stopsCanvasToUse) {
            // drawImage: источник (0,0,W*dpr,H*dpr) → цель (0,0,W,H) — ctx уже отмасштабирован на dpr
            ctx.drawImage(_stopsCanvasToUse, 0, 0, W, H);
        } else if (stopsFast.length > 0 && project) {
            // Fallback: рисуем маркеры на основном canvas (если пререндер не создался)
            ctx.save();
            if (stopsPxArr && stopsPxArr.length === stopsFast.length) {
                for (let si = 0; si < stopsPxArr.length; si++) {
                    if (!stopsPxArr[si]) continue;
                    _drawBusStopMarker(ctx, stopsPxArr[si].x, stopsPxArr[si].y, isRev);
                    // ⭐ v133: подпись названия (только при zoom >= 16, для первых 5 остановок — иначе каша)
                    if (si < 5 && stopsFast[si] && stopsFast[si].name) {
                        _drawStopLabel(ctx, stopsPxArr[si].x, stopsPxArr[si].y, stopsFast[si].name, isRev);
                    }
                }
            } else {
                for (let si = 0; si < stopsFast.length; si++) {
                    const s = stopsFast[si];
                    if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                    const sp = project(s.lng, s.lat);
                    if (isNaN(sp.x) || isNaN(sp.y)) continue;
                    _drawBusStopMarker(ctx, sp.x, sp.y, isRev);
                    // ⭐ v133: подпись названия (только при zoom >= 16, для первых 5 остановок)
                    if (si < 5 && s.name) {
                        _drawStopLabel(ctx, sp.x, sp.y, s.name, isRev);
                    }
                }
            }
            ctx.restore();
        }

            if (bestPoint) {
                const mp=project(bestPoint.lng,bestPoint.lat);
                // ⭐ v133: Тень под точкой + двойная обводка для лучшей видимости (v134: чуть меньше)
                ctx.save();
                ctx.shadowColor = 'rgba(0,0,0,0.45)';
                ctx.shadowBlur = 5;
                ctx.shadowOffsetX = 1;
                ctx.shadowOffsetY = 2;
                // Внешний круг (белый, шире)
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(mp.x, mp.y, 9, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                // Цветной круг (основной)
                ctx.fillStyle = (!onRoute) ? '#ff9800' : '#1a237e';
                ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.fill();
                // Внутренняя белая обводка (двойная)
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.stroke();
                bestPointScreen=mp;
                suffix=(!onRoute)?" нет тр":"";
            } else { suffix=" нет тр"; }
        // (внешний else убран — был лишний)

        // Панель
        const pw=260, ph=110;
        let px, py;
        if (bestPointScreen && projectedSegs.length > 0) {
            const bx=bestPointScreen.x, by=bestPointScreen.y;
            const cands=[[25,-ph-10],[25,15],[-pw-25,-ph-10],[-pw-25,15],[25,-ph-40],[-pw-25,-ph-40],[25,50],[-pw-25,50]];
            function overlaps(rx,ry) {
                const pts=[[rx,ry],[rx+pw,ry],[rx+pw,ry+ph],[rx,ry+ph],[rx+pw/2,ry],[rx+pw,ry+ph/2],[rx+pw/2,ry+ph],[rx,ry+ph/2],[rx+pw/2,ry+ph/2]];
                for (const [sx,sy] of pts) for (const seg of projectedSegs) if (distanceToSegment({x:sx,y:sy},seg[0],seg[1])<15) return true;
                return false;
            }
            let placed=false;
            for (const [dx,dy] of cands) {
                let fx=Math.max(10,Math.min(bx+dx,W-pw-10)), fy=Math.max(10,Math.min(by+dy,H-ph-10));
                if (!overlaps(fx,fy)){px=fx;py=fy;placed=true;break;}
            }
            if (!placed){px=Math.min(bx+25,W-pw-10);py=Math.max(10,Math.min(by-ph/2,H-ph-10));}
        } else { px=(W-pw)/2; py=(H-ph)/2+50; }

        ctx.fillStyle='rgba(255,255,255,0.92)'; ctx.fillRect(px,py,pw,ph);
        ctx.strokeStyle='#999'; ctx.lineWidth=1; ctx.strokeRect(px,py,pw,ph);
        ctx.fillStyle='#e53935'; ctx.fillRect(px,py,pw,3);
        ctx.fillStyle='#000'; ctx.font='bold 15px sans-serif'; ctx.textAlign='left';
        ctx.fillText(`Гар. №: ${garageNum}`,px+12,py+26);
        ctx.font='13px sans-serif'; ctx.fillStyle='#333';
        ctx.fillText(`Дата: ${item.date||'—'}`,px+12,py+48);
        if (bestPoint) {
            const tStr=bestPoint.time.match(/(\d{2}:\d{2})/)?.[1]||bestPoint.time.slice(11,16);
            ctx.fillText(`Время: ${tStr}`,px+12,py+70);
            ctx.fillText(`Скорость: ${bestPoint.speed} км/ч`,px+12,py+92);
        } else { ctx.fillText('Время: —',px+12,py+70); ctx.fillText('Скорость: —',px+12,py+92); }
        if (bestPointScreen) {
            const cx=px>bestPointScreen.x?px:px+pw, cy=py+ph/2;
            ctx.strokeStyle='rgba(255,152,0,0.6)'; ctx.lineWidth=1; ctx.setLineDash([3,3]);
            ctx.beginPath(); ctx.moveTo(bestPointScreen.x,bestPointScreen.y); ctx.lineTo(cx,cy); ctx.stroke(); ctx.setLineDash([]);
        }
    }

    const fileName = `${fileNameBase}${suffix}.png`;
    log(`💾 ${fileName}`, 'info');
    if (writeBlob) {
        // v119: Органайзер — запись через File System Access API (await чтобы не забивать очередь)
        await new Promise(resolve => {
            canvas.toBlob(async (blob) => {
                try { await writeBlob(blob, fileName, item); }
                catch (e) { log(`❌ Запись: ${e.message}`, 'error'); }
                resolve();
            }, 'image/png');
        });
    } else {
        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href=url; a.download=fileName; a.click();
            setTimeout(()=>URL.revokeObjectURL(url), 1000);
        }, 'image/png');
    }
}

async function drawAndDownload(gpsData, garageNum, item, interval = null) {
    const fileNameBase = generateFileName(item);
    const direction = item.direction || "main";

    // ⭐ v125: DPI-масштаб для резких скринов на retina/4K
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const W = window.innerWidth;  // логическая ширина (CSS-пиксели)
    const H = window.innerHeight; // логическая высота
    const canvas = document.createElement('canvas');
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(dpr, dpr); // дальше везде используем логические координаты W×H

    let suffix = "";
    let bestPoint = null, onRoute = false, hasValidSpeed = false, minDistanceFound = Infinity;
    let bestPointScreen = null; // v104: экранные координаты bestPoint для динамического размещения
    let projectedSegs = [];     // v104: сегменты траекторий (screen px) для проверки наложения
    const MAX_PX_DEVIATION = 5;

    const hasDirect = CONFIG.directCoords.length > 0;
    const hasReverse = CONFIG.reverseCoords.length > 0;
    const hasAnyCoords = hasDirect || hasReverse;

    if (!hasAnyCoords) {
        ctx.fillStyle = '#f5f5f5'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#999'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Траектория не задана', W / 2, H / 2);
        suffix = " нет тр";
    } else {
        // v123: Compute bounds directly without allocating allCoords array
        let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
        for (let i=0; i<CONFIG.directCoords.length; i++) {
            const lng=CONFIG.directCoords[i][0], lat=CONFIG.directCoords[i][1];
            if (lat<minLat) minLat=lat; if (lat>maxLat) maxLat=lat;
            if (lng<minLng) minLng=lng; if (lng>maxLng) maxLng=lng;
        }
        if (hasReverse) {
            for (let i=0; i<CONFIG.reverseCoords.length; i++) {
                const lng=CONFIG.reverseCoords[i][0], lat=CONFIG.reverseCoords[i][1];
                if (lat<minLat) minLat=lat; if (lat>maxLat) maxLat=lat;
                if (lng<minLng) minLng=lng; if (lng>maxLng) maxLng=lng;
            }
        }
        // padding — запас по краям чтобы траектория не обрезалась
        const pad = 0.12;
        const latRange = maxLat - minLat, lngRange = maxLng - minLng;
        minLat -= latRange * pad; maxLat += latRange * pad;
        minLng -= lngRange * pad; maxLng += lngRange * pad;
        const cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;

        const n = 360 / (maxLng - minLng);
        let z = Math.log2(n * (W / 256));
        const latRad = Math.PI / 180;
        const latN = Math.PI / (Math.log(Math.tan(cLat * latRad) + 1 / Math.cos(cLat * latRad)) - Math.log(Math.tan(minLat * latRad) + 1 / Math.cos(minLat * latRad)));
        z = Math.min(z, Math.log2(latN * (H / 256)));
        // v103: убрана нижняя граница 14 — длинные маршруты (125) обрезались
        const zoom = Math.max(12, Math.min(17, Math.floor(z))); // ⭐ v125: потолок 17 (с 16)
        const mapN = Math.pow(2, zoom);

        const tileCenterX = ((cLng + 180) / 360) * mapN * 256;
        const tileCenterY = ((1 - Math.log(Math.tan(cLat * latRad) + 1 / Math.cos(cLat * latRad)) / Math.PI) / 2) * mapN * 256;
        const halfW = W / 2, halfH = H / 2;

        const project = (lng, lat) => ({
            x: ((lng + 180) / 360) * mapN * 256 - tileCenterX + halfW,
            y: ((1 - Math.log(Math.tan(lat * latRad) + 1 / Math.cos(lat * latRad)) / Math.PI) / 2) * mapN * 256 - tileCenterY + halfH
        });

        const tileXStart = Math.floor(((minLng + 180) / 360) * mapN);
        const tileXEnd = Math.floor(((maxLng + 180) / 360) * mapN);
        const lat2tileY = (lat) => Math.floor(((1 - Math.log(Math.tan(lat * latRad) + 1 / Math.cos(lat * latRad)) / Math.PI) / 2) * mapN);
        const tileYStart = lat2tileY(maxLat), tileYEnd = lat2tileY(minLat);

        const tileRequests = [];
        for (let tx = tileXStart; tx <= tileXEnd; tx++)
            for (let ty = tileYStart; ty <= tileYEnd; ty++)
                tileRequests.push({ tx, ty, key: `${zoom}/${tx}/${ty}` });

        // ⭐ v125: @2x тайлы при dpr>=1.5
        const _tileSuffix = '';
        // ⭐ v207: надёжная загрузка (ретраи + таймаут + волны + зеркало OSM) — без белых дыр;
        // недогруженные тайлы → ошибка, битый скрин не сохраняется
        const _ts = await loadTileSetRobust(tileRequests, _tileSuffix);
        if (_ts.failed.length > 0) {
            throw new Error(`тайлы карты не загрузились (${_ts.failed.length} шт после ${TILE_CFG.waves} волн): ${_ts.failed.slice(0,3).join(', ')}${_ts.failed.length>3?'…':''}`);
        }
        const tiles = _ts.ok;
        for (const tile of tiles) {
            if (!tile) continue;
            const p = project((tile.tx / mapN) * 360 - 180, (180 / Math.PI) * (2 * Math.atan(Math.exp((1 - (tile.ty / mapN) * 2) * Math.PI)) - Math.PI / 2));
            ctx.drawImage(tile.img, p.x, p.y, 256, 256);
        }

        const isDrawRev = _RE_DIRECTION.test(direction);
        // v123: Pre-compute all trajectory pixels once (reuse for dash + solid)
        const _dirPx = hasDirect ? CONFIG.directCoords.map(([lng,lat])=>project(lng,lat)) : null;
        const _revPx = hasReverse ? CONFIG.reverseCoords.map(([lng,lat])=>project(lng,lat)) : null;
        // ⭐ v190l: ОБЕ траектории видны одновременно (сплошные, разные цвета)
        //   v123: Helper to draw a pixel array
        function _drawPxPath(pixels, color, width, dash) {
            if (!pixels || !pixels.length) return;
            ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round'; ctx.lineJoin='round';
            if (dash) ctx.setLineDash(dash);
            ctx.beginPath();
            ctx.moveTo(pixels[0].x, pixels[0].y);
            for (let i=1; i<pixels.length; i++) ctx.lineTo(pixels[i].x, pixels[i].y);
            ctx.stroke();
            if (dash) ctx.setLineDash([]);
        }
        // v190l: обе сплошные, активная чуть жирнее
        _drawPxPath(_revPx, '#2196f3', isDrawRev?6:4, null);  // reverse (solid blue)
        _drawPxPath(_dirPx, '#e53935', isDrawRev?4:6, null);  // direct (solid red)

        const isReverse = _RE_DIRECTION.test(direction);

        if (gpsData && gpsData.length > 0) {
            // ===== v97.3: ВЫБОР ТОЧКИ =====
            // 1) Скорость 8-40 км/ч (обязательно)
            // 2) На маршруте: расстояние до плановой траектории ≤ 8px (обязательно)
            // 3) Ближе к целевому времени задачи (среди подходящих)
            // Всё из ОДНОЙ записи — время, скорость, координаты совпадают

            const MAX_PX = 8; // ⭐ v147: допуск от плановой траектории (было 5px)
            const MIN_ROUTE_CANDIDATES = 3; // ⭐ v147: минимум 3 точки на маршруте для «есть трек» (было 5)

            // Парсим целевое время
            let targetMinutes = null;
            const rawTime = String(item.time || "");
            const timeParts = rawTime.split(':');
            if (timeParts.length >= 2) {
                targetMinutes = parseInt(timeParts[0]) * 60 + parseInt(timeParts[1]);
            }
            if (targetMinutes === null && item.folderName) {
                const fnMatch = item.folderName.match(_RE_FOLDER_TIME);
                if (fnMatch) { targetMinutes = parseInt(fnMatch[1]) * 60 + parseInt(fnMatch[2]); }
            }

            function parseGpsTimeMinutes(p) {
                const m = p.time.match(_RE_TIME);
                if (!m) return null;
                return parseInt(m[1]) * 60 + parseInt(m[2]) + parseInt(m[3] || 0) / 60;
            }

            // Границы интервала расписания (если передан)
            let intervalStartMin = null, intervalEndMin = null;
            if (interval) {
                const sp = String(interval.start).split(':');
                intervalStartMin = parseInt(sp[0]) * 60 + parseInt(sp[1]);
                const ep = String(interval.end).split(':');
                intervalEndMin = parseInt(ep[0]) * 60 + parseInt(ep[1]);
            }

            const INTERVAL_TOLERANCE = 0; // строго по интервалу, без запаса
            function isWithinInterval(timeMin) {
                if (intervalStartMin === null || intervalEndMin === null) return true; // без интервала — не фильтруем
                if (intervalStartMin <= intervalEndMin) {
                    // Обычный интервал (05:00–06:30)
                    return timeMin >= intervalStartMin && timeMin <= (intervalEndMin + INTERVAL_TOLERANCE);
                } else {
                    // ⭐ v108: Пересечение полуночи (23:47 → 00:32):
                    // GPS запрошен за UTC-окно покрывающее ОБЕ стороны интервала.
                    // Включаем PM сторону [startMin, 23:59] И AM сторону [0, endMin + tolerance].
                    return (timeMin >= intervalStartMin || timeMin <= (intervalEndMin + INTERVAL_TOLERANCE));
                }
            }

            // ⭐ v107: Проверяем против ОБЕИХ траекторий (прямая + обратная).
            // Ночной GPS часто назначается к неверному направлению (~30% mismatches),
            // а обе траектории — одна и та же дорога (avg 33.7m cross-match).
            // Точка проходит если ≤MAX_PX от ЛЮБОЙ из траекторий.
            // v123: Reuse pre-computed trajectory pixels (_dirPx, _revPx) instead of re-projecting
            const primaryCoords = (isReverse && hasReverse) ? CONFIG.reverseCoords : CONFIG.directCoords;
            const secondaryCoords = (isReverse && hasReverse) ? CONFIG.directCoords : (hasReverse ? CONFIG.reverseCoords : null);
            const primaryPixels = (isReverse && hasReverse) ? _revPx : _dirPx;
            const secondaryPixels = (isReverse && hasReverse) ? _dirPx : (hasReverse ? _revPx : null);
            const primarySegCount = primaryPixels ? primaryPixels.length - 1 : 0;
            const secondarySegCount = secondaryPixels ? secondaryPixels.length - 1 : 0;

            // Быстрый расчёт расстояния до одной траектории (ранний выход при <= MAX_PX)
            function distToTrajectory(px, pixels, segCount) {
                let dist = Infinity;
                for (let i = 0; i < segCount; i++) {
                    const d = distanceToSegment(px, pixels[i], pixels[i + 1]);
                    if (d < dist) { dist = d; if (dist <= MAX_PX) break; }
                }
                return dist;
            }

            // Шаг 0: Базовая рамка маршрута для фильтрации corrupted GPS (координаты вне Москвы)
            // v123: Manual min/max instead of spread (avoids stack overflow on large arrays)
            let _bMinLat=90, _bMaxLat=-90, _bMinLng=180, _bMaxLng=-180;
            for (let i=0; i<primaryCoords.length; i++) {
                const lat=primaryCoords[i][1], lng=primaryCoords[i][0];
                if (lat<_bMinLat) _bMinLat=lat; if (lat>_bMaxLat) _bMaxLat=lat;
                if (lng<_bMinLng) _bMinLng=lng; if (lng>_bMaxLng) _bMaxLng=lng;
            }
            const boundsLat = [_bMinLat - 0.05, _bMaxLat + 0.05];
            const boundsLng = [_bMinLng - 0.05, _bMaxLng + 0.05];
            let corruptedCount = 0;

            // Шаг 1: Фильтр по скорости 8-40 + внутри интервала + расчёт расстояния до маршрута
            const candidates = [];
            // ⭐ v125: Определяем набор остановок для проверки "на конечной"
            const stopsForTermCheck = (isReverse && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
            for (let p of gpsData) {
                if (p.speed < 8 || p.speed > 40) continue; // скорость вне диапазона 8-40 — пропускаем
                // ⭐ v107: Фильтр corrupted GPS — точки за пределами рамки маршрута (~5.5km)
                if (p.lat < boundsLat[0] || p.lat > boundsLat[1] || p.lng < boundsLng[0] || p.lng > boundsLng[1]) {
                    corruptedCount++;
                    continue;
                }
                p._timeMinutes = parseGpsTimeMinutes(p);
                if (!isWithinInterval(p._timeMinutes)) {
                    continue; // вне интервала расписания — пропускаем
                }
                const px = project(p.lng, p.lat);
                // ⭐ v107: Проверяем ОБЕ траектории — проходит если близко к ЛЮБОЙ
                let distToLine = primaryPixels ? distToTrajectory(px, primaryPixels, primarySegCount) : Infinity;
                let matchedTrajectory = isReverse ? 'REVERSE' : 'DIRECT';
                if (distToLine > MAX_PX && secondaryPixels) {
                    const dist2 = distToTrajectory(px, secondaryPixels, secondarySegCount);
                    if (dist2 < distToLine) { distToLine = dist2; matchedTrajectory = isReverse ? 'DIRECT' : 'REVERSE'; }
                }
                if (distToLine > MAX_PX) {
                    continue; // не на маршруте — пропускаем
                }
                p._distToLine = distToLine;
                // ⭐ v125: помечаем точки на конечной
                p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck);
                candidates.push(p);
            }

            log(`🔍 Кандидаты: ${candidates.length} из ${gpsData.length} (скорость 8-40 + на маршруте ≤${MAX_PX}px, обе траектории${corruptedCount > 0 ? ', corrupted=' + corruptedCount : ''})`, 'debug');
            log(`🔍 Маршрут: ${isReverse ? 'REVERSE (обратный)' : 'DIRECT (прямой)'} primary=${primaryCoords.length} т.${secondaryCoords ? ' + вторая=' + secondaryCoords.length + ' т.' : ''}`, 'debug');

            // Берём ВСЕ точки в интервале — выбираем лучшую ближе к НАЧАЛУ (а не середине)
            // чтобы точка была до/после первой остановки, а не на конечной

            // v121: фоллбэк-цель = плановое время (targetMinutes), затем начало интервала + 2 мин
            const FIRST_STOP_OFFSET = 2;
            let intervalNearStartMin = null;
            if (intervalStartMin !== null) {
                if (intervalEndMin !== null && intervalStartMin > intervalEndMin) {
                    intervalNearStartMin = (intervalStartMin + FIRST_STOP_OFFSET) % 1440;
                } else {
                    intervalNearStartMin = intervalStartMin + FIRST_STOP_OFFSET;
                }
            }
            // ⭐ v204: Целевое = ФАКТ начала рейса + 2 мин — как в drawAndDownloadFast
            //   (точка на карте по фактическому времени; нет факта → правило v121).
            const FACT_POINT_OFFSET = 2;
            const _factStartSlow = v204_factStartMin(item, targetMinutes);
            let factTargetMin = null;
            if (_factStartSlow !== null) {
                const _mc = intervalStartMin !== null && intervalEndMin !== null && intervalStartMin > intervalEndMin;
                factTargetMin = _mc ? (_factStartSlow + FACT_POINT_OFFSET) % 1440 : _factStartSlow + FACT_POINT_OFFSET;
            }
            // Приоритет v204: факт+2 > план (targetMinutes) > interval.start+2
            const effectiveTarget = factTargetMin !== null ? factTargetMin : (targetMinutes !== null ? targetMinutes : intervalNearStartMin);
            const effectiveLabel = factTargetMin !== null
                ? `факт ${String(item.factTime || '').trim()}+${FACT_POINT_OFFSET}мин`
                : (targetMinutes !== null ? `плановое ${item.time || '?'}` : `начало интервала+${FIRST_STOP_OFFSET}мин ${interval ? interval.start : '?'}`);

            // ⭐ Для полночных интервалов (startMin > endMin): wrapping delta
            // 23:42 и 00:20 → delta = 38мин (вперёд через полночь), а не 1402мин (назад)
            const isMidnightCrossing = intervalStartMin !== null && intervalEndMin !== null && intervalStartMin > intervalEndMin;
            function wrappingDelta(timeMin, target) {
                if (!isMidnightCrossing) return Math.abs(timeMin - target);
                const fwd = ((timeMin - target) + 1440) % 1440;
                const bwd = ((target - timeMin) + 1440) % 1440;
                return Math.min(fwd, bwd);
            }
            function deltaSign(timeMin, target) {
                if (!isMidnightCrossing) return timeMin >= target ? '+' : '-';
                const fwd = ((timeMin - target) + 1440) % 1440;
                const bwd = ((target - timeMin) + 1440) % 1440;
                return fwd <= bwd ? '+' : '-';
            }

            if (candidates.length > 0) {
                if (effectiveTarget !== null) {
                    // ⭐ v125: Сортировка с приоритетом "не на конечной", затем по близости к целевому времени
                    candidates.sort((a, b) => {
                        const ta = a._atTerminal ? 1 : 0;
                        const tb = b._atTerminal ? 1 : 0;
                        if (ta !== tb) return ta - tb;
                        return wrappingDelta(a._timeMinutes, effectiveTarget) - wrappingDelta(b._timeMinutes, effectiveTarget);
                    });

                    // Логируем ТОП-5 кандидатов
                    const top5 = candidates.slice(0, 5);
                    log(`🔍 ТОП-5 кандидатов (${effectiveLabel}):`, 'debug');
                    for (let ci = 0; ci < top5.length; ci++) {
                        const c = top5[ci];
                        const sign = deltaSign(c._timeMinutes, effectiveTarget);
                        const diff = wrappingDelta(c._timeMinutes, effectiveTarget);
                        const label = sign === '+' ? 'после' : 'до';
                        const term = c._atTerminal ? ' [на конечной]' : '';
                        log(`   [${ci + 1}] ${c.time} spd=${c.speed} dist=${c._distToLine.toFixed(1)}px ${label} (Δ${sign}${diff.toFixed(1)}мин)${term}`, 'debug');
                    }

                    bestPoint = candidates[0];
                    const bSign = deltaSign(bestPoint._timeMinutes, effectiveTarget);
                    log(`⏰ ВЫБРАНО: ${bestPoint.time} (Δ${bSign}${wrappingDelta(bestPoint._timeMinutes, effectiveTarget).toFixed(1)}мин от ${effectiveLabel})${bestPoint._atTerminal ? ' [на конечной — нет не-на-конечной]' : ''}`, 'debug');
                } else {
                    // Время не определено — сортируем по расстоянию к маршруту (с приоритетом не-на-конечной)
                    candidates.sort((a, b) => {
                        const ta = a._atTerminal ? 1 : 0;
                        const tb = b._atTerminal ? 1 : 0;
                        if (ta !== tb) return ta - tb;
                        return a._distToLine - b._distToLine;
                    });
                    bestPoint = candidates[0];
                }

                // Если точка не найдена (слишком далеко или нет после целевого) — помечаем как "нет тр"
                if (bestPoint) {
                    // ⭐ v147: недостаточно кандидатов → обрывок GPS, не трек
                    if (candidates.length < MIN_ROUTE_CANDIDATES) {
                        onRoute = false;
                        log(`⚠️ Мало кандидатов на маршруте: ${candidates.length} < ${MIN_ROUTE_CANDIDATES} → «нет тр» (обрывок GPS)`, 'warn');
                    } else {
                        onRoute = true;
                    }
                    hasValidSpeed = true;
                    minDistanceFound = bestPoint._distToLine;
                    log(`⏰ ВЫБРАНО: ${bestPoint.time} | скорость=${bestPoint.speed} | dist=${bestPoint._distToLine.toFixed(1)}px | кандидатов=${candidates.length}${bestPoint._atTerminal ? ' [на конечной]' : ''} → onRoute=${onRoute}`, 'debug');
                } else {
                    suffix = ' нет тр';
                    log(`❌ Подходящая точка не найдена — нет тр`, 'error');
                }
            } else {
                // Fallback 1: скорость 8-40 без проверки маршрута
                const speedOnly = gpsData.filter(p => p.speed >= 8 && p.speed <= 40);
                const speedOnlyInInterval = speedOnly.filter(p => {
                    const tm = parseGpsTimeMinutes(p);
                    return tm !== null && isWithinInterval(tm);
                });
                if (speedOnlyInInterval.length > 0 && effectiveTarget !== null) {
                    for (let p of speedOnlyInInterval) { p._timeMinutes = parseGpsTimeMinutes(p); p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck); }
                    // ⭐ v125: двухфазная сортировка
                    speedOnlyInInterval.sort((a, b) => {
                        const ta = a._atTerminal ? 1 : 0;
                        const tb = b._atTerminal ? 1 : 0;
                        if (ta !== tb) return ta - tb;
                        return wrappingDelta(a._timeMinutes, effectiveTarget) - wrappingDelta(b._timeMinutes, effectiveTarget);
                    });
                    bestPoint = speedOnlyInInterval[0];
                    onRoute = false;
                    hasValidSpeed = true;
                    log(`⚠️ Fallback 1 — точка по скорости (Δ${deltaSign(bestPoint._timeMinutes, effectiveTarget)}${wrappingDelta(bestPoint._timeMinutes, effectiveTarget).toFixed(1)}мин): ${bestPoint.time}${bestPoint._atTerminal ? ' [на конечной]' : ''}`, 'warn');
                } else {
                    // Fallback 2: расширяем до скорости >0-40 + без проверки маршрута
                    log(`⚠️ Fallback 1 не помог (${speedOnlyInInterval.length} т.), пробуем скорость >0-40...`, 'warn');
                    const wideSpeed = gpsData.filter(p => p.speed > 0 && p.speed <= 40);
                    const wideInInterval = wideSpeed.filter(p => {
                        const tm = parseGpsTimeMinutes(p);
                        return tm !== null && isWithinInterval(tm);
                    });
                    if (wideInInterval.length > 0 && effectiveTarget !== null) {
                        for (let p of wideInInterval) { p._timeMinutes = parseGpsTimeMinutes(p); p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck); }
                        wideInInterval.sort((a, b) => {
                            const ta = a._atTerminal ? 1 : 0;
                            const tb = b._atTerminal ? 1 : 0;
                            if (ta !== tb) return ta - tb;
                            return wrappingDelta(a._timeMinutes, effectiveTarget) - wrappingDelta(b._timeMinutes, effectiveTarget);
                        });
                        bestPoint = wideInInterval[0];
                        onRoute = false;
                        hasValidSpeed = true;
                        log(`⚠️ Fallback 2 — точка по широкой скорости >0-40 (Δ${deltaSign(bestPoint._timeMinutes, effectiveTarget)}${wrappingDelta(bestPoint._timeMinutes, effectiveTarget).toFixed(1)}мин): ${bestPoint.time} spd=${bestPoint.speed}`, 'warn');
                    } else {
                        // Fallback 3: любое время в GPS данных (без интервала)
                        log(`⚠️ Fallback 2 не помог, пробуем без интервала...`, 'warn');
                        let anySpeed = gpsData.filter(p => p.speed > 0 && p.speed <= 40);
                        if (anySpeed.length > 0 && targetMinutes !== null) {
                            for (let p of anySpeed) { p._timeMinutes = parseGpsTimeMinutes(p); p._atTerminal = _isAtTerminal(p.lat, p.lng, stopsForTermCheck); }
                            anySpeed.sort((a, b) => {
                                const ta = a._atTerminal ? 1 : 0;
                                const tb = b._atTerminal ? 1 : 0;
                                if (ta !== tb) return ta - tb;
                                return wrappingDelta(a._timeMinutes, targetMinutes) - wrappingDelta(b._timeMinutes, targetMinutes);
                            });
                            bestPoint = anySpeed[0];
                            onRoute = false;
                            hasValidSpeed = true;
                            log(`⚠️ Fallback 3 — любая точка (без интервала): ${bestPoint.time} spd=${bestPoint.speed}${bestPoint._atTerminal ? ' [на конечной]' : ''}`, 'warn');
                        } else {
                            log(`❌ Нет точек с скоростью >= 5 во всём GPS (всего ${gpsData.length} записей)`, 'error');
                        }
                    }
                }
            }
        } else { suffix = " нет тр"; }

        // v122: Рисуем остановки — маркеры в стиле Яндекс (синий квадрат + белый автобус)
        const STOPS_TO_DRAW = 999;
        const stopsData = (isReverse && CONFIG.stopsReverse.length > 0) ? CONFIG.stopsReverse : CONFIG.stopsDirect;
        zoom_level_for_labels = zoom; // ⭐ v133: для подписей названий
        if (stopsData.length > 0 && project) {
            for (let si = 0; si < stopsData.length; si++) {
                const s = stopsData[si];
                if (s.lat == null || s.lng == null || isNaN(s.lat) || isNaN(s.lng)) continue;
                const sp = project(s.lng, s.lat);
                if (isNaN(sp.x) || isNaN(sp.y)) continue;
                _drawBusStopMarker(ctx, sp.x, sp.y, isReverse);
                // ⭐ v133: подпись названия (только при zoom >= 16, для первых 5 остановок)
                if (si < 5 && s.name) {
                    _drawStopLabel(ctx, sp.x, sp.y, s.name, isReverse);
                }
            }
        }

        if (bestPoint) {
            const mp = project(bestPoint.lng, bestPoint.lat);
            // ⭐ v133: Тень под точкой + двойная обводка для лучшей видимости (v134: чуть меньше)
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.45)';
            ctx.shadowBlur = 5;
            ctx.shadowOffsetX = 1;
            ctx.shadowOffsetY = 2;
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 9, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.fillStyle = (!onRoute) ? '#ff9800' : '#1a237e';
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 6, 0, Math.PI * 2); ctx.stroke();
            bestPointScreen = mp;
            suffix = (!onRoute) ? " нет тр" : "";
        } else { suffix = " нет тр"; }

        // v104: Собираем сегменты траекторий для проверки наложения панели
        if (!projectedSegs.length) {
            if (_dirPx) { for (let i=0; i<_dirPx.length-1; i++) projectedSegs.push([_dirPx[i],_dirPx[i+1]]); }
            if (_revPx) { for (let i=0; i<_revPx.length-1; i++) projectedSegs.push([_revPx[i],_revPx[i+1]]); }
        }
    }

    // v104: Информационная панель с динамическим размещением (не на траектории)
    const pw = 260, ph = 110;
    let px, py;

    if (bestPointScreen && projectedSegs.length > 0) {
        // Динамическое размещение: ищем свободное место рядом с точкой
        const bx = bestPointScreen.x, by = bestPointScreen.y;
        const candidates = [
            [25, -ph - 10],        // right-above
            [25, 15],              // right-below
            [-pw - 25, -ph - 10], // left-above
            [-pw - 25, 15],       // left-below
            [25, -ph - 40],       // right-far-above
            [-pw - 25, -ph - 40], // left-far-above
            [25, 50],              // right-far-below
            [-pw - 25, 50],       // left-far-below
        ];
        // Проверка на пересечение с траекторией (9 точек на прямоугольнике)
        function rectOverlaps(rx, ry, rw, rh, segs, margin) {
            const samples = [
                [rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh],
                [rx + rw / 2, ry], [rx + rw, ry + rh / 2],
                [rx + rw / 2, ry + rh], [rx, ry + rh / 2],
                [rx + rw / 2, ry + rh / 2]
            ];
            for (const [sx, sy] of samples) {
                for (const seg of segs) {
                    if (distanceToSegment({ x: sx, y: sy }, seg[0], seg[1]) < margin) return true;
                }
            }
            return false;
        }
        let placed = false;
        for (const [dx, dy] of candidates) {
            let fx = Math.max(10, Math.min(bx + dx, W - pw - 10));
            let fy = Math.max(10, Math.min(by + dy, H - ph - 10));
            if (!rectOverlaps(fx, fy, pw, ph, projectedSegs, 15)) {
                px = fx; py = fy; placed = true; break;
            }
        }
        if (!placed) {
            px = Math.min(bx + 25, W - pw - 10);
            py = Math.max(10, Math.min(by - ph / 2, H - ph - 10));
        }
    } else {
        // Нет траектории или нет точки — центр экрана
        px = (W - pw) / 2;
        py = (H - ph) / 2 + 50;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#999'; ctx.lineWidth = 1; ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#e53935'; ctx.fillRect(px, py, pw, 3); // красная полоска сверху
    ctx.fillStyle = '#000'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`Гар. №: ${garageNum}`, px + 12, py + 26);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#333';
    ctx.fillText(`Дата: ${item.date || '—'}`, px + 12, py + 48);
    if (bestPoint) {
        const tStr = bestPoint.time.match(/(\d{2}:\d{2})/)?.[1] || bestPoint.time.slice(11, 16);
        ctx.fillText(`Время: ${tStr}`, px + 12, py + 70);
        ctx.fillText(`Скорость: ${bestPoint.speed} км/ч`, px + 12, py + 92);
    } else {
        ctx.fillText(`Время: —`, px + 12, py + 70);
        ctx.fillText(`Скорость: —`, px + 12, py + 92);
    }
    // Коннектор от точки к панели
    if (bestPointScreen) {
        const cx_conn = px > bestPointScreen.x ? px : px + pw;
        const cy_conn = py + ph / 2;
        ctx.strokeStyle = bestPointScreen !== null ? 'rgba(255,152,0,0.6)' : 'transparent';
        ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(bestPointScreen.x, bestPointScreen.y); ctx.lineTo(cx_conn, cy_conn); ctx.stroke();
        ctx.setLineDash([]);
    }

    const fileName = `${fileNameBase}${suffix}.png`;
    log(`💾 ${fileName}`, 'info');

    canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
}

