// AutoTrack v261 — перекрёстная сверка отчёта выполненных рейсов.
// Read-only: ничего не удаляет и не меняет в исходных данных.
(function () {
    'use strict';
    if (!window.__AT_DASHBOARD__) return;

    var STATE = { file: null, packagedBuffer: null, running: false };
    var REPORT_NAME = 'report_executed_rounds_detail 2026-11-01-2026-11-30.xlsx';

    function atNormTime(v) {
        var s = String(v == null ? '' : v).trim();
        var m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
        if (m) return String(Number(m[1])).padStart(2, '0') + ':' + m[2];
        if (/^\d+(\.\d+)?$/.test(s)) {
            var n = Number(s);
            if (n >= 0 && n < 1) {
                var mins = Math.round(n * 1440);
                return String(Math.floor(mins / 60) % 24).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
            }
        }
        return s;
    }

    function atDate(v) {
        var s = String(v == null ? '' : v).trim();
        if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
            var p = s.split('-');
            return p[2] + '.' + p[1] + '.' + p[0];
        }
        if (/^\d{5}(\.0+)?$/.test(s)) {
            var d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
            return String(d.getUTCDate()).padStart(2, '0') + '.' +
                String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
        }
        return '';
    }

    function atFlag(v) {
        var s = String(v == null ? '' : v).trim().toLowerCase();
        if (s === '1' || s === 'true' || s === 'да' || s === 'yes') return 1;
        if (s === '0' || s === 'false' || s === 'нет' || s === 'no') return 0;
        return null;
    }

    function atNormPlate(v) {
        return String(v == null ? '' : v).toUpperCase().replace(/[\s\-]/g, '').trim();
    }

    function atNormExit(v) {
        var s = String(v == null ? '' : v).trim();
        return typeof v208_stripZeroTail === 'function' ? v208_stripZeroTail(s) : s.replace(/\.0+$/, '');
    }

    function atPrevDate(date) {
        var p = String(date || '').split('.').map(Number);
        if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return '';
        var d = new Date(Date.UTC(p[2], p[1] - 1, p[0] - 1));
        return String(d.getUTCDate()).padStart(2, '0') + '.' +
            String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
    }

    function atMinutes(t) {
        var m = String(t || '').match(/^(\d{2}):(\d{2})$/);
        return m ? Number(m[1]) * 60 + Number(m[2]) : null;
    }

    function atHeaderCols(cells) {
        var out = {};
        Object.keys(cells || {}).forEach(function (k) {
            var h = String(cells[k] == null ? '' : cells[k]).trim().toLowerCase();
            if (/№\s*маршрута|номер маршрута/.test(h)) out.route = Number(k);
            else if (/^дата$/.test(h)) out.date = Number(k);
            else if (/направление/.test(h)) out.dir = Number(k);
            else if (/плановое время начала рейса/.test(h)) out.planTime = Number(k);
            else if (/фактическое время начала рейса/.test(h)) out.actualTime = Number(k);
            else if (/гар\.\s*номер|гаражный номер/.test(h)) out.garage = Number(k);
            else if (/государственный регистрационный номер тс/.test(h)) out.plate = Number(k);
            else if (/зачтенный/.test(h)) out.credited = Number(k);
            else if (/пунктуальность рейса/.test(h)) out.punctual = Number(k);
            else if (/фактическая транспортная работа/.test(h)) out.km = Number(k);
            else if (/наличие нарушения трассы маршрута/.test(h)) out.routeViolation = Number(k);
            else if (/наличие нарушений скоростного режима/.test(h)) out.speedViolation = Number(k);
            else if (/наличие нештатной ситуации/.test(h)) out.incident = Number(k);
            else if (/код ситуации/.test(h)) out.incidentCode = Number(k);
            else if (/описание ситуации/.test(h)) out.incidentDesc = Number(k);
            else if (/наименование брака/.test(h)) out.defect = Number(k);
        });
        return out;
    }

    async function atParseReport(arrayBuffer) {
        var zip = new _XlsxZip(new Uint8Array(arrayBuffer));
        await zip.parse();
        var ss = await _loadSharedStrings(zip);
        var all = [];
        await _parseSheet(zip, 0, ss, function (rowNum, cells) {
            all.push({ rowNum: rowNum, cells: cells });
        });
        var headerAt = -1, cols = null;
        for (var i = 0; i < Math.min(all.length, 20); i++) {
            var found = atHeaderCols(all[i].cells);
            if (found.route != null && found.date != null && found.planTime != null && found.actualTime != null) {
                headerAt = i;
                cols = found;
                break;
            }
        }
        if (headerAt < 0) throw new Error('Не найдена шапка отчёта: нужны «№ маршрута», «Дата», плановое и фактическое время.');
        var rows = [];
        for (var j = headerAt + 1; j < all.length; j++) {
            var c = all[j].cells || {};
            var route = String(c[cols.route] == null ? '' : c[cols.route]).trim().replace(/\.0+$/, '');
            var date = atDate(c[cols.date]);
            var planTime = atNormTime(c[cols.planTime]);
            var actualTime = atNormTime(c[cols.actualTime]);
            if (!route || !date || !/^\d{2}:\d{2}$/.test(planTime)) continue;
            var dirValue = String(cols.dir == null ? '0' : (c[cols.dir] == null ? '0' : c[cols.dir])).trim().toLowerCase();
            var dir = (dirValue === '1' || /обр|обрат/.test(dirValue)) ? '1' : '0';
            rows.push({
                rowNum: all[j].rowNum,
                route: route,
                date: date,
                dir: dir,
                planTime: planTime,
                actualTime: actualTime,
                garage: cols.garage == null ? '' : String(c[cols.garage] == null ? '' : c[cols.garage]).trim(),
                plate: cols.plate == null ? '' : String(c[cols.plate] == null ? '' : c[cols.plate]).trim(),
                credited: cols.credited == null ? null : atFlag(c[cols.credited]),
                punctual: cols.punctual == null ? null : atFlag(c[cols.punctual]),
                km: cols.km == null ? '' : String(c[cols.km] == null ? '' : c[cols.km]).trim(),
                routeViolation: cols.routeViolation == null ? null : atFlag(c[cols.routeViolation]),
                speedViolation: cols.speedViolation == null ? null : atFlag(c[cols.speedViolation]),
                incident: cols.incident == null ? null : atFlag(c[cols.incident]),
                incidentCode: cols.incidentCode == null ? '' : String(c[cols.incidentCode] || '').trim(),
                incidentDesc: cols.incidentDesc == null ? '' : String(c[cols.incidentDesc] || '').trim(),
                defect: cols.defect == null ? '' : String(c[cols.defect] || '').trim()
            });
        }
        if (!rows.length) throw new Error('В отчёте найдена шапка, но не найдено ни одной строки с маршрутом, датой и плановым временем.');
        return { rows: rows, headers: cols };
    }

    function atAddIssue(result, row, type, message) {
        result.issues.push({
            date: row.date, route: row.route, time: row.planTime,
            actual: row.actualTime, dir: row.dir === '0' ? 'прямое' : 'обратное',
            plate: row.plate, type: type, message: message
        });
        result.counts[type] = (result.counts[type] || 0) + 1;
    }

    async function atReadBraki(routes) {
        var out = [];
        var files = 0;
        var seen = new Set();
        if (!PIPELINE.brakiDir || !PIPELINE.brakiDir.handleId || typeof v199_parseBrakiFile !== 'function') return { cases: out, files: files };
        var entries;
        try { entries = await orgReadDir(PIPELINE.brakiDir.handleId, []); }
        catch (e) {
            if (typeof plLog === 'function') plLog('⚠️ Перекрёстная сверка: папка браков недоступна: ' + e.message);
            return { cases: out, files: files, error: e.message };
        }
        for (var i = 0; i < entries.length; i++) {
            var name = typeof entries[i] === 'string' ? entries[i] : entries[i].name;
            if (!/\.xlsx$/i.test(name) || !/брак/i.test(name)) continue;
            var m = name.match(/(\d+)\s*брак/i);
            if (m && routes.size && !routes.has(String(m[1]))) continue;
            try {
                var buf = await gfsReadFileBuf(PIPELINE.brakiDir.handleId, name);
                var parsed = await v199_parseBrakiFile(buf);
                files++;
                parsed.forEach(function (b) {
                    if (b.route && !routes.has(String(b.route))) return;
                    var key = b.id || [b.date, b.route, b.exit, b.t1, b.t2, b.group, b.reason].join('|');
                    if (seen.has(key)) return;
                    seen.add(key);
                    out.push(b);
                });
            } catch (e) {
                if (typeof plLog === 'function') plLog('⚠️ Перекрёстная сверка: не прочитан файл браков ' + name + ': ' + e.message);
            }
        }
        return { cases: out, files: files };
    }

    function atBrakMatch(row, exit, cases) {
        var actual = atMinutes(row.actualTime);
        if (actual == null) return null;
        var prev = atPrevDate(row.date);
        for (var i = 0; i < cases.length; i++) {
            var b = cases[i];
            if (String(b.route || '') !== row.route) continue;
            if (b.q === 0) continue; // «замена без потерь» — не считаем невыполненным рейсом
            if (b.exit && exit && atNormExit(b.exit) !== atNormExit(exit)) continue;
            var sameDate = b.date === row.date;
            var nightCarry = b.date === prev && actual < 240;
            if (!sameDate && !nightCarry) continue;
            if (b.t1m != null && b.t2m != null) {
                var t1 = b.t1m, t2 = b.t2m, a = actual;
                if (t2 < t1) {
                    t2 += 1440;
                    if (a < t1) a += 1440;
                } else if (nightCarry) {
                    a += 1440;
                }
                if (a < t1 || a >= t2) continue;
            }
            return b;
        }
        return null;
    }

    async function atScanTarget(rows) {
        var map = {};
        if (!ORG.targetDir || !ORG.targetDir.handleId) return null;
        var groups = {};
        rows.forEach(function (r) {
            var k = r.route + '|' + r.date;
            groups[k] = { route: r.route, date: r.date, report: (groups[k] ? groups[k].report : 0) + 1 };
        });
        for (var k in groups) {
            var g = groups[k];
            try {
                var routeEntries = await orgReadDir(ORG.targetDir.handleId, [g.route]);
                var dateDir = routeEntries.find(function (e) {
                    return e.kind === 'directory' && (e.name === g.date || e.name.indexOf(g.date + ' (') === 0);
                });
                if (!dateDir) { g.folders = 0; map[k] = g; continue; }
                var tripEntries = await orgReadDir(ORG.targetDir.handleId, [g.route, dateDir.name]);
                g.folders = tripEntries.filter(function (e) { return e.kind === 'directory'; }).length;
            } catch (_) { g.folders = null; }
            map[k] = g;
        }
        return Object.keys(map).map(function (k) { return map[k]; });
    }

    async function atRun() {
        if (STATE.running) return;
        STATE.running = true;
        var runBtn = document.getElementById('at-cross-run');
        var status = document.getElementById('at-cross-status');
        if (runBtn) runBtn.disabled = true;
        if (status) status.textContent = 'Читаю отчёт и сопоставляю источники…';
        try {
            var reportBuf = null;
            if (STATE.file && STATE.file.handleId) {
                reportBuf = await gfsReadFileBuf(STATE.file.handleId, STATE.file.name);
            } else if (STATE.packagedBuffer) {
                reportBuf = STATE.packagedBuffer;
            }
            if (!reportBuf) throw new Error('Сначала выберите Excel-отчёт.');
            var parsed = await atParseReport(reportBuf);
            var rows = parsed.rows;
            var result = { total: rows.length, counts: {}, issues: [], generalAvailable: false, marksAvailable: false, brakiAvailable: false, targetAvailable: false };
            var generalIndex = null;
            if (PIPELINE.xlsxFile && PIPELINE.xlsxFile.handleId) {
                try {
                    var generalBuf = await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name);
                    generalIndex = await _v191_buildObschayaIndex(generalBuf);
                    result.generalAvailable = true;
                } catch (e) {
                    if (typeof plLog === 'function') plLog('⚠️ «Общая» не прочитана: ' + e.message);
                }
            }
            if (ORG.marksDir && ORG.marksDir.handleId) {
                try { await v208_ensureMarks(); } catch (_) {}
            }
            result.marksAvailable = !!(ORG.exitMarks && ORG.exitMarks.lookup);
            var routeSet = new Set(rows.map(function (r) { return r.route; }));
            var brakiResult = await atReadBraki(routeSet);
            var braki = brakiResult.cases;
            result.brakiAvailable = brakiResult.files > 0;
            result.brakiFileCount = brakiResult.files;
            result.brakiError = brakiResult.error || '';
            var matchedGeneral = 0, statusMismatch = 0, marksCompared = 0, marksMissing = 0, plateMismatch = 0;
            var generalExits = new Map(), routeGroups = new Map();

            rows.forEach(function (row) {
                var key = row.route + '|' + row.date + '|' + row.planTime + '|' + row.dir;
                var ob = generalIndex && generalIndex.rows.get(key);
                if (ob) {
                    matchedGeneral++;
                    generalExits.set(key, ob.exit || '');
                    var gExec = atFlag(ob.exec);
                    if (row.credited != null && gExec != null && row.credited !== gExec) {
                        statusMismatch++;
                        atAddIssue(result, row, 'statusMismatch', 'Зачёт в отчёте (' + row.credited + ') не совпадает с выполнением в «Общей» (' + gExec + '). Это разные контрольные признаки — нужна проверка строки.');
                    }
                    if (result.marksAvailable && ob.exit) {
                        var dirLetter = row.dir === '0' ? 'А' : 'Б';
                        var markedGos = v208_lookupGos(row.date, row.route, atNormExit(ob.exit), dirLetter);
                        if (markedGos) {
                            marksCompared++;
                            if (row.plate && atNormPlate(row.plate) !== atNormPlate(markedGos)) {
                                plateMismatch++;
                                atAddIssue(result, row, 'plateMismatch', 'Госномер отчёта ' + row.plate + ' отличается от отметки выхода ' + markedGos + ' (выход ' + ob.exit + ').');
                            }
                        } else {
                            marksMissing++;
                        }
                    }
                } else if (generalIndex) {
                    atAddIssue(result, row, 'missingGeneral', 'Рейс из отчёта не найден в «Общей» по маршруту, дате, направлению и плановому времени.');
                }
                var groupKey = row.route + '|' + row.date;
                routeGroups.set(groupKey, (routeGroups.get(groupKey) || 0) + 1);
                if (row.credited === 0) atAddIssue(result, row, 'notCredited', 'В отчёте рейс отмечен как незачтённый.');
                if (row.punctual === 0) atAddIssue(result, row, 'late', 'В отчёте рейс отмечен как непунктуальный.');
                if (row.routeViolation === 1) atAddIssue(result, row, 'routeViolation', 'В отчёте отмечено нарушение трассы маршрута.');
                if (row.speedViolation === 1) atAddIssue(result, row, 'speedViolation', 'В отчёте отмечено нарушение скоростного режима.');
                if (row.incident === 1) atAddIssue(result, row, 'incident', 'Нештатная ситуация: ' + (row.incidentCode || '') + ' ' + (row.incidentDesc || ''));
                if (row.defect) atAddIssue(result, row, 'defect', 'В отчёте указано: ' + row.defect);
                var exit = ob && ob.exit ? ob.exit : '';
                var brak = atBrakMatch(row, exit, braki);
                if (brak) {
                    atAddIssue(result, row, 'brakiMatch', 'Совпадение с браком: ' + (brak.group || '') + ' ' + (brak.reason || brak.brak || '') + (brak.t1 || brak.t2 ? ' [' + (brak.t1 || '?') + '–' + (brak.t2 || '?') + ']' : ''));
                    if (brak.gar && row.garage && atNormExit(brak.gar) !== atNormExit(row.garage)) {
                        atAddIssue(result, row, 'brakiVehicleMismatch', 'Гаражный номер в браке (' + brak.gar + ') отличается от номера в отчёте (' + row.garage + '). Проверьте, не перепутан ли автобус/выход.');
                    }
                }
            });

            if (generalIndex) {
                result.generalRows = generalIndex.rows.size;
                result.matchedGeneral = matchedGeneral;
                result.statusMismatch = statusMismatch;
            }
            result.marksCompared = marksCompared;
            result.marksMissing = marksMissing;
            result.plateMismatch = plateMismatch;
            result.rowsNotCredited = rows.filter(function (r) { return r.credited === 0; }).length;
            result.late = rows.filter(function (r) { return r.punctual === 0; }).length;
            result.routeViolations = rows.filter(function (r) { return r.routeViolation === 1; }).length;
            result.speedViolations = rows.filter(function (r) { return r.speedViolation === 1; }).length;
            result.incidents = rows.filter(function (r) { return r.incident === 1; }).length;
            result.defects = rows.filter(function (r) { return !!r.defect; }).length;
            result.brakiMatches = result.counts.brakiMatch || 0;
            var target = await atScanTarget(rows);
            result.targetAvailable = !!target;
            result.targetGroups = target || [];
            if (target) {
                target.forEach(function (g) {
                    var pseudo = { date: g.date, route: g.route, planTime: '—', actualTime: '', dir: '0', plate: '' };
                    if (g.folders === 0) {
                        atAddIssue(result, pseudo, 'missingTargetDate', 'В «Скриншотах →» не найдена папка результатов для маршрута и даты.');
                    } else if (g.folders != null && g.folders !== g.report) {
                        atAddIssue(result, pseudo, 'targetCountMismatch', 'Количество папок результатов (' + g.folders + ') отличается от количества строк отчёта (' + g.report + '). Проверьте структуру папок: возможны дополнительные служебные папки или неполная выгрузка.');
                    }
                });
            }
            result.issues.sort(function (a, b) {
                return a.date.localeCompare(b.date) || a.route.localeCompare(b.route, 'ru', { numeric: true }) || a.time.localeCompare(b.time);
            });
            atRenderResult(result);
            if (status) status.textContent = 'Сверка завершена. Проверено рейсов: ' + rows.length.toLocaleString('ru-RU') + '.';
            if (typeof plLog === 'function') plLog('🔎 Перекрёстная сверка: ' + rows.length + ' рейсов; расхождений/сигналов: ' + result.issues.length + '.');
        } catch (e) {
            if (status) status.textContent = 'Ошибка: ' + e.message;
            if (typeof plLog === 'function') plLog('❌ Перекрёстная сверка: ' + e.message);
        } finally {
            STATE.running = false;
            if (runBtn) runBtn.disabled = false;
        }
    }

    function atEl(tag, cls, txt) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (txt != null) el.textContent = txt;
        return el;
    }

    function atRenderResult(r) {
        var root = document.getElementById('at-cross-result');
        if (!root) return;
        root.innerHTML = '';
        var summary = atEl('div', 'at-cross-summary');
        var metrics = [
            ['Рейсов в отчёте', r.total],
            ['Найдено в «Общей»', r.generalAvailable ? r.matchedGeneral : 'не выбрана'],
            ['Нет в «Общей»', r.generalAvailable ? (r.counts.missingGeneral || 0) : '—'],
            ['Не зачтено', r.rowsNotCredited],
            ['Непунктуально', r.late],
            ['Нарушения трассы', r.routeViolations],
            ['Нарушения скорости', r.speedViolations],
            ['Нештатные ситуации', r.incidents],
            ['Расхождения госномеров', r.plateMismatch],
            ['Нет отметки выхода', r.marksMissing],
            ['Статусы «Общая»/зачёт', r.statusMismatch || 0],
            ['Совпадения с браками', r.brakiMatches],
            ['Гаражный номер не совпал', r.counts.brakiVehicleMismatch || 0],
            ['Нет папки результатов', r.counts.missingTargetDate || 0],
            ['Расхождение числа папок', r.counts.targetCountMismatch || 0]
        ];
        metrics.forEach(function (m) {
            var card = atEl('div', 'at-cross-metric');
            card.appendChild(atEl('span', '', m[0]));
            card.appendChild(atEl('b', '', String(m[1])));
            summary.appendChild(card);
        });
        root.appendChild(summary);

        var sources = [];
        sources.push('«Общая»: ' + (r.generalAvailable ? 'подключена' : 'не выбрана'));
        sources.push('«Отметки выхода»: ' + (r.marksAvailable ? 'подключены' : 'не выбраны'));
        sources.push('«Браки»: ' + (r.brakiAvailable ? 'подключены (' + r.brakiFileCount + ' файлов)' : (r.brakiError ? 'ошибка чтения' : (PIPELINE.brakiDir ? 'файлы не найдены' : 'не выбраны'))));
        sources.push('Папка «Скриншоты →»: ' + (r.targetAvailable ? 'проверена по количеству папок дат' : 'не выбрана'));
        root.appendChild(atEl('p', 'at-cross-sources', sources.join(' · ')));
        if (r.brakiError) root.appendChild(atEl('p', 'at-cross-note', 'Папка браков не прочитана: ' + r.brakiError));
        if (r.marksAvailable) root.appendChild(atEl('p', 'at-cross-note', 'По отметкам сверяются только рейсы, для которых «Общая» дала номер выхода. Не найденная отметка не считается автоматически подменой автобуса.'));
        if (r.generalAvailable) root.appendChild(atEl('p', 'at-cross-note', 'Сопоставление с «Общей» выполняется по маршруту + дате + направлению + плановому времени. Совпадение только по времени не подменяет точное совпадение.'));
        root.appendChild(atEl('p', 'at-cross-note', 'GPS-контроль на первом этапе использует признаки нарушений из отчёта и отдельно считает папки результатов. Сравнение исходных координат GPS-треков с геометрией маршрута пока не выполняется.'));
        if (r.targetAvailable && r.targetGroups.length) {
            var fg = atEl('div', 'at-cross-folder');
            fg.appendChild(atEl('b', '', 'Папки результатов по маршруту и дате'));
            r.targetGroups.slice(0, 40).forEach(function (g) {
                fg.appendChild(atEl('div', '', g.route + ' · ' + g.date + ': отчёт ' + g.report + ' / папок ' + (g.folders == null ? 'ошибка чтения' : g.folders)));
            });
            root.appendChild(fg);
        }
        var title = atEl('h4', '', 'Детализация сигналов (' + r.issues.length + ')');
        root.appendChild(title);
        if (!r.issues.length) {
            root.appendChild(atEl('p', 'at-cross-empty', 'По доступным источникам расхождений и отмеченных нарушений не обнаружено.'));
            return;
        }
        var table = atEl('div', 'at-cross-table');
        var head = atEl('div', 'at-cross-row at-cross-head');
        ['Дата','Маршрут','План','Автобус','Тип','Описание'].forEach(function (v) { head.appendChild(atEl('span', '', v)); });
        table.appendChild(head);
        r.issues.slice(0, 300).forEach(function (issue) {
            var line = atEl('div', 'at-cross-row');
            [issue.date, issue.route, issue.time, issue.plate || '—', issue.type, issue.message].forEach(function (v) {
                line.appendChild(atEl('span', '', String(v)));
            });
            table.appendChild(line);
        });
        root.appendChild(table);
        if (r.issues.length > 300) root.appendChild(atEl('p', 'at-cross-note', 'Показаны первые 300 сигналов. Полная детализация: ' + r.issues.length + '.'));
    }

    function atPickReport() {
        gfsPickFile('at_cross_report', [{
            description: 'Отчёт по выполненным рейсам',
            accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
        }]).then(function (f) {
            STATE.file = f;
            var status = document.getElementById('at-cross-status');
            if (status) status.textContent = 'Выбран отчёт: ' + f.name;
            var run = document.getElementById('at-cross-run');
            if (run) run.disabled = false;
        }).catch(function (e) {
            if (e && e.name !== 'AbortError') {
                var status = document.getElementById('at-cross-status');
                if (status) status.textContent = 'Не удалось выбрать файл: ' + e.message;
            }
        });
    }

    function atInit() {
        var host = document.getElementById('pl-utils-section');
        if (!host || document.getElementById('at-cross-panel')) return;
        var style = atEl('style');
        style.textContent = '.at-cross-panel{margin-top:12px;padding:12px;border:1px solid rgba(139,92,246,.35);border-radius:10px;background:rgba(255,255,255,.025)}.at-cross-panel__head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.at-cross-panel button{border:1px solid rgba(139,92,246,.45);border-radius:7px;background:#24202f;color:#eee;padding:7px 10px;cursor:pointer}.at-cross-panel button:disabled{opacity:.5;cursor:wait}.at-cross-status{font-size:12px;color:#aeb3bd;margin:8px 0}.at-cross-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px;margin-top:10px}.at-cross-metric{display:flex;flex-direction:column;gap:5px;padding:9px;border-radius:7px;background:rgba(139,92,246,.09);min-width:0}.at-cross-metric span{font-size:11px;color:#aeb3bd}.at-cross-metric b{font-size:18px;color:#eee}.at-cross-sources,.at-cross-note,.at-cross-empty{font-size:11px;color:#aeb3bd;line-height:1.5}.at-cross-folder{font-size:11px;color:#c9cbd1;max-height:160px;overflow:auto;padding:8px;background:#15171c;border-radius:7px}.at-cross-folder b{display:block;margin-bottom:6px}.at-cross-table{max-height:460px;overflow:auto;border:1px solid rgba(255,255,255,.08);border-radius:7px}.at-cross-row{display:grid;grid-template-columns:86px 64px 58px 100px 115px minmax(240px,1fr);gap:8px;padding:7px 9px;border-bottom:1px solid rgba(255,255,255,.06);font-size:11px;align-items:start}.at-cross-row span{overflow-wrap:anywhere}.at-cross-head{position:sticky;top:0;background:#22242b;color:#b9a7ef;font-weight:700;z-index:1}.at-cross-panel h4{margin:12px 0 7px;font-size:12px}.at-cross-panel button+button{margin-left:6px}';
        document.head.appendChild(style);
        var panel = atEl('div', 'at-cross-panel');
        panel.id = 'at-cross-panel';
        var heading = atEl('div', 'at-cross-panel__head');
        heading.appendChild(atEl('b', '', '🔎 Перекрёстная сверка'));
        var pick = atEl('button', '', 'Выбрать Excel-отчёт');
        pick.id = 'at-cross-pick';
        var run = atEl('button', '', 'Запустить сверку');
        run.id = 'at-cross-run';
        run.disabled = true;
        heading.appendChild(pick);
        heading.appendChild(run);
        panel.appendChild(heading);
        var status = atEl('div', 'at-cross-status', 'Проверяю наличие встроенного отчёта…');
        status.id = 'at-cross-status';
        panel.appendChild(status);
        var result = atEl('div');
        result.id = 'at-cross-result';
        panel.appendChild(result);
        host.appendChild(panel);
        pick.addEventListener('click', atPickReport);
        run.addEventListener('click', atRun);

        try {
            gfsRestoreFile('at_cross_report').then(function (f) {
                if (f && f.handleId) {
                    STATE.file = f;
                    status.textContent = 'Восстановлен выбранный отчёт: ' + f.name;
                    run.disabled = false;
                }
            }).catch(function () {});
        } catch (_) {}
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
                fetch(chrome.runtime.getURL(REPORT_NAME)).then(function (res) {
                    if (!res.ok) throw new Error('Встроенный отчёт недоступен');
                    return res.arrayBuffer();
                }).then(function (buf) {
                    STATE.packagedBuffer = buf;
                    if (!STATE.file) {
                        status.textContent = 'Встроенный пример готов: ' + REPORT_NAME;
                        run.disabled = false;
                    }
                }).catch(function () {
                    if (!STATE.file) status.textContent = 'Выберите Excel-отчёт для сверки.';
                });
            }
        } catch (_) {
            status.textContent = 'Выберите Excel-отчёт для сверки.';
        }
    }

    window.atCrossCheckInit = atInit;
})();