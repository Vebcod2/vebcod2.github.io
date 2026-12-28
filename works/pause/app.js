{
// Номер телефону: впишіть сюди, коли кав'ярня його дасть, наприклад '+380 00 000 00 00'
const PHONE = '';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- перший екран: написи ледь хитаються разом із чашкою ---------- */
if (!still) $('#top').addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  $('#top').style.setProperty('--mx', (e.clientX/innerWidth*2 - 1).toFixed(3));
  $('#top').style.setProperty('--my', (e.clientY/innerHeight*2 - 1).toFixed(3));
});

new IntersectionObserver(([e]) => $('#bar').classList.toggle('on', !e.isIntersecting), {threshold: .15}).observe($('#top'));

/* ---------- меню ---------- */
// p: ціни [мала, велика]; milk / coffee: чи діють добавки; about: орієнтовна ціна
// v: посуд (для гарячих над фото здіймається пара)
const MENU = [
 {c:'Кава', n:'Еспресо', d:'Коротко й міцно', p:[50], coffee:1, v:'small'},
 {c:'Кава', n:'Американо', d:'Еспресо й гаряча вода', p:[50,65], coffee:1, v:'cup'},
 {c:'Кава', n:'Американо з молоком', d:'Американо і трохи молока', p:[55,75], coffee:1, milk:1, v:'cup'},
 {c:'Кава', n:'Капучино', d:'Еспресо, молоко, щільна пінка', p:[60,80], coffee:1, milk:1, v:'cup'},
 {c:'Кава', n:'Лате', d:'Багато молока, тонка пінка', p:[65,85], coffee:1, milk:1, v:'tall'},
 {c:'Кава', n:'Флет', d:'Подвійний еспресо з молоком', p:[70], coffee:1, milk:1, v:'cup'},
 {c:'Кава', n:'Раф', d:'Еспресо, збитий із вершками', p:[80,100], coffee:1, milk:1, v:'tall'},
 {c:'Холодне', n:'Айс-лате', d:'Лід, холодне молоко, еспресо', p:[100], coffee:1, milk:1, v:'glass'},
 {c:'Холодне', n:'Бамбл', d:'Сік і еспресо шарами', p:[110], coffee:1, v:'glass'},
 {c:'Холодне', n:'Еспресо-тонік', d:'Тонік, лід, еспресо зверху', p:[100], coffee:1, v:'glass'},
 {c:'Холодне', n:'Айс-матча', d:'Полуничний шар, молоко, матча', p:[120], about:1, milk:1, v:'glass'},
 {c:'Холодне', n:'Апероль б/а', d:'Гіркий апельсин, без алкоголю', p:[110], v:'wine'},
 {c:'Холодне', n:'Піна колада б/а', d:'Кокос і ананас, без алкоголю', p:[110], v:'wine'},
 {c:'Чай і какао', n:'Шоколад', d:'Густий і гарячий', p:[65,85], milk:1, v:'cup'},
 {c:'Чай і какао', n:'Какао', d:'На молоці, з пінкою', p:[50,70], milk:1, v:'cup'},
 {c:'Чай і какао', n:'Чай у стіку', d:'Швидко й гаряче', p:[45], v:'cup'},
 {c:'Чай і какао', n:'Натуральний чай', d:'Заварний, не з пакетика', p:[60], v:'tall'},
 {c:'Чай і какао', n:'Чайник чаю', d:'Щоб посидіти довше', p:[60,90], v:'pot'},
 {c:'До кави', n:'Афогато', d:'Морозиво з еспресо: пломбір або фісташка', p:[110], v:'bowl'},
 {c:'До кави', n:'Печиво', d:'Під скляним ковпаком на барі', p:[50], v:'cookie'},
 {c:'До кави', n:'Батончик Space Bite', d:'Горіхи й сухофрукти', p:[100], v:'nut'},
 {c:'До кави', n:'Торт із вітрини', d:'Що є сьогодні, підкаже бариста', p:[110], about:1, v:'cake'}
];
// фото: img/0.jpg … img/21.jpg, номер = місце в списку MENU
const HOT = /^(small|cup|tall|pot)$/;
function pic(m, i){
  const steam = HOT.test(m.v) ? '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="steam" d="M43 34q-5-7 0-13t0-13"/><path class="steam" d="M56 34q-5-7 0-13t0-13"/></svg>' : '';
  return `<img src="img/${i}.jpg" alt="" width="500" height="500" loading="lazy">${steam}`;
}
const CATS = ['Усе', ...new Set(MENU.map(m => m.c))];
let cat = 'Усе';
function price(m){
  const oat = $('#oat').checked && m.milk, dec = $('#decaf').checked && m.coffee;
  return m.p.map((v,i) => `<i>${m.about ? '≈' : ''}${v + (oat ? (i ? 30 : 20) : 0) + (dec ? 20 : 0)}</i>`).join('');
}
const pourIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ pour(e.target); pourIO.unobserve(e.target); } }), {threshold: .35});
const pour = card => card.classList.add('pour');
function drawCards(){
  $('#tabs').innerHTML = CATS.map(c => `<button aria-pressed="${c === cat}">${c}</button>`).join('');
  pourIO.disconnect();
  $('#cards').innerHTML = MENU.map((m,i) => cat === 'Усе' || m.c === cat ? `<article class="card" data-i="${i}"><div class="pic">${pic(m,i)}</div><div class="row"><div><h3>${m.n}</h3><p>${m.d}</p></div><span class="chalk">${price(m)}</span></div></article>` : '').join('');
  $$('.card').forEach(c => pourIO.observe(c));
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.textContent; drawCards(); [...$('#tabs').children].find(x => x.textContent === cat).focus(); });
$$('.adds input').forEach(x => x.addEventListener('change', () => $$('.card').forEach(c => {
  const el = c.querySelector('.chalk'), h = price(MENU[c.dataset.i]);
  if (el.innerHTML !== h){ el.innerHTML = h; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
})));
$('#sheetLines').innerHTML = ['Капучино','Лате','Раф','Айс-лате','Апероль б/а'].map(n => { const m = MENU.find(x => x.n === n); return `<span>${n}<span class="chalk">${m.p.map(v => `<i>${v}</i>`).join('')}</span></span>`; }).join('');

/* ---------- перехід: аркуш розгортається на весь екран ---------- */
const mv = $('#mv'), page = $('#page');
let opened = false, busy;
function from(){
  const r = $('#sheet').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (r.bottom < 0 || r.top > H) return 'inset(50% 30% 50% 30%)';
  return `inset(${Math.max(0,r.top)}px ${Math.max(0,W-r.right)}px ${Math.max(0,H-r.bottom)}px ${Math.max(0,r.left)}px)`;
}
function route(){
  const want = location.hash === '#menu';
  if (want === opened) return;
  opened = want; busy?.cancel();
  if (want){
    mv.hidden = false; mv.scrollTop = 0; drawCards();
    document.documentElement.style.overflow = 'hidden'; page.inert = true;
    $('#mvClose').focus({preventScroll: true});
    if (!still) busy = mv.animate([{clipPath: from()}, {clipPath: 'inset(0px 0px 0px 0px)'}], {duration: 620, easing: 'cubic-bezier(.7,0,.15,1)'});
  } else {
    const done = () => { mv.hidden = true; document.documentElement.style.overflow = ''; page.inert = false; };
    if (still) return done();
    busy = mv.animate([{clipPath: 'inset(0px 0px 0px 0px)'}, {clipPath: from()}], {duration: 420, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards'});
    busy.onfinish = () => { done(); busy.cancel(); $('#sheet').focus({preventScroll: true}); };
  }
}
function closeMenu(){ const y = scrollY; location.hash = 'menyu'; scrollTo({top: y, behavior: 'instant'}); }
$('#mvClose').addEventListener('click', closeMenu);
addEventListener('keydown', e => { if (e.key === 'Escape' && opened) closeMenu(); });
addEventListener('hashchange', route);
route();

/* ---------- контакти ---------- */
const hour = +new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Kyiv', hour: '2-digit', hourCycle: 'h23'}).format(new Date());
const isOpen = hour >= 8 && hour < 20;
$('#open').textContent = isOpen ? 'Зараз відчинено' : hour < 8 ? 'Відчинимо о 8:00' : 'Відчинимо завтра о 8:00';
$('#open').classList.toggle('yes', isOpen);
if (PHONE){ const a = document.createElement('a'); a.href = 'tel:' + PHONE.replace(/[^+\d]/g,''); a.textContent = PHONE; $('#phone').replaceWith(a); }
}
