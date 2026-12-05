/* ---------------- Повторение ошибок ---------------- */
// progress.review: { текст вопроса: { step, due } }. Три верных ответа в срок убирают вопрос.
const REVIEW_DAYS = [1, 3, 7];

function dayPlus(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return dateStr(d);
}
function allQuestions() {
  const map = new Map();
  LESSONS.forEach(l => l.quiz.forEach(q => map.set(q[0], q)));
  EXAM.quiz.forEach(q => { if (!map.has(q[0])) map.set(q[0], q); });
  return map;
}
function reviewList() {
  const all = allQuestions(), today = todayStr();
  const items = Object.entries(progress.review || {}).filter(([k]) => all.has(k));
  return {
    total: items.length,
    due: items.filter(([, r]) => r.due <= today).map(([k]) => all.get(k)),
    next: items.map(([, r]) => r.due).filter(d => d > today).sort()[0],
  };
}
function noteAnswer(question, right, isReview) {
  const review = progress.review || (progress.review = {});
  if (!right) review[question] = { step: 0, due: dayPlus(REVIEW_DAYS[0]) };
  else if (isReview && review[question]) {
    const step = review[question].step + 1;
    if (step >= REVIEW_DAYS.length) delete review[question];
    else review[question] = { step, due: dayPlus(REVIEW_DAYS[step]) };
  }
  saveProgress();
}
function reviewCard() {
  const r = reviewList();
  if (!r.total) return "";
  return `<div class="card"><h2>Повторение ошибок</h2>
    <p class="note">${r.due.length ? `На сегодня вопросов: ${r.due.length}. Всего в повторении: ${r.total}.` : `Всего в повторении: ${r.total}. Следующее повторение: ${ruDate(r.next)}.`}</p>
    ${r.due.length ? `<button class="btn primary" data-act="review">Повторить</button>` : ""}</div>`;
}
// вызывается из route(): готовит тест из вопросов, у которых подошёл срок
function reviewState() {
  const due = reviewList().due;
  return due.length ? { view: "review", reviewSrc: { title: "Повторение ошибок", quiz: shuffle(due.slice()) } } : { view: "home" };
}

/* ---------------- Поиск по урокам ---------------- */
const norm = s => s.toLowerCase().replace(/ё/g, "е");
const plain = s => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

function searchLessons(query) {
  const q = norm(query.trim());
  if (q.length < 2) return null;
  const found = [];
  LESSONS.forEach((l, m) => {
    const texts = l.pages.map((p, i) => typeof p === "string" ? [i, plain(p)] : null).filter(Boolean);
    if (l.practice && l.practice.length) texts.push([l.pages.length, plain(l.practice.join(" "))]);
    const hits = texts.filter(([, t]) => norm(t).includes(q));
    hits.forEach(([p, t]) => {
      const at = norm(t).indexOf(q), from = Math.max(0, at - 50);
      found.push({ m, p, snippet: (from ? "…" : "") + t.slice(from, at + q.length + 70) + (at + q.length + 70 < t.length ? "…" : "") });
    });
    if (!hits.length && norm(l.title).includes(q)) found.push({ m, p: 0, snippet: "Совпадение в названии модуля" });
  });
  return found;
}
function searchResults() {
  const found = searchLessons(state.search || "");
  if (!found) return "";
  if (!found.length) return `<p class="note">Ничего не найдено. Попробуйте другое слово.</p>`;
  return `<p class="note">Найдено мест: ${found.length}</p><div class="opts">${found.slice(0, 30).map(f =>
    `<button class="opt" data-act="openp" data-m="${f.m}" data-p="${f.p}"><b>${f.m + 1}. ${esc(LESSONS[f.m].title)}</b><small>${esc(f.snippet)}</small></button>`).join("")}</div>
    ${found.length > 30 ? `<p class="note">Показаны первые 30. Уточните запрос.</p>` : ""}`;
}

/* ---------------- Резервная копия ---------------- */
function backupJson() {
  return JSON.stringify({ app: "p2p-course", version: 1, date: todayStr(), progress, look: { style: LOOK.get("style"), mode: LOOK.get("mode") } }, null, 1);
}
// Копия может быть повреждена или изменена вручную, поэтому берём только ожидаемые поля и типы
function cleanProgress(src) {
  const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const arr = v => Array.isArray(v) ? v : [];
  const num = v => typeof v === "number" && Number.isFinite(v) ? v : null;
  const str = v => typeof v === "string" ? v : "";
  const result = v => { const r = obj(v); return num(r.score) !== null && num(r.total) !== null ? { score: r.score, total: r.total, passed: !!r.passed } : null; };
  const out = { mods: {}, tasks: {}, journal: [], pos: {}, review: {}, stories: {}, calcs: [] };
  LESSONS.forEach((_, i) => {
    const r = result(obj(src.mods)[i]);
    if (r) out.mods[i] = r;
    if (Array.isArray(obj(src.tasks)[i])) out.tasks[i] = src.tasks[i].map(Boolean);
    const p = num(obj(src.pos)[i]);
    if (p !== null) out.pos[i] = Math.max(0, Math.floor(p));
  });
  const exam = result(src.exam);
  if (exam) out.exam = exam;
  ["trainer", "trainerBuy"].forEach(k => { if (num(src[k]) !== null) out[k] = src[k]; });
  out.timer = !!src.timer;
  STORIES.forEach(s => { if (s.id in obj(src.stories)) out.stories[s.id] = !!src.stories[s.id]; });
  const ids = new Set();
  const id = v => { let x = /^[a-z0-9]+$/i.test(str(v)) ? v : newId(); while (ids.has(x)) x = newId(); ids.add(x); return x; };
  let skipped = 0;
  arr(src.journal).forEach(raw => {
    const e = obj(raw);
    if (!isDate(str(e.date)) || !["Покупка", "Продажа"].includes(e.side) || !(num(e.usdt) > 0) || !(num(e.price) > 0)) { skipped++; return; }
    const entry = { id: id(e.id), date: e.date, side: e.side, usdt: e.usdt, price: e.price, bank: str(e.bank), result: num(e.result), note: str(e.note) };
    // отсутствие комиссии отличает старые записи, см. manualResult
    if (e.fee !== undefined) entry.fee = num(e.fee) >= 0 && e.fee < 100 ? e.fee : 0;
    out.journal.push(entry);
  });
  Object.entries(obj(src.review)).forEach(([k, v]) => {
    const r = obj(v);
    if (isDate(str(r.due)) && [0, 1, 2].includes(r.step) && allQuestions().has(k)) out.review[k] = { step: r.step, due: r.due };
  });
  arr(src.calcs).forEach(raw => {
    const c = obj(raw);
    if (!str(c.name)) return;
    const values = {};
    CALC_FIELDS.forEach(([f, , def]) => values[f] = typeof obj(c.values)[f] === "string" ? c.values[f] : def);
    out.calcs.push({ id: id(c.id), name: c.name, values });
  });
  return { progress: out, skipped };
}
function readBackup(text) {
  let data;
  try { data = JSON.parse(text.replace(/^﻿/, "")); } catch (e) { return null; }
  if (!data || data.app !== "p2p-course" || data.version !== 1 || !data.progress || typeof data.progress !== "object") return null;
  return { ...cleanProgress(data.progress), date: typeof data.date === "string" ? data.date : "", look: data.look };
}
function downloadBackup() { saveFile(backupJson(), "p2p-backup-" + todayStr() + ".json", "application/json"); }
function importBackup(file) {
  if (!file) return;
  file.text().then(text => {
    state.backup = readBackup(text);
    state.bmsg = state.backup ? "" : "Это не похоже на резервную копию курса.";
    render();
  }).catch(() => { state.bmsg = "Не удалось прочитать файл."; render(); });
}
function applyBackup() {
  const b = state.backup;
  if (!b) return;
  progress = b.progress; saveProgress();
  if (b.look) {
    if (LOOK.styles.some(s => s[0] === b.look.style)) LOOK.set("style", b.look.style);
    if (LOOK.modes.some(s => s[0] === b.look.mode)) LOOK.set("mode", b.look.mode);
  }
  state.backup = null;
  state.bmsg = "Прогресс восстановлен." + (b.skipped ? ` Пропущено повреждённых записей журнала: ${b.skipped}.` : "");
  render();
}
function backupCard() {
  const b = state.backup;
  return `<div class="card"><h2>Резервная копия</h2>
    <p class="note">Весь прогресс, журнал, связки и настройки вида в одном файле. Пригодится при смене телефона или очистке браузера.</p>
    ${b ? `<p>Копия${b.date ? " от " + esc(ruDate(b.date)) : ""}: модулей зачтено ${Object.values(b.progress.mods).filter(r => r.passed).length}, записей в журнале ${b.progress.journal.length}. Текущий прогресс будет заменён.</p>
      <div class="row"><button class="btn primary" data-act="restore">Заменить прогресс</button><button class="btn" data-act="restore-no">Отмена</button></div>`
      : `<div class="row"><button class="btn" data-act="backup">Скачать копию</button><button class="btn" data-act="pickbackup">Восстановить из файла</button></div>`}
    <input id="b-file" type="file" accept=".json,application/json" hidden>
    <p class="note" aria-live="polite">${esc(state.bmsg || "")}</p></div>`;
}
