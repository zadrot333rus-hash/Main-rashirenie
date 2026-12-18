// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 07_batch_org_v113_v114.js [v113/v114] — строки 3374–3763 исходного content.js
// Пакетный режим BATCH, организатор папок ORG (File System Access API)
// (глобальные хелперы v113 tileCache_get/isMidnightCrossing/isWithinIntervalGlobal
//  удалены при чистке: вызовов не осталось — конвейер использует свои)
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// =====================================================================
// ⭐ v113: ПАКЕТНЫЙ РЕЖИМ — батч обработка нескольких маршрутов
// =====================================================================
// File System Access API + автоматическое скачивание GPS + скриншоты

const BATCH = {
    routes: [],
    tasksDir: null,    // {name, files: Map} — папка tasks + schedule
    trajDir: null,     // {name, files: Map} — папка траекторий
    isRunning: false,
    isStopped: false,
};

// =====================================================================
// ⭐ v114: ОРГАНАЙЗЕР — запись в организованные папки через File System Access API
// =====================================================================
// Требует dir-picker.js в web_accessible_resources в manifest.json:
//   "web_accessible_resources": [{"resources": ["dir-picker.js","page-inject.js"], "matches": ["<all_urls>"]}]

const ORG = {
    targetDir: null,    // {handleId, name} — целевая папка (готовые маршруты)
    valDir: null,       // {handleId, name} — папка валидации (xlsx)
    marksDir: null,     // ⭐ v208: {handleId, name} — папка «Отметки выхода» (CSV/XLSX) — гос номера
    exitMarks: null,    // ⭐ v208: {lookup, files, rows} — гос номера по ключам «дата|маршрут|выход[|А/Б]»
    sourceDir: null,    // {handleId, name} — папка скриншотов (для standalone органайзера)
    isWatching: false,  // режим наблюдения
    watchTimer: null,   // setInterval id
    minSize: 10240,     // мин. размер файла (байт)
    idleSec: 10,        // таймаут idle перед валидацией (сек)
    stats: { ok: 0, skip: 0, err: 0 },  // статистика сессии
    knownFiles: new Set(), // уже обработанные файлы (для watch mode)
    _msgId: 0,
    _injected: false,
};

// Инъекция dir-picker.js в контекст страницы (через chrome-extension:// URL — CSP разрешает)
// Возвращает Promise, который резолвится когда скрипт загружен
let _injectPromise = null;
function injectDirPicker() {
    if (ORG._injected) return Promise.resolve();
    if (_injectPromise) return _injectPromise;
    _injectPromise = new Promise((resolve, reject) => {
        try {
            // ⭐ v32: Проверить что расширение ещё живо
            if (!chrome?.runtime?.getURL) {
                ORG._injected = true;  // Fallback — работаем без dir-picker
                resolve();
                return;
            }
            const s = document.createElement('script');
            s.src = chrome.runtime.getURL('dir-picker.js');
            s.onload = () => { ORG._injected = true; s.remove(); log('📂 dir-picker.js загружен', 'debug'); resolve(); };
            s.onerror = () => { log('⚠️ dir-picker.js не загрузился — работаем без него', 'warn'); ORG._injected = true; resolve(); };
            (document.head || document.documentElement).appendChild(s);
            // Таймаут 3 сек — если не загрузился, продолжаем
            setTimeout(() => { if (!ORG._injected) { ORG._injected = true; resolve(); } }, 3000);
        } catch (e) {
            log('⚠️ Инъекция dir-picker.js: ' + e.message + ' — работаем без него', 'warn');
            ORG._injected = true;
            resolve();  // Не reject — продолжаем работу
        }
    });
    return _injectPromise;
}

// Обёртка: отправить команду в dir-picker.js и дождаться ответа
// ВАЖНО: игнорируем собственные сообщения (type=GFS_PICK и др.) —
// контент-скрипт получает свои же postMessage обратно!
function _gfsSend(type, extra = {}) {
    return new Promise((resolve, reject) => {
        const id = ++ORG._msgId;
        const timeout = setTimeout(() => { window.removeEventListener('message', handler); reject(new Error('GFS timeout')); }, 30000);
        const handler = (e) => {
            if (!e.data || e.data.id !== id) return;
            // Принимаем только ответы от dir-picker.js (GFS_OK / GFS_ERR)
            if (e.data.type !== 'GFS_OK' && e.data.type !== 'GFS_ERR') return;
            window.removeEventListener('message', handler);
            clearTimeout(timeout);
            if (e.data.type === 'GFS_OK') resolve(e.data);
            else reject(new Error(e.data.error || 'GFS error'));
        };
        window.addEventListener('message', handler);
        window.postMessage({ type, id, ...extra }, '*');
    });
}

// Выбрать папку через showDirectoryPicker
async function orgPickDir(label, saveKey) {
    await injectDirPicker(); // ждём загрузки dir-picker.js
    const r = await _gfsSend('GFS_PICK', { saveKey: saveKey || null });
    return { handleId: r.handleId, name: r.name };
}

// ── v120: Восстановление папок из IndexedDB ──
async function gfsRestoreDir(saveKey) {
    await injectDirPicker();
    return await _gfsSend('GFS_RESTORE', { saveKey });
}

// Выбрать и запомнить файл (xlsx)
async function gfsPickFile(saveKey, types) {
    await injectDirPicker();
    return await _gfsSend('GFS_PICK_FILE', { saveKey, types });
}

// Восстановить файл из IndexedDB
async function gfsRestoreFile(saveKey) {
    await injectDirPicker();
    return await _gfsSend('GFS_RESTORE_FILE', { saveKey });
}

// Прочитать файл через GFS → ArrayBuffer
async function gfsReadFileBuf(handleId, path) {
    const r = await _gfsSend('GFS_READFILE', { handleId, path: Array.isArray(path) ? path : [path] });
    return r.data;
}

// gfsReadText defined below (v119)

// Записать файл (Blob) в целевую папку: parts = ['219', '21.05.2026', 'файл.png']
async function orgWriteFile(handleId, parts, blob) {
    await _gfsSend('GFS_WRITE', { handleId, parts, data: blob });
}

// Прочитать файл → ArrayBuffer
async function orgReadFile(handleId, path) {
    const r = await _gfsSend('GFS_READFILE', { handleId, path });
    return r.data;
}

// Список содержимого папки
async function orgReadDir(handleId, path) {
    const r = await _gfsSend('GFS_READDIR', { handleId, path: path || [] });
    return r.entries;
}

// Удалить файл/папку
async function orgRemove(handleId, path) {
    await _gfsSend('GFS_REMOVE', { handleId, path });
}

// ⭐ v259: РЕАЛЬНОЕ ИМЯ ПАПКИ ДАТЫ на диске. Папки дат носят счёт в имени —
//   «26.11.2026 (53 пр., 53 обр.)» (так их переименовывает orgRecountRoute),
//   а скриншоты/валидация обращаются по «голой» дате («26.11.2026»). Из-за
//   этого GFS_WRITE ({create:true}) создавал РЯДОМ со счётной папкой ДУБЛЬ с
//   голым именем: план-сверка считала одни и те же рейсы дважды, валидация
//   молча пропускала пересчитанные папки, а удаление по устаревшему голому
//   пути падало с NotFound («A requested file or directory could not be
//   found…»). Здесь «дата» → фактическое имя папки на диске.
//   exactFirst=true: при дублях (голая + счётная) вернуть точное голое имя
//   (для валидации — там лежат свежесозданные рейсы); иначе — счётную.
async function orgResolveDateDirName(handleId, route, date, exactFirst) {
    const bare = String(date || '');
    if (!/^\d{2}\.\d{2}\.\d{4}/.test(bare)) return bare;   // не дата — как есть
    let dirs = [];
    try { dirs = (await orgReadDir(handleId, [String(route)])) || []; }
    catch (e) { return bare; }                    // папки маршрута нет — пусть создаст голую
    const hits = dirs.filter(e => e.kind === 'directory' &&
        (e.name === bare || e.name.startsWith(bare + ' (')));
    if (!hits.length) return bare;                // папки даты нет — создадим голую (как раньше)
    const exact = hits.find(e => e.name === bare);
    const suffixed = hits.find(e => e.name !== bare);
    if (exactFirst) return (exact || suffixed).name;
    return (suffixed || exact).name;
}

// ⭐ v259: ПАПКА ДАТЫ ДЛЯ ЗАПИСИ РЕЙСА. Приоритет: папка, в которой папка этого
//   рейса УЖЕ лежит → счётная «дата (…)» → голая (будет создана и позже
//   пересчитана). Вызывается на каждый скриншот — без кэша: за шаг скриншотов
//   папки рейсов создаются и наполнение меняется.
async function orgResolveDateDirForWrite(handleId, route, date, tripName) {
    const bare = String(date || '');
    if (!/^\d{2}\.\d{2}\.\d{4}/.test(bare)) return bare;
    let dirs = [];
    try { dirs = (await orgReadDir(handleId, [String(route)])) || []; }
    catch (e) { return bare; }
    const hits = dirs.filter(e => e.kind === 'directory' &&
        (e.name === bare || e.name.startsWith(bare + ' (')));
    if (!hits.length) return bare;
    if (tripName) {
        for (const h of hits) {
            try {
                const trips = await orgReadDir(handleId, [String(route), h.name]);
                if ((trips || []).some(t => t.name === tripName)) return h.name;
            } catch (e) { /* папка не читается — пробуем следующую */ }
        }
    }
    const exact = hits.find(e => e.name === bare);
    const suffixed = hits.find(e => e.name !== bare);
    return (suffixed || exact).name;              // предпочтение счётной — она «каноничная»
}

// Переименовать папку (копирование + удаление)
async function orgRenameDir(handleId, parentPath, oldName, newName) {
    // ⭐ v44.1: Использует исправленный dir-picker.js с нативным move()
    //   + возвращает ошибку если удаление не удалось (не оставляем дубль)
    await _gfsSend('GFS_RENAMEDIR', { handleId, parentPath, oldName, newName });
}

// ─── Валидация — ПОЛНОСТЬЮ ПО ОРИГИНАЛУ BusTools (bus_tools.py) ───
// _load_val_map: парсит xlsx из папки валидации → val_map {date|exit|route}
// _process_validation: для каждого рейса извлекает выход, ищет в val_map
// Формат xlsx: 01.05.2026_А_219_704.xlsx (parts[0]=date, route=parts[1..2], exit=parts[-1])

// Построить val_map из папки валидации (вызывается ОДИН раз перед циклом по датам)
async function _buildValMap(valHandleId) {
    const valMap = {};  // key: "date|exit|route" → { filePath: [parts], fileName: string }
    try {
        const valFiles = await orgReadDir(valHandleId, []);
        const xlsxFiles = valFiles.filter(f => f.name.endsWith('.xlsx') || f.name.endsWith('.xls'));

        for (const xf of xlsxFiles) {
            const vfn = xf.name.replace(/\.[^.]+$/, '');  // без расширения
            const parts = vfn.split('_');
            if (parts.length < 3) continue;

            let v_date = parts[0];
            let v_route_raw, v_exit;

            if (parts.length === 4) {
                // 01.05.2026_А_219_704 → route_raw = "А_219", exit = "704"
                v_route_raw = parts[1] + '_' + parts[2];
                v_exit = parts[3];
            } else {
                // 01.05.2026_219_704 → route_raw = "219", exit = "704"
                v_route_raw = parts[1];
                v_exit = parts[2];
            }

            // Убрать префикс А_ из номера маршрута
            const v_route = v_route_raw.replace(/^[АAАaA]_/, '');
            const key = `${v_date}|${v_exit}|${v_route}`;

            if (!valMap[key]) {
                valMap[key] = { filePath: [xf.name], fileName: xf.name };
            }
        }
        batchLog(`  📋 val_map: ${Object.keys(valMap).length} записей загружено`);
        const keys = Object.keys(valMap);
        if (keys.length > 0) {
            batchLog(`  📋 пример: ${keys.slice(0, 3).join(', ')}${keys.length > 3 ? '...' : ''}`);
        } else {
            batchLog(`  ⚠️ xlsx файлы не найдены или не распознаны!`);
        }
    } catch (e) {
        batchLog(`  ⚠️ Ошибка чтения папки валидации: ${e.message}`);
    }
    return valMap;
}

// Извлечь выход (гаражный номер) из имени папки рейса
// Python: re.search(r'\s(\d+)(\s+(пр|обр))?(\s+(нет тр и нет вал|нет вал|нет тр))?(\s+\(рейс\s+\d+\))?$', trip_name)
function _extractExitNum(tripName) {
    const m = tripName.match(/\s(\d+)(?:\s+(?:пр|обр))?(?:\s+(?:нет тр и нет вал|нет вал|нет тр))?(?:\s+\(рейс\s+\d+\))?$/);
    if (m) return m[1];
    // Fallback: последнее число из 3+ цифр
    const nums = tripName.match(/\b(\d{3,4})\b/g);
    if (nums && nums.length >= 1) return nums[nums.length - 1];
    return null;
}

// Валидация для одной даты маршрута
async function orgRunValidation(targetHandleId, valHandleId, valMap, route, dateStr) {
    if (!valMap || Object.keys(valMap).length === 0) return;
    await v208_ensureMarks();   // ⭐ v208: гос номера из «Отметок выхода» (лениво, один раз)
    const routeStr = String(route);
    // ⭐ v259: реальная папка даты на диске — «26.11.2026» ИЛИ «26.11.2026 (53 пр.,
    //   53 обр.)». Раньше читалась только голая: пересчитанные папки валидация
    //   молча пропускала (orgReadDir бросал NotFound → return), а «нет вал»
    //   пометки не доходили до готовых рейсов.
    const dateDirName = await orgResolveDateDirName(targetHandleId, routeStr, dateStr, true);
    let vp = 0, vn = 0;

    try {
        // Подпапки рейсов в target/route/<реальная папка даты>/
        let tripFolders = [];
        try {
            const dateEntries = await orgReadDir(targetHandleId, [routeStr, dateDirName]);
            tripFolders = dateEntries.filter(e => e.kind === 'directory');
        } catch (e) { return; }

        for (const tf of tripFolders) {
            const tripName = tf.name;
            // Пропускаем уже обработанные (уже есть "нет вал" в имени)
            if (tripName.includes('нет вал')) continue;

            const hasNt = tripName.includes(' нет тр');
            const exitNum = _extractExitNum(tripName);
            if (!exitNum) continue;

            const valKey = `${dateStr}|${exitNum}|${routeStr}`;
            const valEntry = valMap[valKey];

            if (valEntry) {
                // Есть валидация — копируем как {tripName}.xlsx (без "нет тр" в имени файла!)
                const xlsxBase = tripName.replace(/\s+нет тр$/, '');
                const destXlsxName = `${xlsxBase}.xlsx`;
                try {
                    const tripFiles = await orgReadDir(targetHandleId, [routeStr, dateDirName, tripName]);
                    const alreadyHas = tripFiles.some(f => f.name === destXlsxName);
                    if (!alreadyHas) {
                        const data = await orgReadFile(valHandleId, valEntry.filePath);
                        await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, destXlsxName], data);
                        batchLog(`  📋 ${valEntry.fileName} → ${route}/${dateDirName}/${tripName}/`);
                        vp++;
                    } else {
                        batchLog(`  ⏭️ Уже есть: ${tripName}`);
                    }
                } catch (e) {
                    batchLog(`  ⚠️ Копирование: ${e.message}`);
                }
            } else {
                // Нет валидации — «нет вал.xlsx» С ДАННЫМИ (⭐ v208) + переименование папки рейса
                // XLSX имя БЕЗ "нет тр" — только "нет вал"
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
                        batchLog(`  ⚠️ ${noValName} → ${route}/${dateDirName}/${tripName}/`);
                        vn++;
                    } else {
                        // ⭐ v208: старый «нет вал.xlsx» мог остаться ПУСТЫМ (v207 и раньше) —
                        //   перезаписываем с данными, чтобы не удалять руками
                        try {
                            const oldBytes = new Uint8Array(await orgReadFile(targetHandleId, [routeStr, dateDirName, tripName, noValName]));
                            if (!_novalXlsxHasRows(oldBytes)) {
                                await orgWriteFile(targetHandleId, [routeStr, dateDirName, tripName, noValName], _createNoValXlsxBlob(_noValInfo));
                                batchLog(`  ♻️ ${noValName}: был пустой — заполнен (v208)`);
                                vn++;
                            }
                        } catch (_) { /* skip */ }
                    }
                } catch (e) { /* skip */ }

                // ⭐ v44.12: УБРАНО перемещение в "НЕТ ТР И ВАЛ" из валидации
                //   Теперь валидация только копирует .xlsx или создаёт placeholder + переименовывает
                //   Перемещение "нет тр" без валидации делается ПОСЛЕ всех дат (в pipeline)
                
                // Переименовать папку рейса: добавить " нет вал" (или " нет тр и нет вал")
                // ⭐ v212 FIX: суффикс вставляется ПЕРЕД хвостом «(рейс N)» — раньше
                //   получалось «… (рейс 2) нет вал», такое имя не разбиралось
                //   парсером (_v205_TRIP_RE ждёт суффиксы до хвоста) и рейс
                //   выпадал из счёта сверки с планом
                if (!tripName.includes('нет вал')) {
                    const _tail212 = (tripName.match(/\s+\(рейс\s+\d+\)\s*$/) || [''])[0];
                    const _base212 = _tail212 ? tripName.slice(0, tripName.length - _tail212.length) : tripName;
                    let newName;
                    if (hasNt) {
                        newName = _base212.replace(' нет тр', ' нет тр и нет вал') + _tail212;
                    } else {
                        newName = _base212 + ' нет вал' + _tail212;
                    }
                    try {
                        await orgRenameDir(targetHandleId, [routeStr, dateDirName], tripName, newName);
                        // ⭐ v212: журнал правок — рейс изменён валидацией
                        RJ.rec(routeStr, 'changed', dateStr,
                            `${dateStr}/${tripName} → ${newName} — ${hasNt ? 'нет трека и нет валидации' : 'нет валидации'}`);
                        batchLog(`  📁 ${tripName} → ${newName}`);
                        await sleep(200);
                    } catch (e) {
                        batchLog(`  ⚠️ ${tripName}: ${e.message}`);
                    }
                }
            }
        }
        batchLog(`  📋 ${route}/${dateStr}: ${vp} скопировано, ${vn} нет вал (папка «${dateDirName}»)`);
    } catch (e) {
        batchLog(`  ❌ Валидация ${route}/${dateStr}: ${e.message}`);
    }
}

// ⭐ v32: Сборка списка рейсов без валидации
//   Проход по папке target/route/date/ → ищем папки с "нет вал" в имени
//   Возвращает массив {date, time, dir, exit, garage, folder}
async function _collectNoValidation(targetHandleId, route) {
    const result = [];
    try {
        const routeStr = String(route);
        const dateFolders = await orgReadDir(targetHandleId, [routeStr]);
        for (const df of dateFolders) {
            if (df.kind !== 'directory') continue;
            const dateName = df.name;
            // Извлечь дату из имени папки (может быть "01.07.2026" или "01.07.2026 (1)")
            const dateMatch = dateName.match(/^(\d{2}\.\d{2}\.\d{4})/);
            const date = dateMatch ? dateMatch[1] : dateName;

            // Прочитать подпапки рейсов
            let tripFolders = [];
            try {
                tripFolders = await orgReadDir(targetHandleId, [routeStr, dateName]);
            } catch (e) { continue; }

            for (const tf of tripFolders) {
                if (tf.kind !== 'directory') continue;
                const tripName = tf.name;

                // Проверить — есть ли "нет вал" в имени папки
                if (!tripName.includes('нет вал')) continue;

                // Извлечь данные из имени: "01.07.2026 05:16 пр exit301 нет вал"
                // или "01.07.2026 05:16 пр exit301 нет тр и нет вал"
                const timeMatch = tripName.match(/(\d{2}:\d{2})/);
                const dirMatch = tripName.match(/\s(пр|обр)\s/);
                const exitMatch = tripName.match(/exit(\d+)/);
                const garageMatch = tripName.match(/g(\d+)/);

                result.push({
                    date: date,
                    time: timeMatch ? timeMatch[1] : '?',
                    dir: dirMatch ? dirMatch[1] : '?',
                    exit: exitMatch ? exitMatch[1] : '?',
                    garage: garageMatch ? garageMatch[1] : '',
                    folder: tripName,
                });
            }
        }
    } catch (e) {
        plLog(`  ⚠️ Ошибка сбора "нет вал": ${e.message}`);
    }
    return result;
}

