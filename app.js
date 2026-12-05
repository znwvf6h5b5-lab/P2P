const LESSONS = DATA.lessons;
const GLOSS = DATA.glossary;
const EXAM = { title: "Итоговый экзамен", quiz: DATA.exam, ratio: 0.75 };
const PASS_RATIO = 0.6;
const KEY = "p2p-course-progress-v2";

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}
function saveProgress() { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) {} }
let progress = loadProgress();
progress.mods = progress.mods || {};
progress.tasks = progress.tasks || {};
progress.journal = progress.journal || [];
progress.pos = progress.pos || {};

/* ---------------- Схемы и иллюстрации ---------------- */
// Универсальная вертикальная схема из шагов: {who, title, text, tone, note}
// tone: "buyer" | "seller" | "exch" | "warn" | "ok"
function stepsHTML(list, opts) {
  opts = opts || {};
  return `<ol class="flow">` + list.map((s, i) => `
    <li class="flow-step tone-${s.tone || "buyer"} ${s.out ? "is-out" : ""}">
      <span class="flow-n">${s.n || i + 1}</span>
      <div class="flow-body">
        ${s.who ? `<span class="chip tone-${s.tone || "buyer"}">${esc(s.who)}</span>` : ""}
        <b>${esc(s.title)}</b>
        ${s.text ? `<p>${esc(s.text)}</p>` : ""}
        ${s.note ? `<small class="flow-note">${esc(s.note)}</small>` : ""}
      </div>
    </li>`).join("") + `</ol>`;
}

const VISUALS = {
  escrow() {
    return `<span class="tag">Схема</span>
      <h3 class="v-title">Как эскроу защищает сделку</h3>
      <p class="v-lead">Пример: вы покупаете USDT за рубли. Деньги идут напрямую между банками, а биржа держит криптовалюту продавца под замком.</p>
      <div class="legend"><span class="chip tone-buyer">Вы (покупатель)</span><span class="chip tone-exch">Биржа</span><span class="chip tone-seller">Продавец</span></div>
      ${stepsHTML([
        { who: "Продавец", tone: "seller", title: "Выставляет объявление", text: "Он указывает цену, лимиты и свои реквизиты для оплаты." },
        { who: "Вы", tone: "buyer", title: "Открываете ордер", text: "Выбираете сумму и нажимаете «Купить USDT»." },
        { who: "Биржа", tone: "exch", title: "Замораживает USDT продавца", text: "Пока ордер открыт, продавец не может вывести эти монеты." },
        { who: "Вы", tone: "buyer", title: "Платите в банк продавца", text: "Со своего счёта, точную сумму, в срок.", note: "Здесь биржа не участвует и деньги не видит.", out: true },
        { who: "Вы", tone: "buyer", title: "Нажимаете «Оплачено»", text: "Только после реального перевода." },
        { who: "Продавец", tone: "seller", title: "Проверяет свой банк", text: "Убеждается, что деньги пришли, и имя отправителя совпадает." },
        { who: "Биржа", tone: "exch", title: "Отпускает USDT вам", text: "Монеты приходят в кошелёк Funding.", tone2: "ok" },
      ])}
      <p class="v-foot">Пунктирная рамка показывает шаг вне биржи. Именно тут возникают основные риски, поэтому дальше мы учимся проверять платежи.</p>`;
  },

  security() {
    return `<span class="tag">Схема</span>
      <h3 class="v-title">Пять слоёв защиты аккаунта</h3>
      <p class="v-lead">Каждый слой закрывает свою угрозу. Настройте их до внесения первых денег.</p>
      ${stepsHTML([
        { title: "Отдельная почта", text: "Только для бирж. Защищает от утечек с других сайтов.", tone: "ok" },
        { title: "Уникальный пароль", text: "Длинный, из менеджера паролей. Не повторяется нигде.", tone: "ok" },
        { title: "2FA в приложении", text: "Google Authenticator, Aegis или аналог. Не SMS.", note: "Резервные коды храните офлайн.", tone: "ok" },
        { title: "Антифишинг-код", text: "Секретная фраза в настоящих письмах биржи. Нет её, значит письмо поддельное.", tone: "ok" },
        { title: "Вход только по закладке", text: "Сайт или официальное приложение. Не по ссылкам из чатов и рекламы.", tone: "ok" },
      ])}`;
  },

  wallets() {
    return `<span class="tag">Схема</span>
      <h3 class="v-title">Кошельки на бирже и путь монет</h3>
      <div class="wal">
        <div class="wal-box tone-seller"><b>P2P-сделка</b><small>Купили USDT за рубли</small></div>
        <div class="wal-arrow" aria-hidden="true"><i></i><span>приходит сюда</span></div>
        <div class="wal-box tone-buyer"><b>Funding</b><small>Фондовый кошелёк: хранение и P2P</small></div>
        <p class="wal-from">Из Funding монеты можно отправить:</p>
        <div class="wal-split">
          <div class="wal-branch">
            <span class="wal-label">на Spot: внутренний перевод, мгновенно</span>
            <div class="wal-box tone-exch"><b>Spot</b><small>Торговля парами, например BTC/USDT</small></div>
          </div>
          <div class="wal-branch">
            <span class="wal-label">на свой кошелёк: вывод, нужна верная сеть (в России есть ограничения, см. модуль 12)</span>
            <div class="wal-box tone-ok"><b>Свой кошелёк</b><small>Вы храните seed-фразу сами</small></div>
          </div>
          <div class="wal-branch">
            <span class="wal-label">на Futures / Margin: торговля с плечом</span>
            <div class="wal-box dashed"><b>Futures / Margin</b><small>Новичку не нужна</small></div>
          </div>
        </div>
      </div>`;
  },

  buy() {
    return `<span class="tag">Пошаговая схема</span>
      <h3 class="v-title">Покупка USDT: 6 шагов</h3>
      <div class="mock" aria-label="Пример карточки ордера">
        <div class="mock-row"><span>Купить</span><b>USDT</b></div>
        <div class="mock-row"><span>Цена</span><b>95,00 ₽</b></div>
        <div class="mock-row"><span>Сумма</span><b>1 000 ₽ → 10,53 USDT</b></div>
        <div class="mock-row"><span>Оплатить в течение</span><b class="mock-timer">14:32</b></div>
        <div class="mock-row"><span>Продавец</span><b>98 % · 340 сделок</b></div>
        <div class="mock-btn">Оплачено</div>
        <small class="note">Макет для примера. Реальный интерфейс зависит от биржи.</small>
      </div>
      ${stepsHTML([
        { title: "Выберите объявление", text: "Фильтр: USDT, ваша валюта, ваш платёжный метод. Смотрите процент выполнения и число сделок." },
        { title: "Начните с минимальной суммы", text: "Первые сделки нужны, чтобы отработать процесс." },
        { title: "Откройте ордер и прочитайте условия", text: "Реквизиты берите только из самого ордера." },
        { title: "Оплатите со своего счёта", text: "Точная сумма, в срок, без лишних комментариев к платежу.", out: true, note: "Вне биржи, в вашем банке." },
        { title: "Нажмите «Оплачено»", text: "Только после реального перевода.", tone: "warn" },
        { title: "Дождитесь подтверждения", text: "Монеты придут в Funding. Чек и переписку сохраните и после закрытия ордера.", tone: "ok" },
      ])}`;
  },

  sell() {
    const q = (t, no, tone) => `<div class="dec-q"><b>${esc(t)}</b>${no ? `<div class="dec-no"><span class="chip tone-warn">Нет</span> ${esc(no)}</div>` : ""}<span class="dec-yes">Да ↓</span></div>`;
    return `<span class="tag">Дерево решений</span>
      <h3 class="v-title">Продажа: отпускать ли крипту?</h3>
      <p class="v-lead">Идите по вопросам сверху вниз. Если на любом шаге ответ «нет», крипту не отпускаете.</p>
      <div class="dec">
        <div class="dec-start">Покупатель нажал «Оплачено»</div>
        ${q("Деньги зачислены в вашем банке?", "Не отпускайте. Проверьте банк ещё раз. Скриншот не доказательство. Если денег нет, откройте апелляцию.")}
        ${q("Имя отправителя совпадает с покупателем?", "Не отпускайте. Платёж третьего лица. Откройте апелляцию, возврат делайте через банк по согласованию с поддержкой.")}
        ${q("Сумма точная, статус окончательный?", "Не отпускайте. «В обработке» не значит «зачислено». Дождитесь или откройте апелляцию.")}
        <div class="dec-end">Можно нажимать «Отпустить»</div>
      </div>
      <p class="v-foot">Давление «отпусти быстрее» тоже ответ «нет». Если время истекает, а ситуация неясна, открывайте апелляцию: потерянные монеты не вернуть.</p>`;
  },

  scams() {
    const cards = [
      ["Фейковый чек", "Покупатель прислал скриншот, в банке пусто.", "Верить только своему банку."],
      ["Чужая карта", "Платёж пришёл от человека с другим именем.", "Не отпускать, апелляция, возврат через банк по согласованию с поддержкой."],
      ["Новые реквизиты", "После открытия ордера просят платить «на другую карту».", "Реквизиты только из ордера."],
      ["Уход из чата", "«Давай в Telegram, так быстрее».", "Остаться в чате ордера."],
      ["«Служба безопасности»", "Просят код 2FA или установить программу.", "Прекратить общение. Настоящая поддержка так не делает."],
      ["«Подработка»", "Предлагают принимать и пересылать деньги за процент.", "Отказаться: риск блокировок и ответственности."],
    ];
    return `<span class="tag">Карточки</span>
      <h3 class="v-title">Шесть красных флагов</h3>
      <div class="cards">${cards.map(c => `
        <div class="rf">
          <b>${esc(c[0])}</b>
          <p><span class="rf-l">Выглядит так</span>${esc(c[1])}</p>
          <p class="rf-do"><span class="rf-l">Что делать</span>${esc(c[2])}</p>
        </div>`).join("")}</div>`;
  },

  spread() {
    const buy = 95, sell = 97, fb = 0.5, fs = 0.3;
    const cb = buy * fb / 100, cs = sell * fs / 100;
    const profit = sell - buy - cb - cs;
    const seg = [
      ["Покупка", buy, "seg-base"],
      ["Комиссия покупки", cb, "seg-fee"],
      ["Комиссия продажи", cs, "seg-fee2"],
      ["Прибыль", profit, "seg-profit"],
    ];
    const total = seg.reduce((s, x) => s + x[1], 0);
    const pct = profit / (buy + cb) * 100;
    return `<span class="tag">Диаграмма</span>
      <h3 class="v-title">Куда уходит спред</h3>
      <p class="v-lead">Покупка по ${buy}, продажа по ${sell}, комиссии ${fb} % и ${fs} %. Вся полоса равна цене продажи за 1 USDT (${sell}).</p>
      <div class="stack" role="img" aria-label="Структура цены продажи">
        ${seg.map(x => `<i class="${x[2]}" style="flex:${x[1] / total}"></i>`).join("")}
      </div>
      <ul class="stack-leg">
        ${seg.map(x => `<li><i class="${x[2]}"></i><span>${x[0]}</span><b>${fmt(x[1], 2)}</b></li>`).join("")}
      </ul>
      <div class="result"><small>Итог на 1 USDT</small><div class="big">+${fmt(profit, 2)} ₽ (${fmt(pct, 2)} %)</div>
        <small>Спред на бумаге ${fmt((sell / buy - 1) * 100, 2)} %, после комиссий ${fmt(pct, 2)} %.</small></div>
      <p class="v-foot">Прибыль на полосе почти не видна рядом с ценой покупки. Это и есть главный урок: небольшой спред легко съедают комиссии.</p>
      <div class="actions"><span></span><button class="btn" data-act="tocalc">Посчитать свою связку</button></div>`;
  },

  orders() {
    const asks = [["95,40", "1 200"], ["95,30", "800"], ["95,20", "2 500"]];
    const bids = [["95,10", "1 800"], ["95,00", "3 000"], ["94,90", "900"]];
    return `<span class="tag">Схема</span>
      <h3 class="v-title">Стакан и два типа ордеров</h3>
      <div class="book" role="img" aria-label="Пример стакана заявок">
        <div class="book-h"><span>Цена</span><span>Объём</span></div>
        ${asks.map(r => `<div class="book-r ask"><span>${r[0]}</span><span>${r[1]}</span></div>`).join("")}
        <div class="book-spread">Спред 0,10: лучшая продажа 95,20, лучшая покупка 95,10</div>
        ${bids.map(r => `<div class="book-r bid"><span>${r[0]}</span><span>${r[1]}</span></div>`).join("")}
      </div>
      <div class="two">
        <div class="cmp"><b>Рыночный</b><p>Исполняется сразу по лучшей цене напротив, в примере 95,20. Быстро, но возможно проскальзывание на больших объёмах.</p></div>
        <div class="cmp"><b>Лимитный</b><p>Вы задаёте цену, например 95,10, и встаёте в очередь в стакане. Исполнится, только если рынок дойдёт до цены.</p></div>
      </div>
      <p class="v-foot">Данные в стакане выдуманы для примера.</p>`;
  },

  dispute() {
    return `<span class="tag">Схема</span>
      <h3 class="v-title">Спор по ордеру: что делать по минутам</h3>
      ${stepsHTML([
        { n: "0", title: "Остановитесь", text: "Не платите повторно и не отпускайте крипту. Не уходите из чата ордера.", tone: "warn" },
        { n: "5", title: "Соберите доказательства", text: "Чек, скриншоты чата, выписка банка. Храните и после закрытия ордера.", tone: "buyer" },
        { n: "10", title: "Напишите в чат ордера", text: "Коротко и по фактам: что произошло и какой результат вы ждёте.", tone: "buyer" },
        { n: "30", title: "Откройте апелляцию", text: "Если ответа нет. Приложите все материалы, пишите спокойно.", tone: "exch" },
        { n: "!", title: "Дальше", text: "Следуйте инструкциям поддержки площадки, только через официальный раздел.", tone: "ok" },
      ])}`;
  },

  week() {
    return `<span class="tag">План</span>
      <h3 class="v-title">Первая неделя по дням</h3>
      ${stepsHTML([
        { n: "1", title: "Безопасность", text: "Почта, менеджер паролей, 2FA в приложении." },
        { n: "2", title: "Регистрация", text: "Биржа, KYC, антифишинг-код." },
        { n: "3", title: "Разведка", text: "Платёжные методы, стакан P2P, фильтры, продавцы." },
        { n: "4", title: "Первая покупка", text: "Минимальная сумма USDT.", tone: "seller" },
        { n: "5", title: "Первая продажа", text: "Минимальная сумма, проверка поступления в банке.", tone: "seller" },
        { n: "6", title: "Считаем связки", text: "Калькулятор и журнал сделок." },
        { n: "7", title: "Разбор", text: "Журнал, выводы, итоговый экзамен.", tone: "ok" },
      ])}`;
  },
};
function visualHTML(key) { return (VISUALS[key] || (() => ""))(); }

let state = { view: "home", m: 0, p: 0, quiz: null, filter: "", confirm: null, csv: null, jmsg: "" };

const app = document.getElementById("app");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (x, d) => x.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const passedCount = () => LESSONS.filter((_, i) => progress.mods[i] && progress.mods[i].passed).length;
const tasksDone = i => (progress.tasks[i] || []).filter(Boolean).length;

// Двойной перенос — абзац, строки с "•" — список, одиночный перенос — <br>
function renderProse(src) {
  return src.split("\n\n").map(block => {
    const lines = block.split("\n");
    let out = "", list = [], plain = [];
    const flushList = () => { if (list.length) { out += "<ul>" + list.map(l => "<li>" + l + "</li>").join("") + "</ul>"; list = []; } };
    const flushPlain = () => { if (plain.length) { out += "<p>" + plain.join("<br>") + "</p>"; plain = []; } };
    lines.forEach(line => {
      if (line.startsWith("• ")) { flushPlain(); list.push(line.slice(2)); }
      else { flushList(); plain.push(line); }
    });
    flushList(); flushPlain();
    return out;
  }).join("");
}

function savedPage(m) {
  const l = LESSONS[m], max = l.pages.length + (l.practice && l.practice.length ? 1 : 0) - 1;
  return Math.min(Math.max(progress.pos[m] || 0, 0), max);
}
function setPage(p) { state.p = p; progress.pos[state.m] = p; saveProgress(); }

function route() {
  const h = location.hash.slice(1) || "home";
  const lm = /^lesson-(\d+)$/.exec(h);
  if (lm && LESSONS[+lm[1]]) state = { ...state, view: "lesson", m: +lm[1], p: savedPage(+lm[1]), quiz: null };
  else if (h === "glossary") state = { ...state, view: "glossary" };
  else if (h === "calc") state = { ...state, view: "calc" };
  else if (h === "journal") state = { ...state, view: "journal", confirm: null, csv: null, jmsg: "" };
  else if (h === "trainer") state = { ...state, view: "trainer", trainer: null };
  else if (h === "look") state = { ...state, view: "look" };
  else if (h === "exam") state = { ...state, view: "exam", quiz: null };
  else state = { ...state, view: "home", confirm: null };
  render();
  window.scrollTo(0, 0);
}
function go(hash) { if (location.hash === "#" + hash) route(); else location.hash = hash; }
window.addEventListener("hashchange", route);

function setNav() {
  const cur = state.view === "lesson" ? "home" : state.view;
  document.querySelectorAll("[data-nav]").forEach(a => {
    if (a.dataset.nav === cur) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}

/* ---------------- Главная ---------------- */
function viewHome() {
  const done = passedCount(), total = LESSONS.length;
  const nextIdx = LESSONS.findIndex((_, i) => !(progress.mods[i] && progress.mods[i].passed));
  let lastGroup = null;
  const rows = LESSONS.map((l, i) => {
    const r = progress.mods[i];
    const st = r ? (r.passed ? "Зачтён " : "Пересдать ") + r.score + "/" + r.total : "Не начат";
    let head = "";
    if (l.group && l.group !== lastGroup) { head = `<li class="group-title" role="presentation">${esc(l.group)}</li>`; lastGroup = l.group; }
    return head + `<li><button class="module ${r && r.passed ? "done" : ""} ${i === nextIdx ? "next" : ""}" data-act="open" data-m="${i}">
      <span class="num">${r && r.passed ? "✓" : i + 1}</span><span class="ttl">${esc(l.title)}</span><span class="st">${st}</span><span class="chev" aria-hidden="true">›</span></button></li>`;
  }).join("");
  const ex = progress.exam;
  const exSt = ex ? (ex.passed ? "Сдан " : "Пересдать ") + ex.score + "/" + ex.total : "Не сдан";
  const pct = Math.round(done / total * 100);
  let cta = "";
  if (nextIdx >= 0) {
    const started = Object.keys(progress.mods).length > 0;
    cta = `<button class="btn primary big-btn" data-act="open" data-m="${nextIdx}">${started ? "Продолжить" : "Начать"}: модуль ${nextIdx + 1}</button>`;
  } else {
    cta = `<button class="btn primary big-btn" data-act="exam">${ex && ex.passed ? "Экзамен сдан. Пересдать" : "Все модули пройдены. К экзамену"}</button>`;
  }
  return `
    <section class="hero">
      <div class="hero-text">
        <h1>P2P с нуля: от регистрации до первых сделок</h1>
        <p class="note">Если вы в России: прямые P2P-сделки с криптовалютой разрешены только до 1 июля 2027, подробности в модуле 12.</p>
        <p class="lead">${total} модулей со схемами, практикой и тестами. Безопасность, биржи и KYC, покупка и продажа USDT, мошеннические схемы, связки, работа мейкером, основы спота и правила для России. В конце итоговый экзамен.</p>
      </div>
      <div class="ring" style="--p:${pct}%" role="img" aria-label="Пройдено ${done} из ${total} модулей"><div><b>${done}/${total}</b><small>модулей</small></div></div>
    </section>
    ${cta}
    <ul class="modules">${rows}
      <li class="group-title" role="presentation">Финал</li>
      <li><button class="module ${ex && ex.passed ? "done" : ""}" data-act="exam">
        <span class="num">${ex && ex.passed ? "✓" : "★"}</span><span class="ttl">Итоговый экзамен</span><span class="st">${exSt}</span><span class="chev" aria-hidden="true">›</span></button></li>
    </ul>
    <p class="notice">Материалы образовательные и не являются финансовой, юридической или налоговой консультацией. Криптовалюты и P2P связаны с рисками потери средств. Условия бирж и законы меняются, проверяйте актуальную информацию. Прогресс и журнал хранятся только в этом браузере.</p>
    <div class="reset">
      ${state.confirm === "reset"
        ? `<button class="btn" data-act="reset-yes">Точно сбросить прогресс и журнал?</button> <button class="btn" data-act="reset-no">Отмена</button>`
        : `<button class="linkbtn" data-act="reset">Сбросить прогресс</button>`}
    </div>`;
}

/* ---------------- Урок: страницы, практика ---------------- */
function viewLesson() {
  const l = LESSONS[state.m];
  if (state.quiz) return viewQuiz(l, "lesson");
  const n = l.pages.length, p = state.p;
  const hasPractice = l.practice && l.practice.length;
  const steps = n + (hasPractice ? 1 : 0);
  const dots = Array.from({ length: steps }, (_, i) => `<i class="${i <= p ? "on" : ""}"></i>`).join("");
  const isPractice = hasPractice && p === n;
  const last = p === steps - 1;
  const title = `${state.m + 1}. ${esc(l.title)}`;
  let body;
  if (isPractice) {
    const done = progress.tasks[state.m] || [];
    body = `<span class="tag">Практика</span>
      <p>Выполните задания в своём темпе и отмечайте их. Отметки сохраняются в этом браузере.</p>
      <ul class="tasks">${l.practice.map((t, i) => `<li><label class="task ${done[i] ? "done" : ""}">
        <input type="checkbox" data-task="${i}" ${done[i] ? "checked" : ""}><span>${esc(t)}</span></label></li>`).join("")}</ul>`;
  } else if (typeof l.pages[p] === "object") {
    body = `<div class="visual">${visualHTML(l.pages[p].v)}</div>`;
  } else {
    body = `<div class="prose">${renderProse(l.pages[p])}</div>`;
  }
  return `
    <div class="card">
      <div class="crumb">
        <button class="linkbtn" data-act="home">← Все модули</button>
        <span>${isPractice ? "Практика" : (typeof l.pages[p] === "object" ? "Схема" : "Страница " + (p + 1) + " из " + n)}</span>
      </div>
      <div class="dots" aria-hidden="true">${dots}</div>
      <h2>${title}</h2>
      ${body}
      <div class="actions">
        <button class="btn" data-act="prev" ${p === 0 ? "disabled" : ""}>← Назад</button>
        ${last
          ? `<button class="btn primary" data-act="startquiz">Пройти тест</button>`
          : `<button class="btn primary" data-act="next">Дальше →</button>`}
      </div>
    </div>`;
}

/* ---------------- Тест (модуль или экзамен) ---------------- */
function viewQuiz(src, kind) {
  const q = state.quiz, total = src.quiz.length;
  const ratio = src.ratio || PASS_RATIO;
  const head = kind === "exam" ? "Итоговый экзамен" : `Тест · ${state.m + 1}. ${esc(src.title)}`;
  if (q.done) {
    const passed = q.score >= Math.ceil(total * ratio);
    const hasNext = kind === "lesson" && state.m < LESSONS.length - 1;
    let actions;
    if (kind === "exam") {
      actions = passed
        ? `<button class="btn primary" data-act="home">К модулям</button>`
        : `<button class="btn" data-act="home">К модулям</button><button class="btn primary" data-act="startexam">Пересдать экзамен</button>`;
    } else {
      actions = passed
        ? `<button class="btn" data-act="home">К модулям</button>${hasNext ? `<button class="btn primary" data-act="nextmodule">Следующий модуль →</button>` : `<button class="btn primary" data-act="exam">К экзамену</button>`}`
        : `<button class="btn" data-act="reread">Перечитать</button><button class="btn primary" data-act="startquiz">Пересдать тест</button>`;
    }
    return `
      <div class="card">
        <div class="crumb"><span>${head}</span></div>
        <div class="score">${q.score} / ${total}</div>
        <p class="verdict ${passed ? "good" : "bad"}">${passed
          ? (kind === "exam" ? "Экзамен сдан. Вы прошли курс." : "Модуль зачтён.")
          : (kind === "exam" ? "Экзамен не сдан. Для зачёта нужно " + Math.ceil(total * ratio) + " верных ответов. Повторите модули, где ошиблись." : "Модуль пока не зачтён. Перечитайте материал и попробуйте снова.")}</p>
        <div class="actions">${actions}</div>
      </div>
      ${mistakesHTML(src, kind)}`;
  }
  const [question, options, correct, explanation] = src.quiz[q.i];
  const answered = q.answered !== null;
  const opts = q.order.map(j => {
    const o = options[j];
    let cls = "opt";
    if (answered) { if (j === correct) cls += " right"; else if (j === q.answered) cls += " wrong"; }
    return `<button class="${cls}" data-act="answer" data-j="${j}" ${answered ? "disabled" : ""}>${esc(o)}</button>`;
  }).join("");
  let fb = "";
  if (answered) {
    const ok = q.answered === correct;
    fb = `<p class="verdict ${ok ? "good" : "bad"}">${ok ? "Верно." : "Неверно."}</p><p>${esc(explanation)}</p>
      <div class="actions"><span></span><button class="btn primary" data-act="nextq">${q.i < total - 1 ? "Следующий вопрос →" : "Результат"}</button></div>`;
  }
  return `
    <div class="card">
      <div class="crumb"><span>${head}</span><span>Вопрос ${q.i + 1} из ${total}</span></div>
      <h2 style="font-size:1.2rem">${esc(question)}</h2>
      <div class="opts">${opts}</div>
      ${fb}
    </div>`;
}

function mistakesHTML(src, kind) {
  const list = state.quiz.wrong;
  if (!list.length) return "";
  return `<div class="card"><h2>Разбор ошибок: ${list.length}</h2>` + list.map(w => {
    const [question, options, correct, explanation, mod] = src.quiz[w.i];
    return `<div class="mistake"><b>${esc(question)}</b>
      <p class="neg">Ваш ответ: ${esc(options[w.j])}</p><p class="pos">Верно: ${esc(options[correct])}</p>
      <p class="note">${esc(explanation)}</p>
      ${kind === "exam" ? `<button class="linkbtn" data-act="open" data-m="${mod}">Повторить модуль ${mod + 1}: ${esc(LESSONS[mod].title)}</button>` : ""}</div>`;
  }).join("") + `</div>`;
}

function viewExam() {
  if (state.quiz) return viewQuiz(EXAM, "exam");
  const ex = progress.exam;
  const need = Math.ceil(EXAM.quiz.length * EXAM.ratio);
  return `
    <section style="display:flex;flex-direction:column;gap:12px">
      <h1>Итоговый экзамен</h1>
      <p class="lead">${EXAM.quiz.length} вопросов по всему курсу. Для зачёта нужно ${need} верных ответов. Пересдавать можно сколько угодно.</p>
    </section>
    <div class="card">
      ${ex ? `<p>Лучший результат: <b>${ex.score} из ${ex.total}</b> ${ex.passed ? `<span class="badge">Сдан</span>` : ""}</p>` : `<p class="note">Вы ещё не сдавали экзамен.</p>`}
      <div class="actions"><span></span><button class="btn primary" data-act="startexam">${ex ? "Пересдать" : "Начать экзамен"}</button></div>
    </div>`;
}

/* ---------------- Глоссарий ---------------- */
function viewGlossary() {
  const f = state.filter.trim().toLowerCase();
  const items = Object.entries(GLOSS).filter(([k, v]) => !f || k.toLowerCase().includes(f) || v.toLowerCase().includes(f));
  const list = items.length
    ? items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")
    : `<p class="lead" style="padding-top:12px">Ничего не найдено. Попробуйте другое слово.</p>`;
  return `
    <section style="display:flex;flex-direction:column;gap:12px">
      <h1>Глоссарий</h1>
      <input id="gsearch" class="search" type="search" placeholder="Найти термин" value="${esc(state.filter)}" autocomplete="off">
    </section>
    <dl class="gloss">${list}</dl>`;
}

// "100 000" и "95,5" — обычный ввод; мусор вроде "95abc" даёт NaN, пустая строка тоже
function parseNum(s) {
  const t = String(s).replace(/\s/g, "").replace(",", ".").replace("\u2212", "-");
  const n = t === "" ? NaN : Number(t);
  return Number.isFinite(n) ? n : NaN;
}

/* ---------------- Калькулятор ---------------- */
function viewCalc() {
  return `
    <section style="display:flex;flex-direction:column;gap:12px">
      <h1>Калькулятор связки</h1>
      <p class="lead">Введите цену покупки и продажи USDT и комиссии. В полях стоят примерные значения, замените их своими.</p>
    </section>
    <div class="card">
      <div class="calc-grid">
        <div class="field"><label for="c-buy">Цена покупки</label><input id="c-buy" inputmode="decimal" value="95"></div>
        <div class="field"><label for="c-sell">Цена продажи</label><input id="c-sell" inputmode="decimal" value="97"></div>
        <div class="field"><label for="c-fb">Комиссия покупки, %</label><input id="c-fb" inputmode="decimal" value="0.5"></div>
        <div class="field"><label for="c-fs">Комиссия продажи, %</label><input id="c-fs" inputmode="decimal" value="0.3"></div>
        <div class="field"><label for="c-sum">Оборот (в валюте покупки)</label><input id="c-sum" inputmode="decimal" value="100000"></div>
      </div>
      <div class="result" id="c-out" aria-live="polite"></div>
      <p class="formula">Прибыль % = Продажа × (1 − комиссия продажи) / (Покупка × (1 + комиссия покупки)) − 1. Расчёт не учитывает лимиты, скорость, переводы между кошельками и налоги.</p>
    </div>`;
}

function updateCalc() {
  const v = id => parseNum(document.getElementById(id).value);
  const opt = id => document.getElementById(id).value.trim() === "" ? 0 : v(id);
  const buy = v("c-buy"), sell = v("c-sell"), fb = opt("c-fb"), fs = opt("c-fs"), sum = opt("c-sum");
  const out = document.getElementById("c-out");
  if (isNaN(fb) || isNaN(fs) || isNaN(sum) || fb < 0 || fs < 0 || sum < 0) { out.innerHTML = "<small>Комиссии и оборот должны быть числами не меньше нуля.</small>"; return; }
  if (!(buy > 0) || !(sell > 0) || fs >= 100) { out.innerHTML = "<small>Введите цены покупки и продажи больше нуля и комиссию продажи меньше 100 %.</small>"; return; }
  const profit = sell * (1 - fs / 100) / (buy * (1 + fb / 100)) * 100 - 100;
  const abs = sum * profit / 100;
  const be = buy * (1 + fb / 100) / (1 - fs / 100);
  out.innerHTML = `<small>Прибыль на оборот</small>
    <div class="big ${profit < 0 ? "neg" : ""}">${profit > 0 ? "+" : ""}${fmt(profit, 2)} %</div>
    <small>На обороте ${fmt(sum, 0)}: ${abs > 0 ? "+" : ""}${fmt(abs, 2)}</small>
    <small>Безубыточная цена продажи: ${fmt(be, 2)}</small>`;
}

/* ---------------- Журнал сделок ---------------- */
function todayStr() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
// Результат продажи считается по FIFO: первыми списываются самые ранние покупки
function journalCalc(journal) {
  const lots = [], out = new Map();
  journal.map((e, n) => ({ e, n })).sort((a, b) => a.e.date.localeCompare(b.e.date) || a.n - b.n).forEach(({ e }) => {
    const fee = (e.fee || 0) / 100;
    let auto = null, short = false;
    if (e.side === "Покупка") lots.push({ qty: e.usdt, cost: e.price * (1 + fee) });
    else {
      let left = e.usdt, cost = 0;
      while (left > 1e-9 && lots.length) {
        const take = Math.min(left, lots[0].qty);
        cost += take * lots[0].cost; left -= take; lots[0].qty -= take;
        if (lots[0].qty <= 1e-9) lots.shift();
      }
      if (left > 1e-9) short = true; else auto = Math.round((e.usdt * e.price * (1 - fee) - cost) * 100) / 100;
    }
    const manual = manualResult(e);
    out.set(e, { value: manual !== null ? manual : auto, auto, manual: manual !== null, short: short && manual === null });
  });
  return { rows: out, left: lots.reduce((s, l) => s + l.qty, 0) };
}
// В старых записях пустой результат хранился как 0
function manualResult(e) {
  if (e.result === null || e.result === undefined || (e.result === 0 && e.fee === undefined)) return null;
  return e.result;
}
const signed = n => (n > 0 ? "+" : "") + fmt(n, 2);
const tone = n => n > 0 ? "pos" : n < 0 ? "neg" : "";

function viewJournal() {
  const j = progress.journal, calc = journalCalc(j);
  const total = j.reduce((s, e) => s + (calc.rows.get(e).value || 0), 0);
  const entries = j.length ? j.slice().reverse().map(e => {
    const r = calc.rows.get(e);
    return `
    <div class="entry ${e.side === "Покупка" ? "is-buy" : "is-sell"}">
      <div class="meta">
        <b>${esc(e.side)} ${fmt(e.usdt, 2)} USDT по ${fmt(e.price, 2)}</b>
        <small>${esc(e.date)}${e.fee ? " · комиссия " + fmt(e.fee, 2) + " %" : ""}${e.bank ? " · " + esc(e.bank) : ""}${e.note ? " · " + esc(e.note) : ""}</small>
        ${r.short ? `<small>Результат не посчитан: в журнале не хватает покупок на эту сумму.</small>` : ""}
      </div>
      <div class="side">
        <span class="${tone(r.value)}">${r.value === null ? "—" : signed(r.value)}</span>
        ${r.value !== null ? `<small class="note">${r.manual ? "вручную" : "расчёт"}</small>` : ""}
        ${state.confirm === "del-" + e.id
          ? `<button class="linkbtn" data-act="del-yes" data-id="${esc(e.id)}">Точно удалить?</button>`
          : `<button class="linkbtn" data-act="del" data-id="${esc(e.id)}">Удалить</button>`}
      </div>
    </div>`; }).join("") : `<p class="note">Записей пока нет. Добавьте первую сделку выше или загрузите сохранённый CSV.</p>`;
  return `
    <section class="stackv">
      <h1>Журнал сделок</h1>
      <p class="lead">Результат продажи считается сам по ранним покупкам (FIFO) с учётом комиссий. Это учебный расчёт, а не налоговый. Записи хранятся только в этом браузере, поэтому скачивайте копию.</p>
    </section>
    <div class="card">
      <div class="form-grid">
        <div class="field"><label for="j-date">Дата</label><input id="j-date" type="date" value="${todayStr()}"></div>
        <div class="field"><label for="j-side">Операция</label><select id="j-side"><option>Покупка</option><option>Продажа</option></select></div>
        <div class="field"><label for="j-usdt">Сумма, USDT</label><input id="j-usdt" inputmode="decimal" placeholder="например, 50"></div>
        <div class="field"><label for="j-price">Курс, ₽ за USDT</label><input id="j-price" inputmode="decimal" placeholder="например, 95,5"></div>
        <div class="field"><label for="j-fee">Комиссия, %</label><input id="j-fee" inputmode="decimal" placeholder="0"></div>
        <div class="field"><label for="j-bank">Банк</label><input id="j-bank" placeholder="например, Сбербанк"></div>
        <div class="field wide"><label for="j-res">Результат вручную, ₽ (пусто: посчитать)</label><input id="j-res" inputmode="decimal" placeholder="например, 120 или -30"></div>
        <div class="field wide"><label for="j-note">Заметка</label><input id="j-note" placeholder="контрагент, номер ордера, что пошло не так"></div>
      </div>
      <div class="actions"><span class="note" id="j-msg" aria-live="polite">${esc(state.jmsg)}</span><button class="btn primary" data-act="jadd">Добавить запись</button></div>
    </div>
    <div class="summary">
      <div><small>Записей</small><b>${j.length}</b></div>
      <div><small>Итог, ₽</small><b class="${tone(total)}">${signed(total)}</b></div>
      <div><small>Непроданный остаток, USDT</small><b>${fmt(calc.left, 2)}</b></div>
    </div>
    <div class="row">
      <button class="btn" data-act="csv" ${j.length ? "" : "disabled"}>Скачать CSV</button>
      <button class="btn" data-act="import">Загрузить CSV</button>
      <input id="j-file" type="file" accept=".csv,text/csv" hidden>
    </div>
    <div class="entries">${entries}</div>`;
}

const CSV_HEAD = ["Дата", "Операция", "USDT", "Курс", "Комиссия, %", "Банк", "Результат", "Заметка", "Расчётный результат"];
function journalCsv() {
  // апостроф не даёт Excel выполнить текст как формулу
  const q = s => { s = String(s || ""); if (/^[=+\-@']/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const d = n => n === null || n === undefined ? "" : String(n).replace(".", ",");
  const calc = journalCalc(progress.journal);
  return [CSV_HEAD.map(h => '"' + h + '"').join(";")].concat(progress.journal.map(e =>
    [e.date, e.side, d(e.usdt), d(e.price), d(e.fee || 0), q(e.bank), d(manualResult(e)), q(e.note), d(calc.rows.get(e).auto)].join(";"))).join("\r\n");
}
function downloadCsv() {
  const url = URL.createObjectURL(new Blob(["﻿" + journalCsv()], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = "p2p-journal-" + todayStr() + ".csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function parseCsv(text) {
  text = text.replace(/^﻿/, "");
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ";") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ""));
}
// отсекает и неверный формат, и несуществующие даты вроде 2026-02-30
function isDate(s) {
  const d = new Date(s + "T00:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(d) && d.toISOString().slice(0, 10) === s;
}
function importCsv(text) {
  const rows = parseCsv(text), head = (rows.shift() || []).map(h => h.trim());
  if (!["Дата", "Операция", "USDT", "Курс"].every(h => head.includes(h))) return "Это не похоже на CSV журнала: нет нужных столбцов.";
  const key = e => JSON.stringify([e.date, e.side, e.usdt, e.price, e.fee || 0, e.bank || "", manualResult(e), e.note || ""]);
  const have = new Map();
  progress.journal.forEach(e => have.set(key(e), (have.get(key(e)) || 0) + 1));
  let added = 0, dup = 0, bad = 0;
  rows.forEach(r => {
    const g = h => (r[head.indexOf(h)] || "").trim();
    const txt = h => g(h).replace(/^'(?=[=+\-@'])/, "");
    const ru = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(g("Дата"));
    const date = ru ? `${ru[3]}-${ru[2]}-${ru[1]}` : g("Дата");
    const usdt = parseNum(g("USDT")), price = parseNum(g("Курс")), side = g("Операция");
    const fee = g("Комиссия, %") === "" ? 0 : parseNum(g("Комиссия, %"));
    const result = g("Результат") === "" ? null : parseNum(g("Результат"));
    if (!isDate(date) || !["Покупка", "Продажа"].includes(side) || !(usdt > 0) || !(price > 0) || !(fee >= 0 && fee < 100) || Number.isNaN(result)) { bad++; return; }
    const e = { id: newId(), date, side, usdt, price, fee, bank: txt("Банк"), result, note: txt("Заметка") };
    if (have.get(key(e)) > 0) { have.set(key(e), have.get(key(e)) - 1); dup++; return; }
    progress.journal.push(e); added++;
  });
  saveProgress();
  return `Загружено: ${added}. Уже были: ${dup}. Пропущено с ошибками: ${bad}.`;
}
function importFile(file) {
  if (!file) return;
  file.arrayBuffer().then(buf => {
    let text;
    // Excel часто пересохраняет CSV в Windows-1251
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder("windows-1251").decode(buf); }
    state.jmsg = importCsv(text); render();
  }).catch(() => { state.jmsg = "Не удалось прочитать файл."; render(); });
}
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function addEntry() {
  const g = id => document.getElementById(id).value.trim();
  const fail = msg => { state.jmsg = msg; document.getElementById("j-msg").textContent = msg; };
  const usdt = parseNum(g("j-usdt")), price = parseNum(g("j-price"));
  const fee = g("j-fee") === "" ? 0 : parseNum(g("j-fee"));
  const result = g("j-res") === "" ? null : parseNum(g("j-res"));
  if (!(usdt > 0) || !(price > 0)) return fail("Введите сумму и курс больше нуля.");
  if (!(fee >= 0 && fee < 100)) return fail("Комиссия должна быть числом от 0 до 100.");
  if (Number.isNaN(result)) return fail("Результат должен быть числом. Можно оставить поле пустым.");
  progress.journal.push({ id: newId(), date: g("j-date") || todayStr(), side: g("j-side"), usdt, price, fee, bank: g("j-bank"), result, note: g("j-note") });
  saveProgress();
  state.jmsg = "Запись добавлена.";
  app.innerHTML = ""; // запись сохранена, форма должна очиститься
  render();
}

/* ---------------- Отрисовка и события ---------------- */
function render() {
  setNav();
  // не теряем набранную, но ещё не добавленную запись журнала при перерисовке
  const draft = [...app.querySelectorAll(".form-grid [id]")].map(el => [el.id, el.value]);
  app.innerHTML = { home: viewHome, lesson: viewLesson, glossary: viewGlossary, calc: viewCalc, journal: viewJournal, exam: viewExam, trainer: viewTrainer, look: viewLook }[state.view]();
  draft.forEach(([id, value]) => { const el = document.getElementById(id); if (el) el.value = value; });
  if (state.view === "calc") updateCalc();
}

function currentSource() { return state.view === "exam" ? EXAM : LESSONS[state.m]; }
function finishQuiz() {
  const src = currentSource(), q = state.quiz, total = src.quiz.length;
  const passed = q.score >= Math.ceil(total * (src.ratio || PASS_RATIO));
  q.done = true;
  const key = state.view === "exam" ? "exam" : null;
  const prev = key ? progress.exam : progress.mods[state.m];
  const rec = {
    score: prev ? Math.max(prev.score, q.score) : q.score,
    total,
    passed: !!(passed || (prev && prev.passed))
  };
  if (key) progress.exam = rec; else progress.mods[state.m] = rec;
  if (!key && passed) progress.pos[state.m] = 0;
  saveProgress();
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function shuffleOptions() { state.quiz.order = shuffle(currentSource().quiz[state.quiz.i][1].map((_, j) => j)); }
function startQuiz() { state.quiz = { i: 0, score: 0, answered: null, done: false, wrong: [] }; shuffleOptions(); render(); window.scrollTo(0, 0); }

app.addEventListener("click", e => {
  const t = e.target.closest("[data-act]");
  if (!t || t.disabled) return;
  const src = currentSource();
  switch (t.dataset.act) {
    case "open": go("lesson-" + t.dataset.m); break;
    case "home": go("home"); break;
    case "exam": go("exam"); break;
    case "tocalc": go("calc"); break;
    case "next": setPage(state.p + 1); render(); window.scrollTo(0, 0); break;
    case "prev": setPage(state.p - 1); render(); window.scrollTo(0, 0); break;
    case "reread": state.quiz = null; setPage(0); render(); window.scrollTo(0, 0); break;
    case "startquiz": case "startexam": startQuiz(); break;
    case "answer": {
      const j = +t.dataset.j;
      state.quiz.answered = j;
      if (j === src.quiz[state.quiz.i][2]) state.quiz.score++; else state.quiz.wrong.push({ i: state.quiz.i, j });
      render(); break;
    }
    case "nextq": {
      const q = state.quiz;
      if (q.i < src.quiz.length - 1) { q.i++; q.answered = null; shuffleOptions(); } else finishQuiz();
      render(); window.scrollTo(0, 0); break;
    }
    case "nextmodule": go("lesson-" + (state.m + 1)); break;
    case "reset": state.confirm = "reset"; render(); break;
    case "reset-no": state.confirm = null; render(); break;
    case "style": setLook("style", t.dataset.v); break;
    case "mode": setLook("mode", t.dataset.v); break;
    case "reset-yes":
      progress = { mods: {}, tasks: {}, journal: [], pos: {} }; saveProgress(); state.confirm = null; render(); break;
    case "jadd": addEntry(); break;
    case "del": state.confirm = "del-" + t.dataset.id; render(); break;
    case "del-yes":
      progress.journal = progress.journal.filter(x => x.id !== t.dataset.id); saveProgress(); state.confirm = null; render(); break;
    case "csv": downloadCsv(); break;
    case "import": document.getElementById("j-file").click(); break;
    case "tstart": startTrainer(); break;
    case "tanswer": answerTrainer(t.dataset.release === "1"); break;
    case "tnext": nextTrainer(); break;
  }
});

app.addEventListener("change", e => {
  if (e.target.id === "j-file") { importFile(e.target.files[0]); return; }
  if (e.target.dataset && e.target.dataset.task !== undefined) {
    const i = +e.target.dataset.task, m = state.m;
    const arr = progress.tasks[m] || (progress.tasks[m] = []);
    arr[i] = e.target.checked;
    e.target.closest(".task").classList.toggle("done", e.target.checked);
    saveProgress();
  }
});

app.addEventListener("input", e => {
  if (e.target.id === "gsearch") {
    state.filter = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const el = document.getElementById("gsearch");
    el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) {}
  } else if (e.target.closest(".calc-grid")) updateCalc();
});

/* ---------------- Тренажёр сделки ---------------- */
// release: true — крипту можно отпускать
const CASES = [
  { chat: "Оплатил, вот чек. Отпускай быстрее, очень спешу!", bank: "Поступлений нет", from: "—", release: false, why: "Чек и спешка ничего не доказывают. Пока денег нет в вашем банке, крипту не отпускают." },
  { chat: "Перевёл всю сумму, проверьте.", bank: "Зачислено 9 500 ₽ из 9 500 ₽", from: "Совпадает с именем в ордере", release: true, why: "Деньги зачислены, сумма точная, отправитель совпадает с покупателем." },
  { chat: "Платил с карты жены, это нормально.", bank: "Зачислено 9 500 ₽ из 9 500 ₽", from: "Другой человек", release: false, why: "Платёж третьего лица. Крипту не отпускать, открыть апелляцию, возврат делать через банк по согласованию с поддержкой." },
  { chat: "Деньги ушли, придут через пару минут. Отпускай.", bank: "Перевод «в обработке»", from: "Совпадает с именем в ордере", release: false, why: "«В обработке» не значит «зачислено»." },
  { chat: "Оплатил.", bank: "Зачислено 950 ₽ из 9 500 ₽", from: "Совпадает с именем в ордере", release: false, why: "Сумма меньше нужной. Всегда сверяйте все цифры." },
  { chat: "Вам пришло SMS о зачислении, посмотрите.", bank: "В приложении банка поступлений нет, SMS с незнакомого номера", from: "—", release: false, why: "SMS и письма подделывают. Проверяйте только в приложении банка." },
  { chat: "Служба поддержки: оплата подтверждена, отпустите актив. Пишем вам в Telegram.", bank: "Поступлений нет", from: "—", release: false, why: "Настоящая поддержка не просит отпускать крипту без денег и не пишет со стороны." },
  { chat: "Всё отправил, жду.", bank: "Зачислено 47 500 ₽ из 47 500 ₽", from: "Совпадает с именем в ордере", release: true, why: "Все три проверки пройдены: деньги, сумма и отправитель." },
  { chat: "Отправил, у меня мало времени, проверьте побыстрее.", bank: "Зачислено 19 000 ₽ из 19 000 ₽", from: "Совпадает с именем в ордере", release: true, why: "Спешка сама по себе не причина отказа. Деньги, сумма и отправитель проверены." },
  { chat: "Готово. Это мой первый ордер, подскажите, всё ли дошло.", bank: "Зачислено 4 750 ₽ из 4 750 ₽", from: "Совпадает с именем в ордере", release: true, why: "Все три проверки пройдены." },
  { chat: "Скинул с другого своего банка.", bank: "Зачислено 14 250 ₽ из 14 250 ₽", from: "Совпадает с именем в ордере", release: true, why: "Важно, что счёт принадлежит покупателю, деньги зачислены и сумма точная." },
];
function startTrainer() { state.trainer = { order: shuffle(CASES.map((_, i) => i)), i: 0, score: 0, answer: null }; render(); window.scrollTo(0, 0); }
function answerTrainer(release) {
  const t = state.trainer;
  if (t.answer !== null) return;
  t.answer = release;
  if (release === CASES[t.order[t.i]].release) t.score++;
  render();
}
function nextTrainer() {
  const t = state.trainer;
  t.i++; t.answer = null;
  if (t.i === CASES.length) { progress.trainer = Math.max(progress.trainer || 0, t.score); saveProgress(); }
  render(); window.scrollTo(0, 0);
}
function viewTrainer() {
  const t = state.trainer;
  const head = `<section class="stackv"><h1>Тренажёр сделки</h1><p class="lead">Вы продаёте USDT, покупатель нажал «Оплачено». Решите: отпускать крипту или нет.</p></section>`;
  if (!t) return head + `<div class="card">${progress.trainer !== undefined ? `<p>Лучший результат: <b>${progress.trainer} из ${CASES.length}</b></p>` : ""}<button class="btn primary big-btn" data-act="tstart">Начать: ${CASES.length} ситуаций</button></div>`;
  if (t.i === CASES.length) return head + `<div class="card"><div class="score">${t.score} / ${CASES.length}</div><p>${t.score === CASES.length ? "Без ошибок." : "Одна ошибка в реальной сделке может стоить всей суммы. Пройдите ещё раз."}</p><button class="btn primary big-btn" data-act="tstart">Ещё раз</button></div>`;
  const c = CASES[t.order[t.i]], done = t.answer !== null, ok = done && t.answer === c.release;
  return head + `<div class="card">
    <div class="crumb"><span>Ситуация ${t.i + 1} из ${CASES.length}</span><span>Верно: ${t.score}</span></div>
    <div class="mock">
      <div class="bubble"><small>Сообщение в чате</small>${esc(c.chat)}</div>
      <div class="mock-row"><span>Ваш банк</span><b>${esc(c.bank)}</b></div>
      <div class="mock-row"><span>Отправитель</span><b>${esc(c.from)}</b></div>
    </div>
    ${done ? `<p class="verdict ${ok ? "good" : "bad"}">${ok ? "Верно." : "Неверно."} ${c.release ? "Можно отпускать." : "Не отпускать."}</p><p>${esc(c.why)}</p><button class="btn primary big-btn" data-act="tnext">${t.i < CASES.length - 1 ? "Дальше →" : "Результат"}</button>`
      : `<div class="two"><button class="btn" data-act="tanswer" data-release="1">Отпустить</button><button class="btn" data-act="tanswer" data-release="0">Не отпускать</button></div>`}
  </div>`;
}

/* ---------------- Оформление ---------------- */
function viewLook() {
  const pick = (act, list, cur) => list.map(([v, name, hint]) => `<button class="opt ${v === cur ? "sel" : ""}" data-act="${act}" data-v="${v}" aria-pressed="${v === cur}"><b>${name}</b>${hint ? `<small>${hint}</small>` : ""}</button>`).join("");
  return `<section class="stackv"><h1>Внешний вид</h1><p class="lead">Выбор сохраняется в этом браузере.</p></section>
    <div class="card"><h2>Стиль</h2><div class="opts">${pick("style", LOOK.styles, LOOK.get("style"))}</div></div>
    <div class="card"><h2>Яркость</h2><div class="opts">${pick("mode", LOOK.modes, LOOK.get("mode"))}</div></div>`;
}
function setLook(k, v) { LOOK.set(k, v); render(); }

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

route();
