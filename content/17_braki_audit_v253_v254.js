// >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
// МОДУЛЬ 17_braki_audit_v253_v254.js [v253→v254] — РЕВИЗИЯ БРАКОВ (кнопка «🚫 Браки»)
// Задача (запрос оператора): «расширение иногда браки не отбрасывает, а
// делает как обычный выполненный рейс; мне нужно каждый маршрут проверять
// и удалять такие — хочу ускорить проверку, а не вручную всё глазеть».
// v254 (жалоба на маршруте 251, октябрь): «ревизия пишет „пролезших браков
// нет“, а он есть — брак случился ВО ВРЕМЯ рейса; в таблице интервалов такие
// строки помечены ФИОЛЕТОВЫМ. Научите программу видеть этот цвет».
// v255 (жалоба на маршруте 201, октябрь: «он всё неправильно определил,
// пишет что фиолетовый либо брак, но там были нормальные рейсы»). По живому
// schedule_map (296, сентябрь) дефект-круги бывают ЗАЧТЁННЫМИ: у всех трёх
// дефект-записей IsCredited=true и заполнен FactDeparture — рейс фактически
// ВЫПОЛНЕН (портал красит такие строки кремовым фоном #FFEEEE,
// is_credited_round). Фиолетовый текст = «рейс с нарушением», а НЕ «рейс не
// выполнен»: помечать браком каждый дефект-круг — помечать нормальные рейсы.
// Правила v255: (а) пурпур ставится только на НЕЗАЧТЁННЫЙ дефект-круг
// (IsCredited=false; для интервала — по спаренной записи того же круга);
// зачтённые и «без данных зачтённости» (старый файл без поля) не помечаются;
// (б) дата±1 осталась только ночным папкам 00:00–03:59 (наряд прошлых суток,
// v202), днём — строго тот же день: расписание повторяется ежедневно,
// дефект-круг соседнего дня ловил нормальный рейс (01.10 08:54 мог «совпасть»
// с 30.09/02.10); (в) МЯГКИЙ выход («пурпур (вых.≠)») УДАЛЁН: приписывал папке
// дефект-круг ЧУЖОГО выхода; подмена видна и без него — факт-выход из tasks
// делает совпадение точным, без tasks спорные круги остаются в 🔍-диагностике.
//
// ЧТО ДЕЛАЕТ: КНОПКА «🚫 Браки» (Утилиты) без запуска пайплайна обходит
// ВСЕ папки маршрутов из «Скриншоты →» (папки дат → папки рейсов, имя
// папки = ПЛАН: дата_маршрут (ЧЧ-ММ) выход пр/обр — v193) и повторно
// применяет к ним ТОТ ЖЕ эталон браков, что и прогон («N браки.xlsx» из
// слота «Браки» на Ресурсах — скачайте СВЕЖИЙ отчёт до запуска):
//   1) отправление в окне случая [t1..t2) → брак (v203: ровно t2 — не брак);
//   2) брак начался во время рейса: depN < t1 < план.прибытие → брак
//      (план.прибытие — v199_planArrivalN по schedule_map_v3_N_*.json);
//   3) ⭐ v254 «ПУРПУР»: фиолетовая строка таблицы интервалов — портал
//      красит ЧИСЛА (времена прибытия) строки ЦВЕТОМ ТЕКСТА #aa00ff, когда
//      брак случился ВО ВРЕМЯ рейса (разведка tools/braki_purple_dom_spy_v2:
//      25.11.2026, живой портал, строка #207 — столб.10/12 «16:32» + столб.15,
//      span color:#aa00ff, 1 пурпурная на 121 обычную; фон при этом кремовый).
//      ⭐ 7.62: МАРКЁР ЗАМЕНЁН. Инцидент-флаги IsIncident/CurrentIsIncident/
//      ArrivalIsIncident оказались ЛОЖНЫМ сигналом — они true и у обычных
//      рейсов (~159 строк/месяц в живом schedule_map: на 251 за 25.10 они
//      пометили «пурпуром» три нормальных рейса 06:00/06:20/09:00).
//      Настоящий маркёр — ДЕФЕКТ-КРУГ: current_oper_round → IsDefect записи/
//      интервала schedule_map (v188 модуля 13 уже называл его «Defect(фиолетовый)»
//      — «дефектный рейс = рейс с нарушением, который не считается выполненным»;
//      поле хранится в schedule_map с самых ранних версий). Если папка рейса
//      совпадает с дефектной строкой/интервалом расписания (то же направление,
//      тот же выход, план. отправление ±6 мин, дата ±1 день) → «пурпур», брак.
//      Работает БЕЗ «N браки.xlsx» — видит то же, что глаз оператора.
//      ⭐ ПОДТВЕРЖДЕНО КОДОМ ПОРТАЛА (вечер 25.11.2026, зонды шпиона v3):
//      bundle() нашёл в бандле портала рендереры, которые красят текст
//      #AA00FF ровно при raw.current_oper_round (поля времён отправления
//      и «current_action_type»; соседи по коду: is_credited_round → фон
//      #FFEEEE, is_punctual_round → текст #EE0000, arrival_is_incident &&
//      !current_is_incident → текст #0B0 — всё НЕ пурпур). dig(): массивов
//      записей в памяти страницы НЕТ (грид хранит данные в замыканиях) —
//      поэтому ревизия берёт маркёр из schedule_map: то же API-поле
//      current_oper_round, сохраняемое модулём 10 как IsDefect.
//      ⭐ 7.63: СВЕЖЕСТЬ + МЯГКИЙ ВЫХОД (кейс 251, 25.11.2026: ревизия
//      написала «пурпур 0», а фиолетовая строка в таблице ЖИВА). Причина:
//      флаг current_oper_round появляется в API С ЗАПАЗДЫВАНИЕМ — брак
//      регистрируют позже факта, а schedule_map в рабочей папке скачан
//      в дни прогона и ноябрьской разметки не знает (0 дефект-кругов).
//      Теперь: (а) файл с диска без дефект-кругов → удаляется и качается
//      свежий (портал должен быть открыт; не вышло — работаем со старым
//      в памяти), в журнале видны обе версии и дата файла (_meta.exportedAt);
//      (б) счётчик «🟣 Дефект-кругов в расписании: N из M строк» печатается
//      ВСЕГДА, даже 0; (в) диагностика: каждый дефект-круг, не нашедший
//      папку, печатается с причиной (папки рядом нет / время не совпало);
//      (г) МЯГКОЕ сопоставление: дефект-строка с ЧУЖИМ выходом при совпавших
//      дате±1/направлении/±6 мин тоже помечалась «🟣 пурпур (вых.≠)» —
//      возможная подмена другим автобусом; галочка НЕ ставилась, в
//      why/delNote видны оба выхода, счётчик purpleLoose. (⭐ v255: УДАЛЕНО —
//      на 201 приписывало папкам дефект-круги чужих выходов.)
//      ⭐ 7.64: ПАПКА С РУЧНОЙ ПОМЕТКОЙ В ИМЕНИ (кейс 295, 24.11.2026:
//      «пурпур 0», «дефект-круг без папки: 12.10.2026 00:35 пр вых.302 —
//      папка рядом есть (13:14 пр вых.703), план отличается на 681 мин», а
//      своя папка «12.10.2026_295 (00-36) 302 пр Фиол» лежала в 1 минуте
//      от плана — оператор дописал ей в имя пометку «Фиол», и жёсткий
//      парсер _v205_parseTripFolder модуля 09 её отвергал: папка ВЫПАДАЛА
//      из ревизии целиком, непроверенной оставалась и «пурпур», и окна,
//      и «во время рейса»). Теперь парсер модуля 09 сносит хвостовые
//      посторонние пометки (t.mark — в журнале видно, что снесено), папка
//      считается как обычная; здесь — два со-фикса: (а) не-разобранные
//      имена папок печатаются в журнале ревизии и попадают в отчёт
//      (раньше молчали в counts.unparsed — папки-«невидимки»), (б)
//      диагностика дефект-кругов БЕЗ ДУБЛЕЙ: интервал и запись одного
//      круга раньше давали две одинаковые строки «🔍».
//   4) Q=0 («замена без потерь») — случай не помечает ничего (v203);
//   5) рейс выполнен ДРУГИМ автобусом (гараж из tasks N.json ≠ гараж
//      случая, колонка L) — НЕ брак, оставлен (v203). tasks нет — гараж
//      неизвестен, в окне помечаем «гар?» (проверяете глазами).
// Ночью — нарядные минуты и нарядная дата (v202): случай 24-го числа
// ловит и полночные рейсы наряда 24-го. «НЕТ ТР И ВАЛ» (cat 1) уже
// отброшены — не проверяются.
//
// ⭐ v254 «АВТО-ПОДГРУЗКА РАСПИСАНИЯ»: раньше, если schedule_map_v3_N_*.json
// не лежал в рабочей папке (прогон делался без него / в другой папке),
// правило «во время рейса» честно отключалось — и браки «во время рейса»
// (как у 251 в октябре) проходили ревизию насквозь («ПОД БРАК: 0»). Теперь
// ревизия сама скачивает расписание из портала (та же Фаза 1:
// rts.f_routes_number → oud.round_interval_v2 → round_interval_item_v2,
// через релей ПУЛЬТа — вкладка портала должна быть открыта) по датам папок
// маршрута и СОХРАНЯЕТ его в рабочую папку — следующие ревизии берут файл
// мгновенно. Без рабочей папки / без портала — как раньше: только окна.
//
// Найденное = папки «браков, пролезших как выполненный рейс». Показывается
// ОДНО окно (как эталон-ревью/«План»): все попадания уже с галочками, в
// строках видно ПОЧЕМУ (окно t1–t2 / «во время рейса» / 🟣 пурпур, группа
// и причина брака, статус M из «Общей», гараж-вопрос). «🗑 Удалить
// выбранное» — через общий _v206_deleteSelected: удаление + пересчёт папок
// дат «(N пр., M обр.)» + журнал правок + секция «УДАЛЕНО» в отчёте
// «ревизия браков N.txt» (рабочая папка). Esc — ничего не удалять.
// Данные для решения оператор видит в журнале ПУЛЬТа построчно.
// <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

// ─── Расписание маршрута из рабочей папки: schedule_map_v3_{route}_*.json ───
// Возвращает scheduleByDate или null (нет файла/битый). Нужно для правил
// «брак начался во время рейса» (плановая прибытие) и «пурпур» (v254).
// ⭐ 7.63: _v253_loadScheduleFull — то же + имя файла и _meta (exportedAt —
// дата сохранения): флаг дефекта появляется в API с запаздыванием, старый
// файл его не знает — дата нужна для журнала/диагностики свежести. Если
// файлов несколько (скачивали в разные дни) — берём САМЫЙ СВЕЖИЙ по имени.
async function _v253_loadScheduleFull(workDirId, route) {
    if (!workDirId) return null;
    try {
        const names = await gfsListFiles(workDirId);
        const rx = new RegExp('^schedule_map_v3_' + String(route).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_.*\\.json$');
        const hits = (names || []).filter(n => rx.test(n)).sort();
        const hit = hits.length ? hits[hits.length - 1] : null;
        if (!hit) return null;
        const data = await gfsReadJSON(workDirId, hit.replace(/\.json$/, ''));
        if (!data || !data.scheduleByDate) return null;
        return { name: hit, sb: data.scheduleByDate, meta: data._meta || null };
    } catch (_) { return null; }
}
// ⭐ v254: расписание для ревизии — из рабочей папки, а файла нет → СКАЧАТЬ
// из портала прямо сейчас (как Фаза 1 прогона) по датам папок маршрута и
// сохранить schedule_map_v3_N_*.json в рабочую папку. Возвращает
// {sched, downloaded}: sched — scheduleByDate|null, downloaded — скачали ли
// сейчас (false = взяли готовый файл или не смогли). Без портала/рабочей
// папки ведём себя как v253: честно возвращаем null (окна продолжают работать).
async function _v254_ensureSchedule(workDirId, route, tripDates, logFn) {
    // ⭐ 7.63: возвращаем и имя файла, и _meta (exportedAt) — для журнала
    const fromDisk = workDirId ? await _v253_loadScheduleFull(workDirId, route) : null;
    let schedName = fromDisk ? fromDisk.name : null;
    let schedMeta = fromDisk ? fromDisk.meta : null;
    let sched = fromDisk ? fromDisk.sb : null;
    if (fromDisk) return { sched, downloaded: false, name: schedName, meta: schedMeta };
    if (!workDirId) {
        logFn(`  ⚠️ рабочая папка не выбрана — «во время рейса» и «пурпур» не проверяются (нужен schedule_map из портала)`);
        return { sched: null, downloaded: false };
    }
    if (!tripDates || !tripDates.length) return { sched: null, downloaded: false };
    logFn(`  🔄 schedule_map_v3_${route}_*.json в рабочей папке нет — скачиваю расписание из портала (${tripDates.length} дат: ${tripDates[0]}…${tripDates[tripDates.length - 1]}; вкладка портала должна быть открыта)…`);
    try {
        const saved = await pipelineDownloadSchedules(
            [String(route)], tripDates, [1, 2], workDirId,
            (m) => logFn('  ' + String(m)), () => { });
        if (saved && saved.length) {
            const fresh = await _v253_loadScheduleFull(workDirId, route);
            sched = fresh ? fresh.sb : null;
            schedName = fresh ? fresh.name : null;
            schedMeta = fresh ? fresh.meta : null;
            logFn(sched
                ? `  ✅ расписание скачано и сохранено в рабочую папку (${Object.keys(sched).length} дат) — «во время рейса» и «пурпур» работают`
                : `  ⚠️ расписание скачано, но файл не читается — «во время рейса» и «пурпур» отключены (только окна [t1..t2))`);
        } else {
            logFn(`  ⚠️ расписание скачать не удалось (вкладка портала открыта? портал отвечает?) — «во время рейса» и «пурпур» отключены, работают только окна [t1..t2)`);
        }
    } catch (e) {
        logFn(`  ⚠️ расписание: ${e.message} — «во время рейса» и «пурпур» отключены (только окна [t1..t2))`);
    }
    return { sched, downloaded: !!(sched), name: schedName, meta: schedMeta };
}

// ⭐ v255: ЧИСТАЯ функция (юнит-тесты): ЗАЧТЁННОСТЬ дефект-круга. Запись
// расписания несёт IsCredited сама (true=зачтён — рейс выполнен порталом,
// кремовый фон #FFEEEE в таблице интервалов; false=не зачтён — рейс не
// выполнен). Интервал поля IsCredited не имеет — ищем запись ТОГО ЖЕ круга
// (та же дата, тот же выход Exit/PlannedExit, то же направление,
// |PlanDeparture − PlanStart| ≤ 6 мин) и берём её IsCredited (true
// приоритетнее false — точность важнее полноты). Нет данных → null (старый
// файл без поля / круг без записей). Возвращает true | false | null.
function _v255_rowCredited(scheduleByDate, dateStr, row) {
    if (!scheduleByDate || !dateStr || !row) return null;
    if (row.IsCredited !== undefined) return row.IsCredited === true ? true : (row.IsCredited === false ? false : null);
    if (row.PlanDeparture !== undefined) return null;        // запись без поля IsCredited — данных нет
    const ex = String(row.Exit ?? '').trim();               // интервал — ищем спаренную запись круга
    const dir = row.Direction;
    const sm = v26_parseMin(row.PlanStart || row.Start);
    if (!ex || sm === null || dir === undefined || dir === null) return null;
    const day = scheduleByDate[dateStr];
    if (!day) return null;
    // ⭐ v256 ТОЧНОСТЬ ПАРЫ: решает БЛИЖАЙШАЯ запись круга (мин |Δ|), а не
    // «true приоритет». Раньше ЧУЖОЙ круг того же выхода/направления в ±6 мин
    // с IsCredited=true перекрывал СВОЙ незачтённый дефект-круг с Δ=0 —
    // пурпур молча терялся («первый прогон видит, второй нет»). При РАВНОМ
    // Δ приоритет у true (консервативно: не помечаем нормальный рейс).
    let best = null;
    for (const rec of (day.records || [])) {
        if (rec.Direction !== dir) continue;
        const rex = String(rec.Exit ?? '').trim() || String(rec.PlannedExit ?? '').trim();
        if (rex !== ex) continue;
        const pdm = v26_parseMin(rec.PlanDeparture);
        if (pdm === null) continue;
        const d = Math.abs(v199_narMin(pdm) - v199_narMin(sm));
        if (d > 6) continue;
        const c = rec.IsCredited === true ? true : (rec.IsCredited === false ? false : null);
        if (c === null && best && best.d <= d) continue;      // «без данных» не перебивает уже найденную пару
        if (!best || d < best.d || (d === best.d && c === true)) best = { d, c };
    }
    return best ? best.c : null;
}

// ⭐ 7.63: ЧИСТАЯ функция (юнит-тесты): сколько в расписании строк/интервалов
// с дефект-кругом (IsDefect), сколько всего и сколько без поля (старый файл).
// «0 дефект-кругов при живой пурпурной строке» — сигнал устаревшего файла
// (кейс 251/25.11: расписание скачано до регистрации брака).
// ⭐ v255: + разбивка дефект-кругов по зачтённости: credited=зачтённые
// (рейсы выполнены — НЕ брак), uncred=НЕ зачтённые (единственные кандидаты
// пурпура), nodata=без данных зачтённости (старый файл / круг без записей).
function _v254_countDefect(scheduleByDate) {
    let rows = 0, defect = 0, miss = 0, credited = 0, uncred = 0, nodata = 0;
    for (const [dateStr, day] of Object.entries(scheduleByDate || {})) {
        for (const r of (day.records || [])) {
            rows++;
            if (r.IsDefect === undefined) miss++;
            else if (r.IsDefect) { defect++; const c = _v255_rowCredited(scheduleByDate, dateStr, r); if (c === true) credited++; else if (c === false) uncred++; else nodata++; }
        }
        for (const iv of (day.intervals || [])) {
            rows++;
            if (iv.IsDefect === undefined) miss++;
            else if (iv.IsDefect) { defect++; const c = _v255_rowCredited(scheduleByDate, dateStr, iv); if (c === true) credited++; else if (c === false) uncred++; else nodata++; }
        }
    }
    return { rows, defect, miss, credited, uncred, nodata };
}

// ─── Гаражи/факт-выходы из tasks {route}.json (обогащение правил подмены) ───
// Ключ «DD.MM.YYYY|ЧЧ:ММ|пр|обр» (время — ПЛАН: folderTime → time, как в
// имени папки) → {gar, exit}. Нужен для v203-правила «выполнен другим
// автобусом — не брак» и добавления факт-выхода к кандидатам матча.
async function _v253_loadTasksGarage(workDirId, route) {
    if (!workDirId) return null;
    try {
        const arr = await gfsReadJSON(workDirId, `tasks ${route}`);
        if (!Array.isArray(arr)) return null;
        const map = new Map();
        for (const t of arr) {
            const dir = (t.direction === 'back' || t.direction === '1') ? 'обр' : 'пр';
            const time = String(t.folderTime || t.time || '');
            const key = `${t.date}|${time}|${dir}`;
            if (key.includes('||') || key.endsWith('|')) continue;
            if (!map.has(key)) {
                map.set(key, { gar: String(t.garageNum ?? '').trim(), exit: String(t.exit ?? '').trim() });
            }
        }
        return map;
    } catch (_) { return null; }
}

// ⭐ 7.62 → v255 (7.65): ЧИСТАЯ функция (юнит-тесты): «пурпур»-lookup —
// сопоставить папку рейса с ДЕФЕКТ-строкой расписания. Маркёр — ДЕФЕКТ-КРУГ
// current_oper_round → IsDefect (v188: «Defect(фиолетовый)»; подтверждено
// кодом портала: рендереры красят текст #AA00FF ровно при current_oper_round;
// инцидент-флаги IsIncident/CurrentIsIncident/ArrivalIsIncident — ЛОЖНЫЙ
// сигнал, кейс 251/25.10 — не используются).
// ⭐ v255 ТОЧНОСТЬ (кейс 201/октябрь: «фиолетовый ≠ брак — там были
// нормальные рейсы»; по живому schedule_map 296/сентябрь все дефект-круги
// зачтены: IsCredited=true + FactDeparture — рейс выполнен):
//   (а) ЗАЧТЁННОСТЬ: помечается только НЕзахтённый дефект-круг — запись с
//       IsCredited=false или интервал, у которого спаренная запись круга
//       (та же дата/выход/направление, ±6 мин) возвращает IsCredited=false.
//       Зачтённые (IsCredited=true — кремовый фон #FFEEEE в таблице
//       интервалов, рейс выполнен) и «без данных зачтённости» (старый файл
//       без поля) НЕ помечаются — это нормальные рейсы;
//   (б) ДАТА: сначала круги ТОГО ЖЕ дня (ключ расписания = дата рейса);
//       вчерашний день добавляется только для ночных папок 00:00–03:59
//       (нарядных минут ≥ 1440, наряд прошлых суток — v202) и только если
//       на ту же дату круга этого выхода/направления в ±6 мин НЕТ вовсе.
//       Днём соседний день не ищется: расписание повторяется ежедневно,
//       дефект-круг соседнего дня «того же» времени — чужой рейс (01.10
//       08:54 ≠ 30.09/02.10 08:54);
//   (в) ЧУЖОЙ ВЫХОД не приписывается (было «пурпур (вых.≠)», 7.63 — удалено):
//       подмену ловит факт-выход из tasks (совпадение становится точным),
//       без tasks спорные круги видны в 🔍-диагностике журнала.
// Возвращает {why, src} | null.
function _v255_purpleLookup(scheduleByDate, dateStr, dirInt, exits, depN) {
    if (!scheduleByDate || !dateStr || depN === null || depN === undefined || !exits || !exits.length) return null;
    const parts = String(dateStr).split('.').map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return null;
    const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
    const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
    const TOL = 6;                                   // минуты: папка = ПЛАН того же API
    // есть ли круг этого выхода/направления в ±6 на ту же дату (любой, не только дефект)?
    const near = (cd) => {
        const day = scheduleByDate[cd];
        if (!day) return false;
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt || !exits.includes(String(iv.Exit ?? '').trim())) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            if (Math.abs(v199_narMin(sm) - depN) <= TOL) return true;
        }
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim(), pex = String(rec.PlannedExit ?? '').trim();
            if (!exits.includes(ex) && !(pex && exits.includes(pex))) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            if (Math.abs(v199_narMin(pdm) - depN) <= TOL) return true;
        }
        return false;
    };
    // ⭐ v255(б): круг есть на ту же дату → только она; иначе ночь (≥1440
    // нарядных минут) добавляет ещё вчера (ключ расписала = дата наряда)
    const checkDates = near(dateStr) ? [dateStr]
        : (depN >= 1440 ? [fmtD(new Date(dateObj.getTime() - 86400000)), dateStr] : [dateStr]);
    let best = null;
    for (const cd of checkDates) {
        const day = scheduleByDate[cd];
        if (!day) continue;
        // 1) спаренный интервал рейса (dep→arr) с дефект-кругом, НЕ зачтён
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt) continue;
            if (!exits.includes(String(iv.Exit ?? '').trim())) continue;   // ⭐ v255(в): только свой выход
            if (!iv.IsDefect) continue;            // инцидент-флаг — не маркёр (7.62)
            if (_v255_rowCredited(scheduleByDate, cd, iv) !== false) continue;   // ⭐ v255(а): зачтён/нет данных — НЕ брак
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            const d = Math.abs(v199_narMin(sm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, src: `интервал ${iv.PlanStart || iv.Start}→${iv.End || iv.PlanEnd || '?'}, не зачтён` };
        }
        // 2) запись расписания с дефект-кругом, НЕ зачтён (строка на остановке)
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;     // ⭐ v255: запись тоже несёт направление (было пропущено — ловило чужое направление)
            const ex = String(rec.Exit ?? '').trim();
            const pex = String(rec.PlannedExit ?? '').trim();
            const exHit = exits.includes(ex) || !!(pex && exits.includes(pex));
            if (!exHit) continue;                       // ⭐ v255(в): только свой выход (план или факт из tasks)
            if (!rec.IsDefect) continue;
            if (rec.IsCredited !== false) continue;      // ⭐ v255(а): зачтён или нет поля — НЕ помечаем
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            const d = Math.abs(v199_narMin(pdm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, src: `запись (не зачтён${rec.CurrentIsIncident || rec.ArrivalIsIncident ? ', инцидент-флаги тоже' : ''})` };
        }
    }
    if (!best) return null;
    return { why: `фиолетовая строка таблицы интервалов — дефект-круг, НЕ зачтён (брак во время рейса, ${best.src})`, src: best.src };
}

// ⭐ v256 «ВИДИМЫЙ ПУРПУР»: тот же матчинг, что _v255_purpleLookup (свой
// выход, ±6 мин, своя дата / ночь — ещё вчера), но зачтённость НЕ отсекает:
// возвращает ЛУЧШИЙ дефект-круг, совпавший с папкой, вместе с его
// зачтённостью (true=портал зачёл, false=не зачтён, null=нет данных).
// Нужно, чтобы зачтённые и «без данных» дефект-круги НЕ пропадали из окна
// ревизии молча: они показываются БЕЗ галочки с честной причиной — оператор
// видит ВСЕ фиолетовые строки, попавшие в папки, и решает сам. Отсюда же
// диагностика «второй прогон не нашёл фиолетовые»: если круг стал зачтённым
// в свежих данных портала — это видно в окне, а не исчезает.
// Возвращает {why, src, credited: true|false|null} | null.
function _v256_purpleAnyLookup(scheduleByDate, dateStr, dirInt, exits, depN) {
    if (!scheduleByDate || !dateStr || depN === null || depN === undefined || !exits || !exits.length) return null;
    const parts = String(dateStr).split('.').map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return null;
    const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
    const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
    const TOL = 6;
    const near = (cd) => {
        const day = scheduleByDate[cd];
        if (!day) return false;
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt || !exits.includes(String(iv.Exit ?? '').trim())) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            if (Math.abs(v199_narMin(sm) - depN) <= TOL) return true;
        }
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim(), pex = String(rec.PlannedExit ?? '').trim();
            if (!exits.includes(ex) && !(pex && exits.includes(pex))) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            if (Math.abs(v199_narMin(pdm) - depN) <= TOL) return true;
        }
        return false;
    };
    const checkDates = near(dateStr) ? [dateStr]
        : (depN >= 1440 ? [fmtD(new Date(dateObj.getTime() - 86400000)), dateStr] : [dateStr]);
    let best = null;
    for (const cd of checkDates) {
        const day = scheduleByDate[cd];
        if (!day) continue;
        for (const iv of (day.intervals || [])) {
            if (iv.Direction !== dirInt) continue;
            if (!exits.includes(String(iv.Exit ?? '').trim())) continue;
            if (!iv.IsDefect) continue;
            const sm = v26_parseMin(iv.PlanStart || iv.Start);
            if (sm === null) continue;
            const d = Math.abs(v199_narMin(sm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, cd, row: iv };
        }
        for (const rec of (day.records || [])) {
            if (rec.Direction !== dirInt) continue;
            const ex = String(rec.Exit ?? '').trim();
            const pex = String(rec.PlannedExit ?? '').trim();
            const exHit = exits.includes(ex) || !!(pex && exits.includes(pex));
            if (!exHit) continue;
            if (!rec.IsDefect) continue;
            const pdm = v26_parseMin(rec.PlanDeparture);
            if (pdm === null) continue;
            const d = Math.abs(v199_narMin(pdm) - depN);
            if (d <= TOL && (!best || d < best.d)) best = { d, cd, row: rec };
        }
    }
    if (!best) return null;
    const credited = _v255_rowCredited(scheduleByDate, best.cd, best.row);
    const isIv = best.row.PlanDeparture === undefined;
    const src = isIv
        ? `интервал ${best.row.PlanStart || best.row.Start}→${best.row.End || best.row.PlanEnd || '?'} (${best.cd})`
        : `запись ${best.row.PlanDeparture} (${best.cd})`;
    const credTxt = credited === true ? 'портал ЗАЧЁЛ круг — рейс выполнен (кремовый фон)'
        : credited === false ? 'НЕ зачтён — рейс не выполнен'
        : 'нет данных зачтённости в файле';
    return { why: `дефект-круг совпал с папкой: ${src} — ${credTxt}`, src, credited };
}

// ⭐ 7.63: ЧИСТАЯ функция (юнит-тесты): ДИАГНОСТИКА ДЕФЕКТ-КРУГОВ — почему
// пурпурная строка расписания НЕ нашла папку рейса. Для каждого дефектного
// интервала/записи ищем ближайшую папку (то же направление, своя дата —
// ночь 00:00–03:59 ищет и вчера, наряд прошлых суток): нашлась СВОЯ
// (тот же выход) в ±6 мин — её уже пометил пурпур → молчим; иначе строка-
// причина: папка рядом, но выход ДРУГОЙ (дефект-круг чужого рейса — не
// приписываем) / папка рядом, но время не совпало (Δ видно) / папки рядом
// нет вовсе (рейс дефект-круга не обрабатывался).
// ⭐ 7.64: БЕЗ ДУБЛЕЙ — интервал и запись ОДНОГО дефект-круга (PlanStart и
// PlanDeparture совпадают) раньше давали две одинаковые строки; теперь
// дедуп по тексту строки (кейс 295: 00:35 в журнале дважды).
// ⭐ v255: ЗАЧТЁННЫЕ дефект-круги (IsCredited=true — рейсы выполнены) в
// диагностику НЕ попадают вовсе: это не брак; ночью поиск папки — как
// пурпур-lookup (вчера+сегодня), днём — только тот же день.
function _v254_defectDiag(scheduleByDate, trips) {
    const out = [];
    const seen = new Set();
    if (!scheduleByDate || !trips || !trips.length) return out;
    const parsed = [];
    for (const t of trips) {
        const dep = v26_parseMin(t.time);
        if (dep === null) continue;
        parsed.push({ t, depN: v199_narMin(dep), dirInt: t.dir === 'обр' ? 1 : 0, exits: [String(t.exit ?? '').trim()] });
    }
    if (!parsed.length) return out;
    const near = (dateStr, dirInt, depN) => {
        const parts = String(dateStr).split('.').map(Number);
        if (!parts[0] || !parts[1] || !parts[2]) return null;
        const dateObj = new Date(Date.UTC(parts[2], parts[1] - 1, parts[0]));
        const fmtD = (dt) => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
        const dates = depN >= 1440 ? [fmtD(new Date(dateObj.getTime() - 86400000)), dateStr] : [dateStr];   // ⭐ v255: день — только та же дата
        let best = null;
        for (const cd of dates) {
            for (const p of parsed) {
                if (p.t.date !== cd || p.dirInt !== dirInt) continue;
                const d = Math.abs(p.depN - depN);
                if (!best || d < best.d) best = { d, p };
            }
        }
        return best;
    };
    for (const [dateStr, day] of Object.entries(scheduleByDate)) {
        const rows = [...(day.intervals || []).map(iv => ({ iv })), ...(day.records || []).map(rec => ({ rec }))];
        for (const { iv, rec } of rows) {
            if ((iv ? iv.IsDefect : rec.IsDefect) !== true) continue;
            if (_v255_rowCredited(scheduleByDate, dateStr, iv || rec) === true) continue;   // ⭐ v255: зачтён — рейс выполнен, не брак
            const dirInt = iv ? iv.Direction : rec.Direction;
            const tStr = iv ? (iv.PlanStart || iv.Start) : rec.PlanDeparture;
            const tm = v26_parseMin(tStr);
            const ex = iv ? String(iv.Exit ?? '').trim() : (String(rec.Exit ?? '').trim() || String(rec.PlannedExit ?? '').trim());
            if (tm === null || dirInt === undefined || dirInt === null) continue;
            const depN = v199_narMin(tm);
            const nb = near(dateStr, dirInt, depN);
            if (nb && nb.d <= 6 && nb.p.exits[0] === ex) continue;           // помечена пурпуром (свой выход, ±6)
            const dirTxt = dirInt === 1 ? 'обр' : 'пр';
            const line = `${dateStr} ${tStr} ${dirTxt} вых.${ex} — ${nb
                ? (nb.p.exits[0] !== ex
                    ? `папка рядом есть (${nb.p.t.date} ${nb.p.t.time} ${nb.p.t.dir || ''} вых.${nb.p.exits[0]}${nb.p.t.mark ? ' [' + nb.p.t.mark + ']' : ''}), но ВЫХОД ДРУГОЙ — дефект-круг чужого рейса, не приписываем`
                    : `папка рядом есть (${nb.p.t.date} ${nb.p.t.time} ${nb.p.t.dir || ''} вых.${nb.p.exits[0]}${nb.p.t.mark ? ' [' + nb.p.t.mark + ']' : ''}), но план отличается на ${nb.d} мин — не приписываем чужой рейс`)
                : 'папки рейса рядом нет — рейс дефект-круга не обрабатывался'}`;
            if (!seen.has(line)) { seen.add(line); out.push(line); }   // ⭐ 7.64: дедуп (интервал+запись одного круга)
        }
    }
    return out;
}

// ─── ЧИСТАЯ функция (юнит-тесты): матчинг папок рейсов против эталона браков ───
// trips — разобранные папки (_v205_parseTripFolder: {date, time, exit, dir,
//   folder, name, parentDir, route, cat}); cases — случаи из «N браки.xlsx»
//   (v199_parseBrakiFile); scheduleByDate — расписание (или null — правила
//   «во время рейса» и «пурпур» не проверяются); garageMap — Map из tasks
//   (или null — гараж неизвестен, попадание помечается garUnknown).
// Возвращает {flags, stats}: flags — кандидаты формы v206 (cat=4) + брак-
//   поля brakKind/brakWhy/brakGroup/brakReason/brakWindow/garUnknown/delNote.
//   Эталонные попадания — suggested=true (галочка стоит), «пурпур» —
//   suggested=false (новый сигнал: оператор отмечает сам).
// ⭐ v254: пурпур работает БЕЗ эталона — если cases пуст/не применим,
//   папки всё равно проверяются на инцидент-строки расписания.
// ⭐ v256: opts = { strictCaseDate } — режим «дата браков день в день»
//   (спор кейса 201): случай ловит только рейсы СВОЕЙ календарной даты;
//   полночь следующего дня не приписывается. По умолчанию OFF (нарядные даты,
//   v202). Плюс: зачтённые/без-данных дефект-круги, совпавшие с папкой,
//   попадают в окно БЕЗ галочки («пурпур (зачтён)» / «пурпур (без данных)»)
//   — фиолетовые больше не исчезают из ревизии молча.
function _v253_matchTripsToCases(trips, cases, scheduleByDate, garageMap, opts) {
    const strictCaseDate = !!(opts && opts.strictCaseDate);
    const stats = {
        trips: (trips || []).length, badTime: 0,
        cases: (cases || []).length, casesUsable: 0, qZero: 0, noExitCases: 0, noTimeCases: 0,
        flags: 0, inWindow: 0, midtrip: 0, purple: 0, purpleRows: 0, purpleCred: 0, purpleUncred: 0, purpleNoData: 0, defectFieldMiss: 0, substituted: 0, noArrival: 0,
        purpleCredHit: 0, purpleNodataHit: 0, strictCaseDate,
        noSchedule: !scheduleByDate, noTasks: !garageMap
    };
    const flags = [];

    // ⭐ 7.62: сколько строк расписания несут ДЕФЕКТ-круг («пурпур») и есть ли
    // вообще поле IsDefect (старый schedule_map без него → перезакачать).
    // ⭐ v255: + разбивка по зачтённости (cred=зачтённые — рейсы выполнены,
    // не брак; uncred=НЕ зачтённые — единственные кандидаты пурпура; nodata=
    // без данных зачтённости — старый файл без поля IsCredited)
    if (scheduleByDate) {
        const dcAll = _v254_countDefect(scheduleByDate);
        stats.purpleRows = dcAll.defect;
        stats.purpleCred = dcAll.credited;
        stats.purpleUncred = dcAll.uncred;
        stats.purpleNoData = dcAll.nodata;
        stats.defectFieldMiss = dcAll.miss;
    }

    // случаи по «нарядная дата|выход» (как v199_applyBraki: usable = выход
    // есть, t1 есть, Q ≠ 0)
    const byDateExit = {};
    for (const c of (cases || [])) {
        if (!c.exit) { stats.noExitCases++; continue; }
        if (c.t1m === null || c.t1m === undefined) { stats.noTimeCases++; continue; }
        if (c.q === 0) { stats.qZero++; continue; }
        stats.casesUsable++;
        const k = `${c.date}|${String(c.exit).trim()}`;
        (byDateExit[k] = byDateExit[k] || []).push(c);
    }

    for (const t of (trips || [])) {
        const dep = v26_parseMin(t.time);
        if (dep === null) { stats.badTime++; continue; }
        const depN = v199_narMin(dep);
        const naradDate = v202_naradDate(t.date, dep);          // полночь → наряд прошлых суток
        const dirInt = t.dir === 'обр' ? 1 : 0;

        // выходы: план из имени папки + факт из tasks (подмена v33/v193)
        const tk = garageMap ? garageMap.get(`${t.date}|${String(t.time)}|${t.dir}`) : null;
        const exits = [String(t.exit ?? '').trim()];
        if (tk && tk.exit && !exits.includes(tk.exit)) exits.push(tk.exit);

        // плановая прибытие — только при расписании (правило 2)
        let arrN = null;
        if (scheduleByDate) {
            arrN = v199_planArrivalN(scheduleByDate, t.date, dirInt, exits, depN);
            if (arrN === null) stats.noArrival++;
        }

        let hit = null;
        if (stats.casesUsable > 0) {
            // ⭐ v256: ключ случая — нарядная дата (v202, по умолчанию) или
            // календарная дата папки (режим «день в день», спор кейса 201:
            // «написано 20 — значит 20»; полночь следующего дня не приписывается)
            const caseDate = strictCaseDate ? t.date : naradDate;
            for (const ex of exits) {
                const cs = byDateExit[`${caseDate}|${ex}`];
                if (!cs) continue;
                for (const c of cs) {
                    const t1n = v199_narMin(c.t1m);
                    const t2n = (c.t2m === null || c.t2m === undefined) ? null : v199_narMin(c.t2m);
                    let why = null, kind = null;
                    if (t2n !== null && depN >= t1n && depN < t2n) {              // правило 1: окно [t1..t2)
                        why = `отправление в окне случая ${c.t1}–${c.t2}`; kind = 'окно';
                    } else if (arrN !== null && depN < t1n && t1n < arrN) {        // правило 2: во время рейса
                        why = `брак начался во время рейса (${c.t1}, план. прибытие ${v199_minToStr(arrN)})`; kind = 'во время рейса';
                    }
                    if (why === null) continue;
                    // правило 4 (v203): выполнен другим автобусом — не брак
                    const cGar = String(c.gar ?? '').trim();
                    const tGar = tk ? String(tk.gar ?? '').trim() : '';
                    if (cGar && tGar && cGar !== tGar) { stats.substituted++; continue; }
                    hit = { c, why, kind, garUnknown: !(cGar && tGar) };
                    if (kind === 'окно') stats.inWindow++; else stats.midtrip++;
                    break;
                }
                if (hit) break;
            }
        }

        // ⭐ 7.62→v255, правило 3 «пурпур»: фиолетовая строка таблицы интервалов —
        // ДЕФЕКТ-КРУГ (current_oper_round/IsDefect) тех же данных, из которых
        // шаг 2 собирает расписание. Инцидент-флаги больше НЕ используются
        // (были ложными: 251/25.10 — три нормальных рейса «пурпуром»).
        // ⭐ v255: помечается ТОЛЬКО не зачтённый дефект-круг (IsCredited=false —
        // кейс 201: зачтённые фиолетовые строки — нормальные выполненные рейсы),
        // свой выход и своя дата (ночь — ещё вчера, наряд прошлых суток).
        // Проверяется для всех папок, даже если эталон молчит или его нет:
        // брак «во время рейса» виден в расписании независимо от «N браки.xlsx».
        if (!hit && scheduleByDate) {
            const purp = _v255_purpleLookup(scheduleByDate, t.date, dirInt, exits, depN);
            if (purp) {
                hit = { c: null, why: purp.why, kind: 'пурпур', garUnknown: false };
                stats.purple++;
            } else {
                // ⭐ v256 «ВИДИМЫЙ ПУРПУР»: зачтённые и «без данных» дефект-круги,
                // совпавшие с папкой, больше НЕ исчезают молча — показываются
                // без галочки с честной причиной (портал зачёл → рейс выполнен;
                // если фактически не выполнен — оператор отметит сам).
                const any = _v256_purpleAnyLookup(scheduleByDate, t.date, dirInt, exits, depN);
                if (any && any.credited === true) {
                    hit = { c: null, why: `🟣 пурпур (ЗАЧТЁН порталом — рейс выполнен, по правилу v255 НЕ брак): ${any.why}`, kind: 'пурпур (зачтён)', garUnknown: false, credNote: true };
                    stats.purpleCredHit++;
                } else if (any && any.credited === null) {
                    hit = { c: null, why: `🟣 пурпур (БЕЗ ДАННЫХ зачтённости — удалите schedule_map и повторите, скачается свежий): ${any.why}`, kind: 'пурпур (без данных)', garUnknown: false, credNote: true };
                    stats.purpleNodataHit++;
                }
            }
        }

        if (!hit) continue;
        stats.flags++;
        flags.push({
            route: String(t.route ?? ''), date: t.date, time: t.time, exit: t.exit, dir: t.dir,
            cat: 4, folder: t.folder, name: t.name, parentDir: t.parentDir,
            // ⭐ v254: эталонные попадания — сразу с галочкой (правила v203
            // обкатаны на живых логах); «пурпур» — НЕТ: сигнал новый, смотрите
            // глазами и отмечайте реальные браки (в журнале видна причина).
            suggested: !!hit.c, m: null, mCls: null,
            brakKind: hit.kind, brakWhy: hit.why,
            brakGroup: hit.c ? (hit.c.group || '?') : '(по расписанию)',
            brakReason: hit.c ? (hit.c.reason || '') : '',
            brak: hit.c ? (hit.c.brak || '') : '',
            brakWindow: hit.c ? `${hit.c.t1}${hit.c.t2 ? '–' + hit.c.t2 : ''}` : '',
            garUnknown: hit.garUnknown,
            delNote: hit.c
                ? `брак (${hit.kind}): ${hit.why} — ${hit.c.group || '?'}${hit.c.reason ? '/' + hit.c.reason : ''}`
                : hit.credNote
                    ? `пурпур-совпадение (${hit.kind}): ${hit.why} — НЕ помечен автоматически, отметьте сами, если рейс фактически не выполнен`
                    : `брак (пурпур): ${hit.why} — по НЕзачтённому дефект-кругу таблицы интервалов (IsDefect=true, IsCredited=false)`
        });
    }
    return { flags, stats };
}

// ─── Окно ревизии (стиль эталон-ревью v200 / окна лишних v206) ───
// entries: [{route, flags, stats}] → Promise<выбранные flags | null (отмена)>.
// Все попадения уже с галочками («предложены»): окно ревизии показывает
// ПОЧЕМУ папка под браком — окно случая / «во время рейса» / пурпур,
// группа/причина, статус M «Общей», вопрос гаража. В Node (нет document) → null.
function _v253_showBrakiDialog(entries) {
    return new Promise((resolve) => {
        try {
            if (typeof document === 'undefined') { resolve(null); return; }
            let totalRows = 0;
            for (const en of entries) totalRows += en.flags.length;
            if (!totalRows) { resolve(null); return; }

            const M_COLOR = { m0: '#ff5050', m1: '#66ff99', nf: '#77777f' };
            const overlay = document.createElement('div');
            overlay.id = 'v253-braki-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(5,5,15,0.92);z-index:2147483000;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';
            const panel = document.createElement('div');
            panel.style.cssText = 'width:min(1100px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#0d0d1a;border:1px solid rgba(255,80,80,0.45);border-radius:12px;box-shadow:0 0 50px rgba(255,80,80,0.35);overflow:hidden;';

            // ── шапка ──
            const head = document.createElement('div');
            head.style.cssText = 'padding:10px 14px;border-bottom:1px solid rgba(255,80,80,0.25);color:#ffb0b0;';
            const hTitle = document.createElement('div');
            hTitle.style.cssText = 'font:bold 13px sans-serif;';
            hTitle.textContent = '🚫 Ревизия браков — браки, сделанные как выполненные рейсы';
            const hSub = document.createElement('div');
            hSub.style.cssText = 'font:11px monospace;color:#cc8888;margin-top:3px;';
            hSub.textContent = `маршрутов с попаданиями: ${entries.length} · папок под браком: ${totalRows}`;
            const hHint = document.createElement('div');
            hHint.style.cssText = 'font:11px sans-serif;color:#8f6f6f;margin-top:4px;';
            hHint.textContent = 'Папки, чьё плановое отправление попало в окно случая брака или брак начался во время рейса — по свежему «N браки.xlsx» — уже с галочками (правила обкатаны). «🟣 пурпур (не зачтён)» — фиолетовая строка таблицы интервалов, дефект-круг, НЕ зачтён порталом (IsDefect=true + IsCredited=false — рейс не выполнен): галочка НЕ стоит — отметьте реальные браки, остальные игнорируйте. «🟣 пурпур (зачтён)» / «🟣 пурпур (без данных)» — дефект-круг совпал с папкой, но портал его ЗАЧЁЛ (рейс выполнен — кремовый фон) либо в файле нет поля зачтённости: НЕ помечаются автоматически, показаны для контроля — если рейс фактически не выполнен, отметьте галочкой сами. «гар?» — гараж неизвестен (tasks нет), подмена другим автобусом не проверялась. Esc — ничего не удалять.';
            head.append(hTitle, hSub, hHint);

            // ── строки ──
            const rowsBox = document.createElement('div');
            rowsBox.style.cssText = 'overflow-y:auto;flex:1;';
            const hdr = document.createElement('div');
            hdr.style.cssText = 'display:flex;gap:8px;align-items:center;padding:5px 10px;font:bold 10px sans-serif;color:#8f6f6f;border-bottom:1px solid rgba(255,80,80,0.15);position:sticky;top:0;background:#0d0d1a;z-index:1;';
            hdr.innerHTML = '<div style="width:16px;flex:none;"></div><div style="width:80px;flex:none;">дата</div><div style="width:42px;flex:none;">время</div><div style="width:48px;flex:none;">вых.</div><div style="width:26px;flex:none;">напр</div><div style="width:200px;flex:none;">попадание</div><div style="width:150px;flex:none;">группа брака</div><div style="width:120px;flex:none;">Общая (M)</div><div style="width:34px;flex:none;" title="гараж неизвестен — подмена не проверялась">гар?</div><div style="flex:1;">папка рейса</div>';
            rowsBox.appendChild(hdr);

            const checkboxes = [];
            const rowPainters = [];
            function paintRow(row, cb) {
                row.style.background = cb.checked ? 'rgba(255,80,80,0.13)' : 'transparent';
            }
            function mkRow(f) {
                const row = document.createElement('div');
                row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:4px 10px;border-bottom:1px solid rgba(255,80,80,0.08);font:11px monospace;color:#ccc;';
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = !!f.suggested;
                cb.style.cssText = 'width:14px;height:14px;accent-color:#e03550;cursor:pointer;flex:none;';
                cb.onchange = () => { paintRow(row, cb); refreshFooter(); };
                const d = document.createElement('div'); d.style.cssText = 'width:80px;flex:none;color:#ffb0b0;'; d.textContent = f.date;
                const t = document.createElement('div'); t.style.cssText = 'width:42px;flex:none;'; t.textContent = f.time;
                const ex = document.createElement('div'); ex.style.cssText = 'width:48px;flex:none;'; ex.textContent = 'вых.' + f.exit;
                const dir = document.createElement('div');
                dir.style.cssText = 'width:26px;flex:none;color:' + (f.dir === 'пр' ? '#66ff99' : (f.dir === 'обр' ? '#7cc4ff' : '#9a9ab0')) + ';';
                dir.textContent = f.dir || '—';
                const why = document.createElement('div');
                // ⭐ v254/v256: «пурпур» — своим цветом (как строка в таблице интервалов);
                // зачтён/без-данных — тем же пурпуром, но приглушённым (не брак по умолчанию)
                const whyPurple = String(f.brakKind || '').indexOf('пурпур') === 0;
                why.style.cssText = 'width:200px;flex:none;font:10px sans-serif;color:' + (whyPurple ? (f.credNote ? '#9d7bb8' : '#c084fc') : '#ff9090') + ';';
                why.textContent = (f.brakKind === 'окно' ? 'окно ' : (whyPurple ? (f.brakKind === 'пурпур' ? '🟣 пурпур (не зачтён)' : '🟣 ' + f.brakKind) : '')) + (f.brakKind === 'пурпур' ? '' : (f.brakWindow || ''));
                why.title = f.brakWhy || '';
                const grp = document.createElement('div');
                grp.style.cssText = 'width:150px;flex:none;font:10px sans-serif;color:#e0a0a0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                grp.textContent = f.brakGroup + (f.brakReason ? '/' + f.brakReason : '');
                grp.title = (f.brakGroup || '?') + (f.brakReason ? ' / ' + f.brakReason : '') + (f.brak ? ' · ' + f.brak : '') + (f.brakKind === 'пурпур' ? ' · дефект-круг таблицы интервалов, НЕ зачтён (фиолетовая строка, IsDefect=true + IsCredited=false — рейс не выполнен)' : (f.credNote ? ' · ' + (f.brakWhy || '') : ''));
                const m = document.createElement('div');
                m.style.cssText = 'width:120px;flex:none;font:10px sans-serif;' + (f.mCls ? ('color:' + M_COLOR[f.mCls] + (f.mCls === 'm0' ? ';font-weight:bold;' : '')) : 'color:#555577;');
                m.textContent = f.m || '—';
                m.title = f.m || 'статус «Общей» неизвестен (не выбрана)';
                const gar = document.createElement('div');
                gar.style.cssText = 'width:34px;flex:none;color:' + (f.garUnknown ? '#ffee58' : '#4a4a5a') + ';font:bold 11px monospace;';
                gar.textContent = f.garUnknown ? '?' : '';
                gar.title = f.garUnknown ? 'гараж неизвестен (tasks нет) — подмена другим автобусом не проверялась' : 'гараж известен и совпал с эталоном';
                const fold = document.createElement('div');
                fold.style.cssText = 'flex:1;min-width:0;color:#9a9ab0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                fold.textContent = f.folder || f.name;
                fold.title = f.route + '/' + (f.parentDir || '?') + '/' + f.name;
                row.append(cb, d, t, ex, dir, why, grp, m, gar, fold);
                paintRow(row, cb);
                checkboxes.push({ cb, cand: f });
                rowPainters.push(() => paintRow(row, cb));
                return row;
            }

            for (const en of entries) {
                const rh = document.createElement('div');
                rh.style.cssText = 'display:flex;gap:10px;align-items:center;padding:6px 10px;background:rgba(255,80,80,0.1);border-top:1px solid rgba(255,80,80,0.25);border-bottom:1px solid rgba(255,80,80,0.25);color:#ffb0b0;font:bold 11px sans-serif;';
                const s = en.stats;
                rh.textContent = `Маршрут ${en.route} — папок под браком: ${s.flags} (в окне ${s.inWindow}, во время рейса ${s.midtrip}, пурпур ${s.purple}${s.purpleCredHit ? `, зачтён ${s.purpleCredHit}` : ''}${s.purpleNodataHit ? `, без данных ${s.purpleNodataHit}` : ''})`
                    + (s.strictCaseDate ? ' | режим дат: «день в день»' : '')
                    + (s.substituted ? ` | выполнены другим автобусом (оставлены): ${s.substituted}` : '')
                    + (s.noSchedule ? ' | ⚠ без расписания: «во время рейса» и «пурпур» не проверялись' : '')
                    + (s.noTasks ? ' | ⚠ без tasks: подмена не проверялась' : '');
                rowsBox.appendChild(rh);
                en.flags.forEach(f => rowsBox.appendChild(mkRow(f)));
            }

            // ── футер ──
            const foot = document.createElement('div');
            foot.style.cssText = 'padding:10px 14px;border-top:1px solid rgba(255,80,80,0.25);display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
            const fInfo = document.createElement('div');
            fInfo.style.cssText = 'flex:1;font:11px monospace;color:#cc8888;min-width:200px;';
            const bReset = document.createElement('button');
            const bDel = document.createElement('button');
            const bCancel = document.createElement('button');
            const FB = 'padding:8px 12px;border-radius:6px;cursor:pointer;font:bold 11px sans-serif;border:1px solid;';
            bReset.style.cssText = FB + 'background:rgba(26,10,46,0.6);border-color:rgba(255,80,80,0.3);color:#cc8888;';
            bDel.style.cssText = FB + 'background:linear-gradient(135deg,#691b2d,#c0354d);border-color:rgba(255,80,80,0.5);color:#ffb0b0;';
            bCancel.style.cssText = FB + 'background:rgba(255,80,80,0.15);border-color:rgba(255,80,80,0.4);color:#ff7070;';
            bReset.textContent = '↺ Снять выбор';
            bCancel.textContent = '✖ Отмена';
            const close = (sel) => {
                try { document.removeEventListener('keydown', onKey); } catch (_) { }
                overlay.remove();
                resolve(sel);
            };
            const onKey = (e) => { if (e.key === 'Escape') close(null); };
            bReset.onclick = () => {
                checkboxes.forEach(x => { x.cb.checked = false; });
                rowPainters.forEach(p => p());
                refreshFooter();
            };
            bDel.onclick = () => {
                const sel = checkboxes.filter(x => x.cb.checked).map(x => x.cand);
                if (sel.length) close(sel);
            };
            bCancel.onclick = () => close(null);
            function refreshFooter() {
                const n = checkboxes.filter(x => x.cb.checked).length;
                bDel.textContent = `🗑 Удалить выбранное (${n})`;
                fInfo.textContent = `выбрано ${n} из ${checkboxes.length} папок под браком`;
            }
            foot.append(fInfo, bReset, bDel, bCancel);

            panel.append(head, rowsBox, foot);
            overlay.appendChild(panel);
            document.body.appendChild(overlay);
            try { document.addEventListener('keydown', onKey); } catch (_) { }
            refreshFooter();
        } catch (e) {
            resolve({ error: String(e && e.message || e) });
        }
    });
}

// ─── ГЛАВНОЕ: кнопка «🚫 Браки» (Утилиты) — ревизия всех маршрутов ───
// Скан папок «Скриншотов» против эталона браков + расписания (v254:
// подтягивается из портала автоматически) + ОДНО окно удаления
// (общий _v206_deleteSelected: пересчёт дат, журнал правок, отчёт).
// ⭐ v257: та же функция — АВТОСВЕРКА БРАКОВ, срабатывающая САМА ПЕРЕД
//   удалением лишних папок: в конце прогона (модуль 12, перед окном лишних
//   по плану) и в кнопке «🎯 План» (модуль 09, перед сборкой её лишних).
//   Вызов с МАССИВОМ маршрутов = авто-режим (только числовые папки, без
//   фильтра поля маршрутов); без параметра — обычная кнопка. Возвращает
//   {okAll, routesTouched} — сколько папок удалено и по каким маршрутам,
//   чтобы вызывающий пересчитал план-сверку (УЧЁТ удалённых рейсов: окно
//   лишних не предлагает то, что уже удалено ревизией).
async function _v253_brakiAuditButtonRun(routesAuto, autoTitle) {
    const autoMode = Array.isArray(routesAuto);
    const _resAuto257 = { okAll: 0, routesTouched: [] };
    plLog(autoMode
        ? `🚫 АВТОСВЕРКА БРАКОВ (v257${autoTitle ? ' — ' + autoTitle : ''}) — ревизия ПЕРЕД удалением лишних папок…`
        : '🚫 РЕВИЗИЯ БРАКОВ — ищем браки, сделанные как выполненные рейсы…');
    if (!ORG.targetDir) { plLog('❌ Выберите папку «Скриншоты →» сначала'); return _resAuto257; }
    if (!PIPELINE.brakiDir) {
        plLog(autoMode
            ? 'ℹ️ Автосверка браков пропущена — не выбрана папка «Браки» (Ресурсы → 🚫 Браки с «N браки.xlsx»): ревизии не с чем сверять. Выберите папку и запустите кнопку «🚫 Браки» вручную.'
            : '❌ Выберите папку «Браки» (Ресурсы → 🚫 Браки) — без эталона сверять нечем. Скачайте свежий отчёт «Браки» с портала и положите «N браки.xlsx» в эту папку.');
        return _resAuto257;
    }

    let routesInput = '';
    let routes;
    if (autoMode) {
        routes = routesAuto.map(String).filter(r => /^\d+$/.test(r));
    } else {
        let routeDirs = [];
        try { routeDirs = (await orgReadDir(ORG.targetDir.handleId, [])).filter(d => d.kind === 'directory' && /^\d+$/.test(d.name)); }
        catch (e) { plLog(`❌ Папка «Скриншоты» не читается: ${e.message}`); return _resAuto257; }
        routes = routeDirs.map(d => d.name);
        routesInput = ((typeof document !== 'undefined' && document.getElementById('pl-routes') && document.getElementById('pl-routes').value) || '').trim();
        if (routesInput) {
            const wanted = routesInput.split(',').map(s => s.trim()).filter(Boolean);
            routes = routes.filter(r => wanted.includes(r));
            plLog(`  Фильтр по маршрутам: ${wanted.join(', ')}`);
        }
    }
    if (!routes.length) {
        plLog(autoMode
            ? 'ℹ️ Автосверка браков: числовых папок маршрутов для ревизии нет'
            : `❌ В «Скриншотах» нет папок маршрутов${routesInput ? ' (по фильтру)' : ''}`);
        return _resAuto257;
    }
    plLog(`  Маршрутов к ревизии: ${routes.length} (эталон: «${PIPELINE.brakiDir.name}»)`);
    if (!PIPELINE.workDir) plLog('  ℹ️ Рабочая папка не выбрана — расписание не скачать и не сохранить: «во время рейса» и «пурпур» работать не будут, отчёты не сохранятся');

    // «Общая» — статусы M=0/M=1 (не обязательна)
    let idx = null;
    if (PIPELINE.xlsxFile) {
        try {
            const buf = PIPELINE.xlsxFile.handleId
                ? await gfsReadFileBuf(PIPELINE.xlsxFile.handleId, PIPELINE.xlsxFile.name)
                : await PIPELINE.xlsxFile.file.arrayBuffer();
            idx = await _v191_buildObschayaIndex(buf);
            plLog('  📊 «Общая» загружена — в попаданиях будут статусы M=0/M=1');
        } catch (e) { plLog(`  ⚠️ «Общая» не прочитана (${e.message}) — без статусов M`); }
    } else {
        plLog('  ℹ️ «Общая» не выбрана — статусы M=0/M=1 показаны не будут');
    }

    const workDirId = PIPELINE.workDir ? PIPELINE.workDir.handleId : null;
    const entries = [];
    for (const r of routes) {
        plLog(`\n--- Маршрут ${r} ---`);
        try {
            const cases = await v199_loadBraki(PIPELINE.brakiDir.handleId, r, m => plLog(m));
            if (!cases.length) plLog('  ℹ️ Эталонных браков нет — окна [t1..t2) и «во время рейса» не проверяются; остаётся «пурпур» по расписанию');

            const counts = await _v205_countRouteTrips(ORG.targetDir.handleId, r);
            if (!counts) { plLog('  ℹ️ Папок маршрута нет в «Скриншотах»'); continue; }

            // ⭐ v254: расписание — из рабочей папки, а нет файла → скачать из
            // портала по датам папок (вкладка портала должна быть открыта)
            const tripDates = [...new Set(counts.trips.map(t => t.date))].sort();
            const ensured = await _v254_ensureSchedule(workDirId, r, tripDates, m => plLog(m));
            let sched = ensured.sched;
            let schedNote = ensured.downloaded ? 'скачано из портала только что — сохранено в рабочую папку' : null;

            // ⭐ 7.63 + v256: СВЕЖЕСТЬ РАСПИСАНИЯ. Флаг дефекта (current_oper_round)
            // появляется в API С ЗАПАЗДЫВАНИЕМ: брак регистрируют позже факта,
            // а файл в рабочей папке скачан в дни прогона — поздней разметки
            // в нём нет (кейс 251/25.11: «пурпур 0» при живой фиолетовой строке,
            // в файле было 0 дефект-кругов из тысяч строк). Если файл с диска
            // БЕЗ дефект-кругов ИЛИ дефект-круги есть, но БЕЗ поля зачтённости
            // (правило v255 их не пометит — «без данных» === «не брак») —
            // удаляем его и качаем свежий; не вышло — честно продолжаем со
            // старым (в памяти) расписанием.
            if (sched && !ensured.downloaded && counts.trips.length) {
                const dcStale = _v254_countDefect(sched);
                const staleReason = dcStale.defect === 0
                    ? `0 дефект-кругов из ${dcStale.rows} строк — файл скачан, вероятно, ДО того, как брак пометили в портале`
                    : (dcStale.nodata > 0
                        ? `${dcStale.nodata} из ${dcStale.defect} дефект-кругов БЕЗ поля зачтённости (IsCredited) — правило v255 «без данных» не помечает: пурпур потеряется`
                        : null);
                if (staleReason) {
                    const savedAt = ensured.meta && ensured.meta.exportedAt ? String(ensured.meta.exportedAt).slice(0, 10) : 'дата неизвестна';
                    plLog(`  ⚠️ В сохранённом расписании (от ${savedAt}) ${staleReason}. Перекачиваю свежий (вкладка портала должна быть открыта)…`);
                    if (ensured.name) {
                        try { await orgRemove(workDirId, [ensured.name]); } catch (e) { plLog(`  ⚠️ ${ensured.name} не удалён (${e.message}) — свежий запишется рядом`); }
                    }
                    const fresh = await _v254_ensureSchedule(workDirId, r, tripDates, m => plLog(m));
                    if (fresh.sched) {
                        sched = fresh.sched;
                        schedNote = 'скачано из портала только что — сохранено в рабочую папку';
                        const dcFresh = _v254_countDefect(sched);
                        plLog(dcFresh.defect > 0
                            ? `  ✅ свежее расписание: дефект-кругов ${dcFresh.defect} из ${dcFresh.rows} строк${dcFresh.nodata ? `, из них БЕЗ зачтённости: ${dcFresh.nodata}` : ''} — «пурпур» теперь их видит`
                            : `  ℹ️ и в свежем расписании 0 дефект-кругов из ${dcFresh.rows} строк — пурпурных строк на эти даты в портале нет (цвет снят? смотрите таблицу на тех же датах)`);
                    } else {
                        plLog('  ⚠️ свежее расписание скачать не удалось — продолжаю по старому (пурпур может не найти дефект-круги)');
                    }
                }
            }
            plLog(sched
                ? `  📅 Расписание: ${Object.keys(sched).length} дат${schedNote ? ` (${schedNote})` : (ensured.meta && ensured.meta.exportedAt ? ` (файл от ${String(ensured.meta.exportedAt).slice(0, 10)})` : '')} — «во время рейса» и «пурпур» работают`
                : `  ⚠️ расписание недоступно — «во время рейса» и «пурпур» НЕ проверяются (только окна [t1..t2))`);

            const garageMap = await _v253_loadTasksGarage(workDirId, r);
            plLog(garageMap
                ? `  🚙 Гаражи из tasks ${r}.json: ${garageMap.size} задач — «выполнен другим автобусом» учитывается`
                : `  ⚠️ tasks ${r}.json нет — гараж неизвестен, подмена не проверяется (в окне помечу «гар?»)`);

            // ⭐ v256: режим «дата браков день в день» (чекбокс в Утилитах рядом
            // с кнопкой; спор кейса 201: «написано 20 — значит 20»)
            const strictEl = typeof document !== 'undefined' ? document.getElementById('pl-braki-strict-date') : null;
            const strictCaseDate = !!(strictEl && strictEl.checked);
            plLog(strictCaseDate
                ? `  📅 Режим дат: «день в день» — случай ловит только рейсы своей календарной даты (полночь следующего дня не приписывается)`
                : `  📅 Режим дат: нарядные сутки (v202) — рейсы 00:00–03:59 относятся к наряду прошлых суток`);

            const { flags, stats } = _v253_matchTripsToCases(counts.trips, cases, sched, garageMap, { strictCaseDate });
            // ⭐ 7.63: счётчик дефект-кругов печатается ВСЕГДА (0 — тоже сигнал:
            // на эти даты пурпурных строк в портале не видно) + диагностика
            // дефект-кругов, не нашедших папку (почему не помечены).
            const dcAll = sched ? _v254_countDefect(sched) : null;
            if (sched) plLog(`  🟣 Дефект-кругов в расписании: ${dcAll.defect} из ${dcAll.rows} строк (фиолетовые строки таблицы интервалов)${dcAll.defect ? ` — зачтённых: ${dcAll.credited} (рейсы выполнены — НЕ брак), НЕ зачтённых: ${dcAll.uncred}, без данных зачтённости: ${dcAll.nodata}` : ''}${dcAll.miss ? `; ⚠️ ${dcAll.miss} строк без поля IsDefect — файл старой версии: удалите schedule_map_v3_${r}_*.json, ревизия скачает свежий` : ''}${!dcAll.miss && dcAll.nodata ? `; ⚠️ ${dcAll.nodata} дефект-кругов без поля зачтённости (IsCredited) — файл старой версии: удалите schedule_map_v3_${r}_*.json и повторите ревизию, свежий скачается из портала` : ''}`);
            if (sched && dcAll.defect > 0) {
                const diag = _v254_defectDiag(sched, counts.trips);
                for (const line of diag.slice(0, 10)) plLog(`  🔍 дефект-круг без папки: ${line}`);
                if (diag.length > 10) plLog(`  🔍 …и ещё ${diag.length - 10} дефект-кругов без папок`);
                // ⭐ v256: частая причина «пурпур не находит» без tasks — выход дефект-круга
                // не равен выходу папки (подмена), а факт-выход взять неоткуда
                if (!garageMap && diag.some(l => l.indexOf('ВЫХОД ДРУГОЙ') !== -1)) {
                    plLog(`  💡 Среди 🔍 есть «ВЫХОД ДРУГОЙ»: положите tasks ${r}.json в рабочую папку (или прогоните Фазу 2) — факт-выход из tasks делает матчинг пурпура точным, подмена увидится автоматически`);
                }
            }
            for (const f of flags) {
                f.route = String(r);
                const ms = _v206_mStatus(String(r), f, idx);
                if (ms) { f.m = ms.txt; f.mCls = ms.cls; }
            }

            plLog(`  🧾 Проверено папок: ${stats.trips}${stats.badTime ? ` (+${stats.badTime} с битым временем — пропущены)` : ''}; случаев: ${stats.casesUsable} применимых`
                + `${stats.qZero ? ` (+${stats.qZero} с Q=0 — замена без потерь)` : ''}${stats.noExitCases ? ` (+${stats.noExitCases} без выхода)` : ''}${stats.noTimeCases ? ` (+${stats.noTimeCases} без времени)` : ''}`);
            // ⭐ 7.64: папки-«невидимки» больше не молчат: не-разобранные имена
            // видны прямо в журнале (кейс 295: папка с ручной пометкой «Фиол» —
            // теперь парсер её понимает, но если имя всё же не разобралось —
            // видно ЧТО именно и сколько таких, чтобы папки не терялись тихо)
            if (counts.unparsed && counts.unparsed.length) {
                plLog(`  ⚠️ Не разобрано имён папок: ${counts.unparsed.length} — ревизия их НЕ проверяет (имя не «дата_маршрут (ЧЧ-ММ) выход пр/обр», пометка не срезается): ${counts.unparsed.slice(0, 3).join('; ')}` + (counts.unparsed.length > 3 ? ` …и ещё ${counts.unparsed.length - 3}` : ''));
            }
            plLog(`  🚫 ПОД БРАК: ${stats.flags} папок (в окне ${stats.inWindow}, во время рейса ${stats.midtrip}, пурпур ${stats.purple}${stats.purpleCredHit ? `, зачтён ${stats.purpleCredHit}` : ''}${stats.purpleNodataHit ? `, без данных ${stats.purpleNodataHit}` : ''})${stats.purpleCred ? `; ${stats.purpleCred} зачтённых дефект-кругов НЕ помечено — рейсы выполнены, фиолетовый ≠ брак` : ''}`
                + `${stats.substituted ? `; ${stats.substituted} выполнены другим автобусом — оставлены (не брак)` : ''}`
                + `${stats.noArrival ? `; у ${stats.noArrival} без план.прибытия — «во время рейса» не проверялось` : ''}`);
            for (const f of flags) {
                plLog(`     • ${f.date} ${f.time} ${f.dir || '?'} вых.${f.exit} — ${f.brakWhy} — ${f.brakGroup}${f.brakReason ? '/' + f.brakReason : ''}${f.m ? ' | ' + f.m : ''}${f.garUnknown ? ' | гар?' : ''}`);
            }

            // отчёт в рабочую папку (как v205: при попаданиях/предупреждениях)
            // ⭐ 7.64: не-разобранные имена — тоже повод для отчёта (след папок-«невидимок»)
            if (workDirId && (flags.length || stats.substituted || stats.noArrival || stats.noSchedule || (counts.unparsed || []).length)) {
                const txt = [
                    `Ревизия браков — маршрут ${r}`,
                    `Дата ревизии: ${new Date().toLocaleString('ru-RU')}`,
                    `Папок рейсов проверено: ${stats.trips}${stats.badTime ? ` (+${stats.badTime} с битым временем)` : ''} | случаев браков: ${stats.cases} (${stats.casesUsable} применимых)`,
                    `Режим дат: ${stats.strictCaseDate ? '«день в день» (случай ловит только рейсы своей календарной даты)' : 'нарядные сутки (v202: рейсы 00:00–03:59 — наряд прошлых суток)'}`,
                    `Правила: окно [t1..t2) · «во время рейса» ${sched ? 'по schedule_map' : 'ОТКЛЮЧЕНО (нет schedule_map)'} · пурпур (дефект-круг таблицы интервалов, IsDefect=true И IsCredited=false — только НЕзачтённые; зачтённые — рейсы выполнены — не брак; чужой выход не приписывается) ${sched ? 'по schedule_map' : 'ОТКЛЮЧЕНО (нет schedule_map)'} · Q=0 — замена без потерь · другой автобус по tasks ${garageMap ? 'учитывается' : 'НЕ проверялся (нет tasks)'}`,
                    `Под брак: ${stats.flags} папок (в окне ${stats.inWindow}, во время рейса ${stats.midtrip}, пурпур ${stats.purple}, зачтён-показан ${stats.purpleCredHit}, без данных ${stats.purpleNodataHit})${stats.substituted ? ` | ${stats.substituted} выполнены другим автобусом — оставлены` : ''}${stats.noArrival ? ` | ${stats.noArrival} без план.прибытия — «во время рейса» не проверялось` : ''}${stats.purpleRows ? ` | дефект-кругов в расписании: ${stats.purpleRows} (зачтённых — не брак: ${stats.purpleCred}, НЕ зачтённых: ${stats.purpleUncred}, без данных: ${stats.purpleNoData})` : ''}`,
                    ...((counts.unparsed || []).length ? [`Не разобрано имён папок: ${counts.unparsed.length} — НЕ проверялись: ${counts.unparsed.slice(0, 5).join('; ')}`] : []),
                    '='.repeat(60),
                    ...flags.map(f => `${f.suggested ? 'УДАЛИТЬ' : 'ПРОВЕРИТЬ (не помечено автоматически)'} | ${f.folder} | ${f.brakWhy} | ${f.brakGroup}${f.brakReason ? '/' + f.brakReason : ''}${f.m ? ' | ' + f.m : ''}${f.garUnknown ? ' | гар неизвестен' : ''}`),
                ].join('\n');
                await gfsWriteText(workDirId, `ревизия браков ${r}.txt`, txt);
                plLog(`  💾 ревизия браков ${r}.txt → рабочая папка`);
            }
            if (flags.length) entries.push({ route: String(r), flags, stats });
        } catch (e) { plLog(`  ⚠️ ${r}: ${e.message}`); }
    }

    if (entries.length) {
        // ОДНО окно на все маршруты (как эталон-ревью в Фазе 2 / «План»)
        const selected = await _v253_showBrakiDialog(entries);
        if (selected && selected.length) {
            plLog(`\n🗑️ УДАЛЕНИЕ: выбрано ${selected.length} папок (браки, пролезшие как выполненные рейсы)…`);
            const statsDel = await _v206_deleteSelected(selected, ORG.targetDir.handleId, workDirId, plLog, {
                reportBase: 'ревизия браков', label: autoMode ? 'ревизия браков v257 (авто)' : 'ревизия браков v254'
            });
            let okAll = 0, errAll = 0, skipAll = 0;
            for (const s of statsDel) {
                okAll += s.ok; errAll += s.errs.length; skipAll += (s.skipped || 0);
                // ⭐ v257: какие маршруты затронуты удалением — для УЧЁТА рейсов
                if (s.ok > 0) _resAuto257.routesTouched.push(String(s.route));
            }
            _resAuto257.okAll = okAll;
            plLog(`🏁 Удалено ${okAll} папок${errAll ? `, НЕ удалено ${errAll}` : ''}${skipAll ? `, пропущено ${skipAll} (уже нет на диске / дубликаты)` : ''} — папки дат пересчитаны «(N пр., M обр.)», журнал правок ведётся`);
        } else {
            plLog('↩️ Удаление отменено (ничего не выбрано)');
        }
    } else {
        plLog(autoMode
            ? '\n✅ Автосверка браков: пролезших браков не найдено — папки чисты по эталону и расписанию'
            : '\n✅ Пролезших браков не найдено — все папки рейсов чисты по эталону и расписанию');
    }

    // журнал правок в папки маршрутов (удаления кнопки / автосверки)
    try {
        await rjFlushAll(ORG.targetDir.handleId, workDirId, plLog, autoMode ? 'автосверка браков v257' : 'кнопка «🚫 Браки»');
    } catch (e) { plLog(`  ⚠️ Журнал правок: ${e.message}`); }
    return _resAuto257;
}
