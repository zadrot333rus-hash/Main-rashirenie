/* dir-picker.js — File System Access API bridge
   Injected into PAGE CONTEXT via chrome.runtime.getURL()
   Handles: showDirectoryPicker, showOpenFilePicker, writeFile, readFile, readDir, renameDir, removeEntry, moveFile
   v120: +IndexedDB persistence (GFS_PICK/FILE with saveKey, GFS_RESTORE/FILE)
   v121: +FS-API compat: если showOpenFilePicker/showDirectoryPicker отсутствуют
         (портал по http://, старый/ограниченный Chromium) — диагностика причины,
         безопасный fallback выбора ФАЙЛА через <input type="file"> (только чтение),
         понятные русские ошибки вместо «… is not a function» для выбора папки
   v226: +надёжное сохранение ФАЙЛОВ: в IndexedDB пишется запись
         {handle, name, size, lastModified, savedAt, snapshot:Blob}.
         Chrome не всегда вспоминает разрешение на файл после перезапуска
         браузера (для папок вспоминает, для файлов — нет), поэтому вместе
         с дескриптором хранится СНИМОК содержимого: файл доступен всегда,
         а живой доступ возвращается одним кликом (GFS_RESUME_FILE —
         requestPermission из обработчика клика, где user gesture разрешён).
         Старые записи (голый хендл) читаются как раньше.
   v227: +GFS_SUBDIR / GFS_SUBFILE — сохранить подпапку/файл уже выбранного
         корня под своим saveKey (без диалога). Основа «🪄 Автонастройки»:
         пользователь выбирает ОДНУ общую папку, а ПУЛЬТ раскидывает её
         подпапки по слотам (рабочая, скриншоты, валидация, …).

   Required in manifest.json:
     "web_accessible_resources": [{ "resources": ["dir-picker.js"], "matches": ["<all_urls>"] }]
*/
(function () {
    if (window.__garageDirPicker) return;
    window.__garageDirPicker = true;

    /* ── FIX (compat v121): окружение без File System Access API ──
       Симптом (консоль страницы):
         ❌ window.showOpenFilePicker is not a function
         ❌ window.showDirectoryPicker is not a function
       Причины: портал открыт по http:// (API работает только на https://),
       либо старый/ограниченный Chromium. С фиксами это НЕ связано — на таких
       ПК скрипт падал так же и до них.
       Что делает блок (консервативно):
       • если нативный API есть — НИЧЕГО не меняет (нулевое влияние);
       • showOpenFilePicker — безопасный fallback через <input type="file">:
         путь только на чтение, данные не теряются;
       • showDirectoryPicker — fallback сознательно НЕ ставим: запись в выбранную
         папку без API невозможна, молчаливая подмена была бы опаснее честной
         ошибки (сообщение — в GFS_PICK ниже). */
    (function fsCompat() {
        try {
            const hasOpen = typeof window.showOpenFilePicker === 'function';
            const hasDir = typeof window.showDirectoryPicker === 'function';
            if (hasOpen && hasDir) return;

            const proto = (window.location && window.location.protocol) || '?';
            window.__fsApiCause = (window.isSecureContext === false)
                ? 'портал открыт по ' + proto + ' (API доступен только на https://)'
                : 'браузер не поддерживает File System Access API';
            console.warn('[dir-picker] ⚠️ ' + window.__fsApiCause + '.\n' +
                'Выбор файла (xlsx) и drag&drop — работают. Выбор папки и запись в неё — нет.\n' +
                'Полный режим: открыть портал по https:// в Chrome/Edge 86+.');

            if (!hasOpen) {
                let _cancelActive = null; // прерывает предыдущий незакрытый диалог

                function _pickViaInput(opts) {
                    return new Promise((resolve, reject) => {
                        if (_cancelActive) { try { _cancelActive(); } catch (_) {} _cancelActive = null; }

                        const input = document.createElement('input');
                        input.type = 'file';
                        input.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0;';
                        if (opts.multiple) input.multiple = true;
                        if (opts.accept) input.accept = opts.accept;

                        let done = false, lostFocus = false, focusTimer = null, watchdog = null;
                        const abortErr = () => { const e = new Error('The user aborted a request.'); e.name = 'AbortError'; return e; };

                        const settle = (err, files) => {
                            if (done) return;
                            done = true; _cancelActive = null;
                            window.removeEventListener('focus', onFocus, true);
                            window.removeEventListener('blur', onBlur, true);
                            clearTimeout(focusTimer); clearTimeout(watchdog);
                            try { input.remove(); } catch (_) {}
                            if (err) reject(err); else resolve(files);
                        };
                        const onBlur = () => { lostFocus = true; };
                        const onFocus = () => { // фокус вернулся: 1.5 с без change = «Отмена»
                            clearTimeout(focusTimer);
                            focusTimer = setTimeout(() => settle(abortErr()), 1500);
                        };

                        input.addEventListener('change', () => {
                            const files = Array.prototype.slice.call(input.files || []);
                            if (files.length) settle(null, files); else settle(abortErr());
                        });
                        input.addEventListener('cancel', () => settle(abortErr())); // Chrome 113+

                        window.addEventListener('blur', onBlur, true);
                        window.addEventListener('focus', onFocus, true);
                        (document.documentElement || document.body).appendChild(input);
                        _cancelActive = () => settle(abortErr());

                        // программный вызов без клика: браузер молча игнорирует click() — не вешаем промис
                        const nav = (typeof navigator !== 'undefined' && navigator) || window.navigator || {};
                        if (nav.userActivation && !nav.userActivation.isActive) {
                            const e = new Error('Выбор файла должен запускаться кликом по кнопке (user gesture required)');
                            e.name = 'SecurityError';
                            settle(e);
                            return;
                        }
                        // если диалог вообще не открылся — отклоняем через 5 с, промис не висит
                        watchdog = setTimeout(() => {
                            if (!done && !lostFocus) {
                                const e = new Error('Диалог выбора файла не открылся — нужен клик по кнопке');
                                e.name = 'NotAllowedError';
                                settle(e);
                            }
                        }, 5000);

                        input.click();
                    });
                }

                window.showOpenFilePicker = async function (options) {
                    options = options || {};
                    let accept = '';
                    try {
                        const exts = [];
                        (options.types || []).forEach(t => {
                            if (t && t.accept) Object.keys(t.accept).forEach(mime => {
                                (t.accept[mime] || []).forEach(ext => exts.push(String(ext)));
                            });
                        });
                        if (exts.length) accept = exts.join(',');
                    } catch (_) {}
                    const files = await _pickViaInput({ multiple: !!options.multiple, accept });
                    console.log('[dir-picker] 📄 файл выбран через fallback-input' + (accept ? ' (фильтр: ' + accept + ')' : ''));
                    return files.map(f => ({
                        kind: 'file',
                        name: f.name,
                        getFile: () => Promise.resolve(f),
                        queryPermission: () => Promise.resolve('granted'),
                        requestPermission: () => Promise.resolve('granted'),
                        isSameEntry: other => Promise.resolve(!!(other && other.__fsFileRef === f)),
                        __fsFileRef: f
                    }));
                };
            }
        } catch (e) {
            try { console.warn('[dir-picker] FS-compat не установлен — поведение как до патча:', e && e.message); } catch (_) {}
        }
    })();

    const _handles = {};
    let _idCounter = 0;

    // ── IndexedDB: сохранение хендлов между сессиями ──
    const _DB_NAME = 'gfs_handles', _DB_VER = 1, _STORE = 'handles';
    function _openDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(_DB_NAME, _DB_VER);
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains(_STORE))
                    req.result.createObjectStore(_STORE);
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }
    async function _dbSave(key, handle) {
        const db = await _openDB();
        return new Promise((res, rej) => {
            const tx = db.transaction(_STORE, 'readwrite');
            tx.objectStore(_STORE).put(handle, key);
            tx.oncomplete = res;
            tx.onerror = () => rej(tx.error);
        });
    }
    async function _dbLoad(key) {
        const db = await _openDB();
        return new Promise((res, rej) => {
            const tx = db.transaction(_STORE, 'readonly');
            const req = tx.objectStore(_STORE).get(key);
            req.onsuccess = () => res(req.result || null);
            req.onerror = () => rej(tx.error);
        });
    }

    // ⭐ v226: сохранить ЗАПИСЬ файла: дескриптор + метаданные + снимок (Blob).
    // Снимок переживает перезапуск браузера БЕЗ разрешения: файл остаётся
    // доступным для чтения (замороженная копия), а живой дескриптор
    // возвращается одним кликом (GFS_RESUME_FILE).
    // Если дескриптор не клонируется (fallback-объект из input — IDB put()
    // бросает DataCloneError СИНХРОННО) — повторяем запись без него.
    function _tryPut(db, rec, key) {
        return new Promise((resolve) => {
            let settled = false;
            const done = (ok) => { if (!settled) { settled = true; resolve(ok); } };
            try {
                const tx = db.transaction(_STORE, 'readwrite');
                const put = tx.objectStore(_STORE).put(rec, key);
                put.onsuccess = () => done(true);
                put.onerror = () => done(false);   // асинхронная ошибка → далее onabort
                tx.onabort = () => done(false);
            } catch (_) { done(false); }   // синхронный DataCloneError и т.п.
        });
    }
    async function _dbSaveFileRecord(saveKey, fh, file) {
        const db = await _openDB();
        const rec = {
            v: 2,
            name: file && file.name ? file.name : (fh && fh.name) || 'файл',
            size: file && file.size ? file.size : 0,
            lastModified: file && file.lastModified ? file.lastModified : null,
            savedAt: Date.now(),
            snapshot: (file instanceof Blob) ? file : null,   // Blob клонируется в IDB
            handle: fh || null
        };
        // попытка 1: полная запись с дескриптором
        if (await _tryPut(db, rec, saveKey)) return true;
        // попытка 2: без дескриптора (нужен хотя бы снимок)
        return await _tryPut(db, Object.assign({}, rec, { handle: null }), saveKey);
    }

    // ⭐ v226: нормализация записи файла (v1 — голый хендл; v2 — запись с метаданными)
    function _recNormalize(rec) {
        if (!rec) return null;
        if (rec.kind === 'file' || rec.kind === 'directory') {
            return { v: 1, handle: rec, name: rec.name || 'файл', size: null, lastModified: null, savedAt: null, snapshot: null };
        }
        if (!rec.handle && !(rec.snapshot instanceof Blob)) return null;
        return rec;
    }

    window.addEventListener('message', async (e) => {
        if (e.source !== window) return; // FIX (audit 5.4): отклоняем сообщения из iframe и других окон
        const d = e.data;
        if (!d || typeof d.type !== 'string' || !d.type.startsWith('GFS_')) return;
        const { type, id } = d;

        try {
            // ── PICK FILE (с сохранением записи в IndexedDB: дескриптор + снимок) ──
            if (type === 'GFS_PICK_FILE') {
                // FIX (compat v121): понятное сообщение, если fallback тоже не встал
                if (typeof window.showOpenFilePicker !== 'function') {
                    throw new Error('Выбор файла недоступен: ' + (window.__fsApiCause || 'File System Access API отсутствует') + '. Используйте drag&drop для XLSX или откройте портал по https:// в Chrome/Edge 86+');
                }
                const [fh] = await window.showOpenFilePicker({
                    types: d.types || undefined,
                    multiple: false
                });
                const fid = 'f' + (++_idCounter);
                _handles[fid] = fh;
                const file = await fh.getFile();
                if (d.saveKey) {
                    const saved = await _dbSaveFileRecord(d.saveKey, fh, file);
                    if (!saved) console.warn('[dir-picker] ⚠️ файл не сохранён в IndexedDB:', d.saveKey);
                }
                window.postMessage({ type: 'GFS_OK', id, handleId: fid, name: file.name, size: file.size, lastModified: file.lastModified || null }, '*');
            }

            // ── RESTORE FILE из IndexedDB (v226: живой доступ → снимок) ──
            else if (type === 'GFS_RESTORE_FILE') {
                const rec = _recNormalize(await _dbLoad(d.saveKey));
                if (!rec) throw new Error('Handle not found: ' + d.saveKey);
                if (rec.handle) {
                    let perm = 'prompt';
                    try { perm = await rec.handle.queryPermission({ mode: 'read' }); } catch (_) {}
                    if (perm === 'granted') {
                        const fid = 'f' + (++_idCounter);
                        _handles[fid] = rec.handle;
                        let name = rec.name, size = rec.size;
                        try { const f = await rec.handle.getFile(); name = f.name; size = f.size; } catch (_) {}
                        window.postMessage({ type: 'GFS_OK', id, handleId: fid, name, size, live: true }, '*');
                        return;
                    }
                    // perm === 'prompt' → requestPermission без user gesture
                    // невозможен — не кидаем ошибку, пробуем снимок ниже.
                }
                if (rec.snapshot instanceof Blob) {
                    // ⭐ v226: замороженная копия — читается без разрешения.
                    // Адаптер кладётся в _handles: GFS_READFILE видит kind:'file'
                    // и читает через getFile() — конвейеру ничего менять не нужно.
                    const fid = 'f' + (++_idCounter);
                    const snap = rec.snapshot;
                    _handles[fid] = {
                        kind: 'file', __snapshot: true,
                        getFile: () => Promise.resolve(snap)
                    };
                    window.postMessage({ type: 'GFS_OK', id, handleId: fid, name: rec.name, size: snap.size, frozen: true, savedAt: rec.savedAt || null, lastModified: rec.lastModified || null, hasHandle: !!rec.handle }, '*');
                    return;
                }
                throw new Error('Нет сохранённого доступа к файлу: ' + d.saveKey);
            }

            // ── RESUME FILE (v226): вернуть живой доступ по клику (user gesture) ──
            else if (type === 'GFS_RESUME_FILE') {
                const rec = _recNormalize(await _dbLoad(d.saveKey));
                if (!rec) throw new Error('Handle not found: ' + d.saveKey);
                if (!rec.handle) throw new Error('Дескриптор не сохранён — выберите файл кнопкой ещё раз');
                let perm = await rec.handle.queryPermission({ mode: 'read' });
                if (perm !== 'granted') perm = await rec.handle.requestPermission({ mode: 'read' });
                if (perm !== 'granted') throw new Error('Разрешение не выдано');
                const fid = 'f' + (++_idCounter);
                _handles[fid] = rec.handle;
                const f = await rec.handle.getFile();
                // обновить снимок в записи (свежая копия на случай следующего перезапуска)
                if (f instanceof Blob) { try { await _dbSaveFileRecord(d.saveKey, rec.handle, f); } catch (_) {} }
                window.postMessage({ type: 'GFS_OK', id, handleId: fid, name: f.name, size: f.size, live: true, lastModified: f.lastModified || null }, '*');
            }

            // ── PICK DIRECTORY (с опциональным сохранением в IndexedDB) ──
            else if (type === 'GFS_PICK') {
                // FIX (compat v121): понятное сообщение вместо «showDirectoryPicker is not a function»
                if (typeof window.showDirectoryPicker !== 'function') {
                    throw new Error('Выбор папки недоступен: ' + (window.__fsApiCause || 'File System Access API отсутствует') + '. Запись в выбранную папку без этого API невозможна — откройте портал по https:// в Chrome/Edge 86+. Выбор файла (xlsx) и drag&drop работают уже сейчас');
                }
                const h = await window.showDirectoryPicker({ mode: 'readwrite' });
                const hid = 'h' + (++_idCounter);
                _handles[hid] = h;
                if (d.saveKey) { try { await _dbSave(d.saveKey, h); } catch (_) {} }
                window.postMessage({ type: 'GFS_OK', id, handleId: hid, name: h.name }, '*');
            }

            // ── RESTORE DIRECTORY из IndexedDB (без диалога) ──
            else if (type === 'GFS_RESTORE') {
                const h = await _dbLoad(d.saveKey);
                if (!h) throw new Error('Handle not found: ' + d.saveKey);
                let perm = await h.queryPermission({ mode: 'readwrite' });
                if (perm !== 'granted') {
                    perm = await h.requestPermission({ mode: 'readwrite' });
                    if (perm !== 'granted') throw new Error('Permission denied for: ' + d.saveKey);
                }
                const hid = 'h' + (++_idCounter);
                _handles[hid] = h;
                window.postMessage({ type: 'GFS_OK', id, handleId: hid, name: h.name }, '*');
            }

            // ── SUBDIR (v227): сохранить ПОДПАПКУ уже выбранного корня ──
            //   под собственным saveKey — как будто пользователь выбрал её
            //   кнопкой вручную. path: [] сохраняет сам корень.
            //   Нужно для «🪄 Автонастройки»: корень выбирается один раз,
            //   а слоты (рабочая/скриншоты/валидация/…) получают его подпапки.
            else if (type === 'GFS_SUBDIR') {
                const { rootHandleId, path, saveKey } = d;
                let dir = _handles[rootHandleId];
                if (!dir) throw new Error('Root handle not found: ' + rootHandleId);
                for (const p of (Array.isArray(path) ? path : [])) {
                    dir = await dir.getDirectoryHandle(p);
                }
                if (!saveKey) throw new Error('GFS_SUBDIR: saveKey обязателен');
                const hid = 'h' + (++_idCounter);
                _handles[hid] = dir;
                try { await _dbSave(saveKey, dir); } catch (_) {}
                window.postMessage({ type: 'GFS_OK', id, handleId: hid, name: dir.name }, '*');
            }

            // ── SUBFILE (v227): сохранить ФАЙЛ из уже выбранного корня ──
            //   (дескриптор + снимок, как GFS_PICK_FILE) — без диалога.
            else if (type === 'GFS_SUBFILE') {
                const { rootHandleId, path, saveKey } = d;
                let dir = _handles[rootHandleId];
                if (!dir) throw new Error('Root handle not found: ' + rootHandleId);
                const parts = Array.isArray(path) ? [...path] : [];
                if (parts.length === 0) throw new Error('GFS_SUBFILE: path пуст');
                const fname = parts.pop();
                if (parts.length > 0) for (const p of parts) dir = await dir.getDirectoryHandle(p);
                const fh = await dir.getFileHandle(fname);
                const file = await fh.getFile();
                const fid = 'f' + (++_idCounter);
                _handles[fid] = fh;
                if (saveKey) {
                    const saved = await _dbSaveFileRecord(saveKey, fh, file);
                    if (!saved) console.warn('[dir-picker] ⚠️ файл не сохранён в IndexedDB:', saveKey);
                }
                window.postMessage({ type: 'GFS_OK', id, handleId: fid, name: file.name, size: file.size, lastModified: file.lastModified || null }, '*');
            }

            // ── WRITE FILE (create nested dirs automatically) ──
            else if (type === 'GFS_WRITE') {
                const { handleId, parts, data } = d;
                let dir = _handles[handleId];
                if (!dir) throw new Error('Handle not found: ' + handleId);
                for (let i = 0; i < parts.length - 1; i++) {
                    dir = await dir.getDirectoryHandle(parts[i], { create: true });
                }
                const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
                const w = await fh.createWritable();
                await w.write(data);
                await w.close();
                window.postMessage({ type: 'GFS_OK', id }, '*');
            }

            // ── READ FILE → ArrayBuffer ──
            else if (type === 'GFS_READFILE') {
                const { handleId, path } = d;
                let dir = _handles[handleId];
                if (!dir) throw new Error('Handle not found: ' + handleId);
                // v120: если handle — это файл (не директория), читаем напрямую
                if (dir.kind === 'file') {
                    const file = await dir.getFile();
                    const buf = await file.arrayBuffer();
                    window.postMessage({ type: 'GFS_OK', id, data: buf, size: file.size }, '*', [buf]);
                } else {
                    const parts = [...path];
                    const fname = parts.pop();
                    if (parts.length > 0) for (const p of parts) dir = await dir.getDirectoryHandle(p);
                    const fh = await dir.getFileHandle(fname);
                    const file = await fh.getFile();
                    const buf = await file.arrayBuffer();
                    window.postMessage({ type: 'GFS_OK', id, data: buf, size: file.size }, '*', [buf]);
                }
            }

            // ── LIST DIRECTORY (includes file size) ──
            else if (type === 'GFS_READDIR') {
                const { handleId, path } = d;
                let dir = _handles[handleId];
                if (path && path.length > 0) {
                    for (const p of path) dir = await dir.getDirectoryHandle(p);
                }
                const entries = [];
                for await (const [name, handle] of dir.entries()) {
                    const entry = { name, kind: handle.kind };
                    if (handle.kind === 'file') {
                        try {
                            const f = await handle.getFile();
                            entry.size = f.size;
                        } catch (_) { entry.size = 0; }
                    }
                    entries.push(entry);
                }
                window.postMessage({ type: 'GFS_OK', id, entries }, '*');
            }

            // ── REMOVE ENTRY (file or directory) ──
            else if (type === 'GFS_REMOVE') {
                const { handleId, path } = d;
                let dir = _handles[handleId];
                const parts = [...path];
                const fname = parts.pop();
                if (parts.length > 0) for (const p of parts) dir = await dir.getDirectoryHandle(p);
                await dir.removeEntry(fname, { recursive: true });
                window.postMessage({ type: 'GFS_OK', id }, '*');
            }

            // ── RENAME DIRECTORY (native move() + fallback copy+delete) ──
            else if (type === 'GFS_RENAMEDIR') {
                const { handleId, parentPath, oldName, newName } = d;
                let parentDir = _handles[handleId];
                if (parentPath && parentPath.length > 0) {
                    for (const p of parentPath) parentDir = await parentDir.getDirectoryHandle(p);
                }
                const oldDir = await parentDir.getDirectoryHandle(oldName);

                // ⭐ v44.2: Попробовать нативный move() (Chrome 111+)
                if (typeof oldDir.move === 'function') {
                    try {
                        await oldDir.move(newName);
                        console.log('[GFS_RENAMEDIR] ✅ move() succeeded:', oldName, '→', newName);
                        window.postMessage({ type: 'GFS_OK', id, removed: true }, '*');
                        return;
                    } catch (moveErr) {
                        console.warn('[GFS_RENAMEDIR] move() failed:', moveErr.message, '— fallback to copy+delete');
                    }
                }

                // ⭐ Fallback: copy + delete
                const newDir = await parentDir.getDirectoryHandle(newName, { create: true });

                async function copyRecursive(srcDir, destDir) {
                    for await (const [name, handle] of srcDir.entries()) {
                        if (handle.kind === 'file') {
                            const file = await handle.getFile();
                            const data = await file.arrayBuffer();
                            const fh = await destDir.getFileHandle(name, { create: true });
                            const w = await fh.createWritable();
                            await w.write(data);
                            await w.close();
                        } else {
                            const subDest = await destDir.getDirectoryHandle(name, { create: true });
                            await copyRecursive(handle, subDest);
                        }
                    }
                }
                await copyRecursive(oldDir, newDir);
                console.log('[GFS_RENAMEDIR] ✅ copy done:', oldName, '→', newName);

                // ⭐ v44.2: Жёсткое удаление старой папки
                await new Promise(r => setTimeout(r, 1500));  // большая пауза

                let removed = false;
                let lastErr = '';
                for (let attempt = 0; attempt < 15 && !removed; attempt++) {  // 15 попыток!
                    if (attempt > 0) await new Promise(r => setTimeout(r, 1000 + 500 * attempt));
                    try {
                        // Перечитать parentDir (возможно handle устарел)
                        parentDir = _handles[handleId];
                        if (parentPath && parentPath.length > 0) {
                            for (const p of parentPath) parentDir = await parentDir.getDirectoryHandle(p);
                        }
                        await parentDir.removeEntry(oldName, { recursive: true });

                        // ⭐ v44.2: Проверить что действительно удалилось
                        try {
                            await parentDir.getDirectoryHandle(oldName);
                            // Если получилось получить handle — папка ещё существует!
                            lastErr = 'Папка существует после removeEntry';
                            console.warn('[GFS_RENAMEDIR] attempt', attempt + 1, '— папка ещё существует');
                        } catch (checkErr) {
                            // Не удалось получить handle — значит папка удалена ✓
                            removed = true;
                            console.log('[GFS_RENAMEDIR] ✅ removed after attempt', attempt + 1);
                        }
                    } catch (e) {
                        lastErr = e.message;
                        console.warn('[GFS_RENAMEDIR] attempt', attempt + 1, 'failed:', lastErr);
                    }
                }

                if (!removed) {
                    // ⭐ v44.2: Последняя попытка — удалить файлы внутри по одному
                    console.warn('[GFS_RENAMEDIR] Попытка удалить файлы по одному');
                    try {
                        parentDir = _handles[handleId];
                        if (parentPath && parentPath.length > 0) {
                            for (const p of parentPath) parentDir = await parentDir.getDirectoryHandle(p);
                        }
                        const oldDir2 = await parentDir.getDirectoryHandle(oldName);
                        for await (const [name, handle] of oldDir2.entries()) {
                            try {
                                await oldDir2.removeEntry(name, { recursive: true });
                            } catch (_) {}
                        }
                        await new Promise(r => setTimeout(r, 500));
                        await parentDir.removeEntry(oldName, { recursive: true });
                        removed = true;
                        console.log('[GFS_RENAMEDIR] ✅ removed after file-by-file delete');
                    } catch (e) {
                        lastErr = e.message;
                    }
                }

                if (!removed) {
                    console.error('[GFS_RENAMEDIR] ❌ НЕ удалось удалить:', oldName, ':', lastErr);
                    window.postMessage({ type: 'GFS_ERR', id, error: 'Не удалось удалить старую папку: ' + lastErr }, '*');
                } else {
                    window.postMessage({ type: 'GFS_OK', id, removed: true }, '*');
                }
            }

            // ── MOVE FILE between handles (read → write → delete source) ──
            else if (type === 'GFS_MOVE') {
                const { srcHandleId, srcPath, dstHandleId, dstParts } = d;

                let srcDir = _handles[srcHandleId];
                if (!srcDir) throw new Error('Source handle not found: ' + srcHandleId);
                const srcParts = [...srcPath];
                const srcFname = srcParts.pop();
                if (srcParts.length > 0) for (const p of srcParts) srcDir = await srcDir.getDirectoryHandle(p);
                const srcFh = await srcDir.getFileHandle(srcFname);
                const file = await srcFh.getFile();
                const data = await file.arrayBuffer();

                let dstDir = _handles[dstHandleId];
                if (!dstDir) throw new Error('Dest handle not found: ' + dstHandleId);
                for (let i = 0; i < dstParts.length - 1; i++) {
                    dstDir = await dstDir.getDirectoryHandle(dstParts[i], { create: true });
                }
                const dstFh = await dstDir.getFileHandle(dstParts[dstParts.length - 1], { create: true });
                const w = await dstFh.createWritable();
                await w.write(data);
                await w.close();

                await srcDir.removeEntry(srcFname);
                window.postMessage({ type: 'GFS_OK', id }, '*');
            }

        } catch (err) {
            window.postMessage({ type: 'GFS_ERR', id, error: err.message }, '*');
        }
    });
})();