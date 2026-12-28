// Сообщение для Telegram из выбранных карточек
const TELEGRAM = 'https://t.me/abs_qw';
const EMAIL = 'codebyvolodymyr@gmail.com';
const send = document.querySelector('#send');
const mail = document.querySelector('#mail');
const preview = document.querySelector('#message');
const home = document.querySelector('#home');
const order = document.querySelector('.order');
const orderHome = order.parentElement;
const views = Object.fromEntries([...document.querySelectorAll('.view')].map((view) => [view.dataset.key, view]));
const card = (key) => document.querySelector(`.pick[data-key="${key}"]`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const homeTitle = document.title;
let current = null; // какая страница услуги открыта
let homeScroll = 0;

function updateMessage() {
  const chosen = [];
  for (const [key, view] of Object.entries(views)) {
    const tasks = [...view.querySelectorAll('input:checked')].map((task) => task.value);
    const count = card(key).querySelector('.pick__count');
    count.hidden = !tasks.length;
    count.textContent = `Обрано: ${tasks.length}`;
    if (tasks.length) chosen.push(`${view.dataset.name} (${tasks.join(', ')})`);
    else if (key === current) chosen.push(view.dataset.name);
  }
  const text = chosen.length
    ? `Вітаю, Володимире! Цікавить: ${chosen.join('; ')}.`
    : 'Вітаю, Володимире! Допоможіть визначитися, що потрібно моєму бізнесу.';
  preview.textContent = text;
  send.href = `${TELEGRAM}?text=${encodeURIComponent(text)}`;
  mail.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Замовлення із сайту')}&body=${encodeURIComponent(text)}`;
}
document.querySelectorAll('.option input').forEach((input) => input.addEventListener('change', updateMessage));

// Показать страницу услуги (key) или главную (null). anchor: к какому разделу прокрутить
function render(key, anchor) {
  if (!current && key) homeScroll = scrollY;
  current = key;
  home.hidden = Boolean(key);
  for (const [name, view] of Object.entries(views)) view.hidden = name !== key;
  // Блок с сообщением один на весь сайт, он переезжает на открытую страницу
  if (key) views[key].querySelector('.view__order').append(order);
  else orderHome.append(order);
  document.title = key ? `${views[key].querySelector('h2').textContent} | Володимир` : homeTitle;
  updateMessage();
  const target = anchor && document.getElementById(anchor);
  if (target) target.scrollIntoView({ behavior: 'instant' });
  else scrollTo({ top: key ? 0 : homeScroll, behavior: 'instant' });
}

// Картинка карточки плавно превращается в картинку страницы
function open(key, anchor) {
  const previous = current;
  const focus = () => {
    const place = key ? views[key].querySelector('h2') : previous && !anchor && card(previous);
    if (place) place.focus({ preventScroll: true });
  };
  if (!document.startViewTransition || calm.matches) { render(key, anchor); focus(); return; }
  const image = (name) => (name ? views[name].querySelector('.view__image') : card(key || previous).querySelector('img'));
  const from = image(previous);
  const to = image(key);
  const pair = !(previous && key) && !anchor;
  if (pair) from.style.viewTransitionName = 'service';
  const move = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    render(key, anchor);
    if (pair) to.style.viewTransitionName = 'service';
  });
  move.updateCallbackDone.then(focus);
  move.finished.finally(() => { to.style.viewTransitionName = ''; });
}

function remember(state, hash) {
  try { history.pushState(state, '', hash); } catch { /* адрес не меняется, страницы всё равно работают */ }
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const id = link.hash.slice(1);
  if (views[id]) {
    event.preventDefault();
    remember({ fromHome: !current }, `#${id}`);
    open(id);
  } else if (current) {
    event.preventDefault();
    if (id === 'contact') { order.scrollIntoView(); return; }
    if ('back' in link.dataset) {
      if (history.state?.fromHome) { history.back(); return; }
      remember(null, '#services');
      open(null, 'services');
      return;
    }
    remember(null, `#${id}`);
    open(null, id);
  }
});
try { history.scrollRestoration = 'manual'; } catch { /* прокруткой займётся браузер */ }
addEventListener('popstate', () => {
  const id = location.hash.slice(1);
  const key = views[id] ? id : null;
  if (key !== current) open(key);
});
render(views[location.hash.slice(1)] ? location.hash.slice(1) : null, current ? null : location.hash.slice(1));

// Копирование ника
const copy = document.querySelector('#copy');
const status = document.querySelector('#copy-status');
let timer;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('@abs_qw');
    status.textContent = 'Нік скопійовано';
  } catch {
    status.textContent = 'Не вдалося скопіювати. Знайдіть у Telegram: @abs_qw';
  }
  clearTimeout(timer);
  timer = setTimeout(() => { status.textContent = ''; }, 4000);
});

// Местное время в Николаеве, внизу страницы
const clock = document.querySelector('#clock');
const localTime = document.querySelector('#local-time');
try {
  const format = new Intl.DateTimeFormat('uk-UA', {
    timeZone: 'Europe/Kiev', hour: '2-digit', minute: '2-digit', timeZoneName: 'shortOffset',
  });
  const tick = () => { localTime.textContent = format.format(new Date()); };
  tick();
  setInterval(tick, 1000);
  clock.hidden = false;
} catch { /* старый браузер: часы остаются скрытыми */ }
