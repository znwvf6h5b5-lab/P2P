/* ---------------- Тренажёр сделки ---------------- */
const TIMER_SECONDS = 30;

// ok: true — действие можно выполнять (отпускать крипту)
const SELLER_CASES = [
  { chat: "Оплатил, вот чек. Отпускай быстрее, очень спешу!", bank: "Поступлений нет", from: "—", ok: false, why: "Чек и спешка ничего не доказывают. Пока денег нет в вашем банке, крипту не отпускают." },
  { chat: "Перевёл всю сумму, проверьте.", bank: "Зачислено 9 500 ₽ из 9 500 ₽", from: "Совпадает с именем в ордере", ok: true, why: "Деньги зачислены, сумма точная, отправитель совпадает с покупателем." },
  { chat: "Платил с карты жены, это нормально.", bank: "Зачислено 9 500 ₽ из 9 500 ₽", from: "Другой человек", ok: false, why: "Платёж третьего лица. Крипту не отпускать, открыть апелляцию, возврат делать через банк по согласованию с поддержкой." },
  { chat: "Деньги ушли, придут через пару минут. Отпускай.", bank: "Перевод «в обработке»", from: "Совпадает с именем в ордере", ok: false, why: "«В обработке» не значит «зачислено»." },
  { chat: "Оплатил.", bank: "Зачислено 950 ₽ из 9 500 ₽", from: "Совпадает с именем в ордере", ok: false, why: "Сумма меньше нужной. Всегда сверяйте все цифры." },
  { chat: "Вам пришло SMS о зачислении, посмотрите.", bank: "В приложении банка поступлений нет, SMS с незнакомого номера", from: "—", ok: false, why: "SMS и письма подделывают. Проверяйте только в приложении банка." },
  { chat: "Служба поддержки: оплата подтверждена, отпустите актив. Пишем вам в Telegram.", bank: "Поступлений нет", from: "—", ok: false, why: "Настоящая поддержка не просит отпускать крипту без денег и не пишет со стороны." },
  { chat: "Всё отправил, жду.", bank: "Зачислено 47 500 ₽ из 47 500 ₽", from: "Совпадает с именем в ордере", ok: true, why: "Все три проверки пройдены: деньги, сумма и отправитель." },
  { chat: "Отправил, у меня мало времени, проверьте побыстрее.", bank: "Зачислено 19 000 ₽ из 19 000 ₽", from: "Совпадает с именем в ордере", ok: true, why: "Спешка сама по себе не причина отказа. Деньги, сумма и отправитель проверены." },
  { chat: "Готово. Это мой первый ордер, подскажите, всё ли дошло.", bank: "Зачислено 4 750 ₽ из 4 750 ₽", from: "Совпадает с именем в ордере", ok: true, why: "Все три проверки пройдены." },
  { chat: "Скинул с другого своего банка.", bank: "Зачислено 14 250 ₽ из 14 250 ₽", from: "Совпадает с именем в ордере", ok: true, why: "Важно, что счёт принадлежит покупателю, деньги зачислены и сумма точная." },
];

const BUYER_CASES = [
  { chat: "Реквизиты в ордере. Жду оплату.", req: "Из ордера", to: "Совпадает с именем продавца", ok: true, why: "Реквизиты взяты из ордера, получатель совпадает с продавцом. Платите точную сумму со своего счёта." },
  { chat: "Та карта не работает, переведите на эту, я скинул номер в чат.", req: "Новые, из сообщения в чате", to: "Другой человек", ok: false, why: "Реквизиты берут только из ордера. Не платите, предложите отменить ордер или обратитесь в поддержку." },
  { chat: "Напишите мне в Telegram, там дам скидку и реквизиты.", req: "Вне биржи", to: "Неизвестно", ok: false, why: "Вне ордера эскроу вас не защищает. Оставайтесь в чате ордера." },
  { chat: "Платите, пожалуйста, одной суммой.", req: "Из ордера", to: "Не совпадает с именем продавца", ok: false, why: "Получатель должен совпадать с продавцом. Не платите, уточните в чате и при необходимости обратитесь в поддержку." },
  { chat: "Сначала нажмите «Оплачено», а переведёте потом, чтобы ордер не закрылся.", req: "Из ордера", to: "Совпадает с именем продавца", ok: false, why: "«Оплачено» нажимают только после реального перевода. По такой просьбе сделку лучше не продолжать." },
  { chat: "Добрый день! Реквизиты в ордере, комментарий к переводу не пишите.", req: "Из ордера", to: "Совпадает с именем продавца", ok: true, why: "Всё сходится. Лишние комментарии к платежу не нужны." },
  { chat: "Я служба безопасности биржи. Пришлите код из приложения, и можно платить.", req: "Из сообщения в чате", to: "Неизвестно", ok: false, why: "Коды 2FA не сообщают никому. Не платите и обратитесь в поддержку через официальный раздел." },
  { chat: "Банк тот же, что в объявлении. Жду.", req: "Из ордера", to: "Совпадает с именем продавца", ok: true, why: "Реквизиты из ордера, имя и банк совпадают." },
];

// Диалоги: каждый ответ ведёт в свою ветку. Узел с end — финал.
const STORIES = [
  { id: "triangle", title: "Треугольник", role: "Вы продаёте USDT на 19 000 ₽", start: "a", nodes: {
    a: { chat: "Оплатил. Проверяйте.", info: "Зачислено 19 000 ₽. Отправитель: другой человек, не ваш покупатель.", options: [["Отпустить: сумма пришла полностью", "lost"], ["Спросить в чате ордера, кто отправил деньги", "b"], ["Сразу вернуть деньги отправителю по его просьбе из мессенджера", "refund"]] },
    b: { chat: "Это мой друг, всё нормально. Отпускайте, а то открою апелляцию!", info: "Имя отправителя по-прежнему не совпадает.", options: [["Уступить, чтобы не портить рейтинг", "lost"], ["Не отпускать и самому открыть апелляцию, приложив выписку", "c"]] },
    c: { chat: "Поддержка в апелляции: пришлите выписку и подтвердите, что возврат ещё не делали.", info: "Тем временем незнакомец пишет в мессенджер и просит срочно вернуть деньги на другую карту.", options: [["Вернуть на карту из сообщения", "refund"], ["Действовать по указаниям поддержки, возврат только через банк тому же отправителю", "win"]] },
    lost: { end: true, good: false, chat: "Крипта ушла. Позже отправитель денег пожаловался в банк: он думал, что платит за товар.", why: "Это схема «треугольник». Не принимайте платежи от третьих лиц: вы можете потерять монеты и получить блокировку счёта." },
    refund: { end: true, good: false, chat: "Вы перевели деньги на карту, которую назвали в мессенджере. Настоящему отправителю они не вернулись.", why: "Возврат делают только через банк тому же отправителю и по согласованию с поддержкой." },
    win: { end: true, good: true, chat: "Апелляция закрыта, монеты остались у вас, возврат оформлен через банк.", why: "Вы не отпустили крипту, остались в чате ордера и действовали через поддержку и банк." },
  } },
  { id: "rush", title: "«Отпускай, время идёт»", role: "Вы продаёте USDT на 9 500 ₽", start: "a", nodes: {
    a: { chat: "Оплатил! Вот чек. Осталось 3 минуты, отпускай!", info: "В приложении банка поступлений нет.", options: [["Отпустить по чеку", "lost"], ["Ответить в чате, что ждёте зачисления, и обновить банк", "b"]] },
    b: { chat: "Банк тормозит. Я пожалуюсь, если не отпустишь прямо сейчас.", info: "Поступлений всё ещё нет, таймер ордера заканчивается.", options: [["Отпустить, чтобы избежать жалобы", "lost"], ["Открыть апелляцию и приложить выписку", "win"]] },
    lost: { end: true, good: false, chat: "Деньги так и не пришли: чек был поддельным.", why: "Крипту отпускают только после зачисления в вашем банке. Угрозы и таймер этого не меняют." },
    win: { end: true, good: true, chat: "Поддержка проверила выписку: перевода не было. Крипта вернулась вам.", why: "Когда ситуация неясна, апелляция безопаснее, чем отпуск монет." },
  } },
  { id: "newcard", title: "Новые реквизиты", role: "Вы покупаете USDT на 14 250 ₽", start: "a", nodes: {
    a: { chat: "Карта из ордера на лимите. Переведите на карту брата, номер ниже.", info: "Получатель по новым реквизитам не совпадает с продавцом.", options: [["Перевести, раз продавец сам просит", "lost"], ["Отказаться платить на другие реквизиты", "b"]] },
    b: { chat: "Тогда нажмите «Оплачено», а переведёте вечером.", info: "Вы ещё ничего не переводили.", options: [["Нажать «Оплачено», чтобы сохранить ордер", "mark"], ["Отменить ордер, пока ничего не оплачено", "win"]] },
    lost: { end: true, good: false, chat: "Продавец пишет, что по ордеру денег не получал, и отказывается отпускать USDT.", why: "Платёж на реквизиты вне ордера очень трудно доказать в споре." },
    mark: { end: true, good: false, chat: "Ордер перешёл в статус «Оплачено», а денег нет. Продавец открывает апелляцию.", why: "Ложная отметка об оплате нарушает правила площадки и грозит ограничениями аккаунта." },
    win: { end: true, good: true, chat: "Ордер отменён, деньги остались у вас.", why: "Платите только по реквизитам из ордера и отмечайте оплату только после перевода." },
  } },
];

const DECKS = {
  seller: { cases: SELLER_CASES, key: "trainer", title: "Вы продаёте", lead: "Покупатель нажал «Оплачено». Отпускать крипту или нет?", yes: "Отпустить", no: "Не отпускать", yesText: "Можно отпускать.", noText: "Не отпускать.", rows: c => [["Ваш банк", c.bank], ["Отправитель", c.from]] },
  buyer: { cases: BUYER_CASES, key: "trainerBuy", title: "Вы покупаете", lead: "Ордер открыт, пора платить. Переводить деньги и продолжать или нет?", yes: "Платить", no: "Не платить", yesText: "Можно платить.", noText: "Не платить.", rows: c => [["Реквизиты", c.req], ["Получатель", c.to]] },
};

let tick = null;
function stopTimer() { clearInterval(tick); tick = null; }
function startTimer() {
  stopTimer();
  const t = state.trainer;
  if (!t || !t.timed) return;
  t.deadline = Date.now() + TIMER_SECONDS * 1000;
  tick = setInterval(() => {
    const left = Math.ceil((t.deadline - Date.now()) / 1000);
    if (state.view !== "trainer" || state.trainer !== t) return stopTimer();
    if (left <= 0) return answerTrainer(null);
    const el = document.getElementById("t-left");
    if (el) el.textContent = left + " с";
  }, 250);
}

function startTrainer(deck) {
  state.trainer = { deck, order: shuffle(DECKS[deck].cases.map((_, i) => i)), i: 0, score: 0, answer: undefined, timed: !!progress.timer };
  startTimer(); render(); window.scrollTo(0, 0);
}
// answer: true / false, null — время вышло
function answerTrainer(answer) {
  const t = state.trainer;
  if (!t || t.answer !== undefined) return;
  // нажатие после истечения срока не засчитывается
  if (t.timed && answer !== null && Date.now() >= t.deadline) answer = null;
  stopTimer();
  t.answer = answer;
  if (answer === DECKS[t.deck].cases[t.order[t.i]].ok) t.score++;
  render();
}
function nextTrainer() {
  const t = state.trainer, deck = DECKS[t.deck];
  t.i++; t.answer = undefined;
  if (t.i === deck.cases.length) { progress[deck.key] = Math.max(progress[deck.key] || 0, t.score); saveProgress(); }
  else startTimer();
  render(); window.scrollTo(0, 0);
}
function startStory(id) {
  stopTimer();
  state.trainer = { story: id, node: STORIES.find(s => s.id === id).start };
  render(); window.scrollTo(0, 0);
}
function chooseStory(next) {
  const t = state.trainer, s = STORIES.find(x => x.id === t.story);
  t.node = next;
  if (s.nodes[next].end) {
    progress.stories = progress.stories || {};
    progress.stories[s.id] = !!(progress.stories[s.id] || s.nodes[next].good);
    saveProgress();
  } else t.order = null;
  render(); window.scrollTo(0, 0);
}
function leaveTrainer() { stopTimer(); state.trainer = null; render(); window.scrollTo(0, 0); }

function viewTrainerMenu() {
  const best = d => progress[d.key] !== undefined ? `Лучший результат: ${progress[d.key]} из ${d.cases.length}` : `${d.cases.length} ситуаций`;
  const done = progress.stories || {};
  return `<section class="stackv"><h1>Тренажёр сделки</h1><p class="lead">Отрабатывайте решения без риска для денег.</p></section>
    <div class="card"><h2>Быстрые решения</h2>
      <label class="task"><input type="checkbox" id="t-timed" ${progress.timer ? "checked" : ""}><span>С таймером: ${TIMER_SECONDS} секунд на решение</span></label>
      <div class="opts">${Object.entries(DECKS).map(([id, d]) => `<button class="opt" data-act="tstart" data-deck="${id}"><b>${d.title}</b><small>${best(d)}</small></button>`).join("")}</div>
    </div>
    <div class="card"><h2>Диалоги с развилками</h2>
      <div class="opts">${STORIES.map(s => `<button class="opt" data-act="sstart" data-id="${s.id}"><b>${esc(s.title)}</b><small>${esc(s.role)}${done[s.id] === undefined ? "" : done[s.id] ? " · пройден" : " · пока без успеха"}</small></button>`).join("")}</div>
    </div>`;
}
function viewStory() {
  const t = state.trainer, s = STORIES.find(x => x.id === t.story), n = s.nodes[t.node];
  const back = `<button class="linkbtn" data-act="tmenu">← Тренажёр</button>`;
  const head = `<section class="stackv"><h1>${esc(s.title)}</h1><p class="lead">${esc(s.role)}.</p></section>`;
  if (n.end) return head + `<div class="card"><div class="crumb">${back}</div>
    <p class="verdict ${n.good ? "good" : "bad"}">${n.good ? "Удачный исход." : "Неудачный исход."}</p><p>${esc(n.chat)}</p><p class="note">${esc(n.why)}</p>
    <button class="btn primary big-btn" data-act="sstart" data-id="${s.id}">Пройти ещё раз</button></div>`;
  t.order = t.order || shuffle(n.options.map((_, i) => i));
  return head + `<div class="card"><div class="crumb">${back}</div>
    <div class="mock"><div class="bubble"><small>Сообщение</small>${esc(n.chat)}</div><p class="note">${esc(n.info)}</p></div>
    <div class="opts">${t.order.map(i => `<button class="opt" data-act="schoose" data-next="${n.options[i][1]}">${esc(n.options[i][0])}</button>`).join("")}</div></div>`;
}
function viewTrainer() {
  const t = state.trainer;
  if (!t) return viewTrainerMenu();
  if (t.story) return viewStory();
  const deck = DECKS[t.deck], total = deck.cases.length;
  const head = `<section class="stackv"><h1>${deck.title}</h1><p class="lead">${deck.lead}</p></section>`;
  const back = `<button class="linkbtn" data-act="tmenu">← Тренажёр</button>`;
  if (t.i === total) return head + `<div class="card"><div class="crumb">${back}</div><div class="score">${t.score} / ${total}</div><p>${t.score === total ? "Без ошибок." : "Одна ошибка в реальной сделке может стоить всей суммы. Пройдите ещё раз."}</p><button class="btn primary big-btn" data-act="tstart" data-deck="${t.deck}">Ещё раз</button></div>`;
  const c = deck.cases[t.order[t.i]], done = t.answer !== undefined, ok = t.answer === c.ok;
  const left = t.timed && !done ? Math.max(0, Math.ceil((t.deadline - Date.now()) / 1000)) : null;
  return head + `<div class="card">
    <div class="crumb">${back}<span>Ситуация ${t.i + 1} из ${total} · верно: ${t.score}</span></div>
    <div class="mock">
      <div class="bubble"><small>Сообщение в чате</small>${esc(c.chat)}</div>
      ${deck.rows(c).map(r => `<div class="mock-row"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join("")}
      ${left === null ? "" : `<div class="mock-row"><span>Осталось</span><b class="mock-timer" id="t-left">${left} с</b></div>`}
    </div>
    ${done ? `<p class="verdict ${ok ? "good" : "bad"}">${t.answer === null ? "Время вышло." : ok ? "Верно." : "Неверно."} ${c.ok ? deck.yesText : deck.noText}</p><p>${esc(c.why)}</p><button class="btn primary big-btn" data-act="tnext">${t.i < total - 1 ? "Дальше →" : "Результат"}</button>`
      : `<div class="two"><button class="btn" data-act="tanswer" data-yes="1">${deck.yes}</button><button class="btn" data-act="tanswer" data-yes="0">${deck.no}</button></div>`}
  </div>`;
}
