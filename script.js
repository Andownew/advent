/* ============================================================
   Настройки календаря
   ============================================================ */

const CONFIG = {
  // Первый день. Дальше по одному дню.
  start: { year: 2027, month: 0, day: 1 }, // 0 = январь
  // Время открытия (местное время устройства).
  hour: 0,
  minute: 0,
  // ?preview в адресе — открыть всё сразу (для проверки).
  preview: new URLSearchParams(location.search).has('preview'),
  storageKey: 'advent-2027-opened',
  introKey: 'advent-2027-intro',
};

// Подарки по дням. theme — название дня (видно до открытия),
// title — сам подарок (видно после), text — подпись внутри карточки.
const GIFTS = [
  {
    theme: 'Сладкое начало',
    icon: '🍭',
    title: 'Сладкий подарок',
    text: 'Немного вкусного без повода. Хотя повод есть — ты.',
  },
  {
    theme: 'Уютный день',
    icon: '🩴',
    title: 'Домашние тапочки',
    text: 'Тепло для ног, которое ждёт тебя у порога.',
  },
  {
    theme: 'Особенный аромат',
    icon: '🌸',
    title: 'Духи',
    text: 'Новый запах для тебя. Пусть каждый вдох напоминает: тебя любят.',
  },
  {
    theme: 'Маленькая сладость',
    icon: '🍬',
    title: 'Конфеты с марципаном',
    text: 'Конфеты с марципаном. Редкое угощение для редкой девушки.',
  },
  {
    theme: 'Красота в деталях',
    icon: '🪞',
    title: 'Настольное зеркало',
    text: 'Маленькое зеркало на стол. Чтобы ты чаще видела то, что вижу я: ты очень красивая.',
  },
  {
    theme: 'Секретный сюрприз',
    icon: '🍫',
    title: 'Много шоколада',
    text: 'Просто много шоколада. На одной плитке не остановишься.',
  },
  {
    // СЕДЬМОЙ ПОДАРОК — замени theme / icon / title / text, когда придумаешь.
    theme: 'Финальное чудо',
    icon: '💎',
    title: 'Алмазная мозаика',
    text: 'Алмазная мозаика. Тихий вечер и немного блеска — для твоих золотых рук.',
    final: true,
  },
];

// Финальное письмо для принцесски. Меняй текст как хочешь.
// \n — перенос строки.
const LETTER = {
  title: 'Ты открыла всё 💖',
  text: 'Принцесска, вот и всё: семь дней, семь подарков — и каждый про тебя.\nСпасибо, что ты есть. Ты — лучший подарок, который у меня был.',
  sign: 'С любовью ❤',
};

// Всплывающие фразы после открытия подарка (по дням).
const TOASTS = [
  'Подарок твой ✨',
  'Ещё один день — ещё один сюрприз',
  'Пусть этот аромат станет твоим',
  'Маленькая сладость — большая забота',
  'Красота в деталях — это про тебя',
  'Шоколада много не бывает',
];

/* ============================================================
   Логика
   ============================================================ */

const grid = document.getElementById('grid');
const statusEl = document.getElementById('status');
const footNote = document.getElementById('foot-note');

const msPerDay = 24 * 60 * 60 * 1000;
const nodes = [];
const dots = [];

// Метка времени открытия дня i (0..6)
function unlockAt(i) {
  return new Date(
    CONFIG.start.year,
    CONFIG.start.month,
    CONFIG.start.day + i,
    CONFIG.hour,
    CONFIG.minute,
    0,
    0
  ).getTime();
}

function loadOpened() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((n) => Number.isInteger(n)) : []);
  } catch {
    return new Set();
  }
}

const opened = loadOpened();

function saveOpened() {
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify([...opened]));
  } catch {
    /* приватный режим — просто не запоминаем */
  }
}

function plural(n, one, few, many) {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
}

function leftText(ms) {
  if (ms <= 0) return 'уже открыто';
  const total = Math.floor(ms / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (d > 0) return `${d} ${plural(d, 'день', 'дня', 'дней')} ${h} ч`;
  if (h > 0) return `${h} ч ${m} мин`;
  if (m > 0) return `${m} мин ${s} с`;
  return `${s} с`;
}

const inText = (ms) => `через ${leftText(ms)}`;

function buildCards() {
  GIFTS.forEach((gift, i) => {
    const card = document.createElement('article');
    card.className = 'card locked' + (gift.final ? ' final' : '');
    card.style.setProperty('--i', i);
    card.setAttribute('aria-label', `День ${i + 1}`);

    card.innerHTML = `
      <div class="card-inner">
        <div class="face front">
          <span class="day">День ${i + 1}</span>
          <span class="icon">${gift.icon}</span>
          <span class="hint">${gift.theme}</span>
          <span class="lock">🔒</span>
          <span class="timer">—</span>
          <span class="cta">Нажимай</span>
          <span class="today-badge">Сегодня</span>
          <span class="nudge">Ещё чуть-чуть…</span>
        </div>
        <div class="face back">
          <span class="day">День ${i + 1} · ${gift.theme}${gift.final ? ' · финал' : ''}</span>
          <span class="icon">${gift.icon}</span>
          <h3 class="title">${gift.title}</h3>
          <p class="text">${gift.text}</p>
        </div>
      </div>
    `;

    card.addEventListener('click', () => openCard(i));

    grid.appendChild(card);
    nodes.push({
      el: card,
      timer: card.querySelector('.timer'),
    });
  });
}

function openCard(i) {
  const node = nodes[i];
  if (!node) return;

  const unlocked = CONFIG.preview || Date.now() >= unlockAt(i);
  if (!unlocked) {
    nudgeCard(i);
    return;
  }
  if (opened.has(i)) return;

  opened.add(i);
  if (!CONFIG.preview) saveOpened();
  node.el.classList.remove('locked', 'ready', 'today');
  node.el.classList.add('open');
  node.el.setAttribute('aria-expanded', 'true');
  tick();

  if (i === GIFTS.length - 1) {
    // финальный подарок: конфетти и письмо
    startParty();
    setTimeout(showFinale, 750);
  } else if (TOASTS[i]) {
    showToast(TOASTS[i]);
  }

  if (opened.size === GIFTS.length) {
    footNote.textContent = 'Все подарки открыты. Спасибо, что ты есть 🎄';
  }
}

// Тряска закрытой карточки + подсказка
function nudgeCard(i) {
  const node = nodes[i];
  if (!node) return;

  const t = unlockAt(i);
  const nextDay = new Date(t);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const isTomorrow =
    nextDay.getFullYear() === tomorrow.getFullYear() &&
    nextDay.getMonth() === tomorrow.getMonth() &&
    nextDay.getDate() === tomorrow.getDate();

  const nudge = node.el.querySelector('.nudge');
  if (nudge) nudge.textContent = isTomorrow ? 'Завтра в полночь' : 'Ещё чуть-чуть…';

  node.el.classList.remove('shake', 'nudged');
  // перезапуск анимации
  void node.el.offsetWidth;
  node.el.classList.add('shake', 'nudged');
  clearTimeout(node.nudgeTimer);
  node.nudgeTimer = setTimeout(() => node.el.classList.remove('shake', 'nudged'), 1600);
}

function tick() {
  const now = Date.now();
  let nextMs = Infinity;

  // какой день идёт сегодня (0..6) или -1
  let todayIndex = -1;
  for (let i = 0; i < GIFTS.length; i++) {
    if (now >= unlockAt(i)) todayIndex = i;
  }
  if (todayIndex >= 0) {
    const dayEnd = todayIndex + 1 < GIFTS.length
      ? unlockAt(todayIndex + 1)
      : unlockAt(todayIndex) + msPerDay;
    if (now >= dayEnd) todayIndex = -1;
  }

  nodes.forEach((node, i) => {
    const t = unlockAt(i);
    const isOpen = opened.has(i);
    const isUnlocked = CONFIG.preview || now >= t;

    node.el.classList.toggle('locked', !isUnlocked && !isOpen);
    node.el.classList.toggle('ready', isUnlocked && !isOpen);
    node.el.classList.toggle('today', i === todayIndex && !isOpen && isUnlocked);

    if (!isUnlocked) {
      node.timer.textContent = inText(t - now);
      nextMs = Math.min(nextMs, t - now);
    }
  });

  // огоньки прогресса
  dots.forEach((dot, i) => dot.classList.toggle('lit', opened.has(i)));

  // статус сверху
  const first = unlockAt(0);
  if (CONFIG.preview) {
    statusEl.textContent = 'Режим проверки · все подарки открыты';
  } else if (now < first) {
    statusEl.textContent = `До первого подарка: ${leftText(first - now)}`;
  } else if (opened.size >= GIFTS.length) {
    statusEl.textContent = `Открыто ${opened.size} из ${GIFTS.length} · всё твоё ✨`;
  } else {
    const tail = Number.isFinite(nextMs)
      ? ` · следующий ${inText(nextMs)}`
      : '';
    statusEl.textContent = `Открыто ${opened.size} из ${GIFTS.length}${tail}`;
  }
}

/* ============================================================
   Гирлянда
   ============================================================ */

const GARLAND_COLORS = ['#ff4d5e', '#ffd166', '#57e0a0', '#6cc8ff', '#ff8ad1', '#ffa94d'];

function bulbCount() {
  const w = window.innerWidth;
  if (w < 480) return 26;
  if (w < 900) return 34;
  return 44;
}

let garlandCount = 0;

function buildGarland() {
  const host = document.getElementById('garland');
  if (!host) return;

  const colors = GARLAND_COLORS;
  const count = bulbCount();
  garlandCount = count;
  host.innerHTML = '';

  const swags = 4;
  const yOf = (t) => 10 + 34 * Math.abs(Math.sin(t * Math.PI * swags));

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'cord');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');

  let d = '';
  for (let i = 0; i <= 240; i++) {
    const t = i / 240;
    d += (i ? ' L ' : 'M ') + (t * 1000).toFixed(1) + ' ' + yOf(t).toFixed(2);
  }

  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  host.appendChild(svg);

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const bulb = document.createElement('span');
    bulb.className = 'bulb';
    bulb.style.left = (t * 100).toFixed(2) + '%';
    bulb.style.top = yOf(t).toFixed(1) + 'px';
    bulb.style.setProperty('--c', colors[i % colors.length]);
    bulb.style.setProperty('--d', (i * 0.11).toFixed(2) + 's');
    host.appendChild(bulb);
  }
}

// Перестроить гирлянду при смене ширины экрана (телефон / поворот)
let garlandRebuild = 0;
window.addEventListener('resize', () => {
  clearTimeout(garlandRebuild);
  garlandRebuild = setTimeout(() => {
    if (bulbCount() !== garlandCount) buildGarland();
  }, 250);
});

/* ============================================================
   Прогресс, тост, конфетти, финальное письмо, конверт
   ============================================================ */

function buildProgress() {
  const host = document.getElementById('progress');
  if (!host) return;
  GIFTS.forEach((g, i) => {
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.setProperty('--c', GARLAND_COLORS[i % GARLAND_COLORS.length]);
    host.appendChild(dot);
    dots.push(dot);
  });
}

let toastTimer = 0;
function showToast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function startParty() {
  const canvas = document.getElementById('fx');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ['#d21f3c', '#f0b64d', '#ff8ad1', '#fff3ec', '#ff4d5e', '#57e0a0'];
  const parts = [];
  for (let i = 0; i < 150; i++) {
    const left = i % 2 === 0;
    parts.push({
      x: W * (left ? 0.1 : 0.9),
      y: H * 0.88,
      vx: (left ? 1 : -1) * (2 + Math.random() * 5.5),
      vy: -(7 + Math.random() * 8.5),
      g: 0.22 + Math.random() * 0.1,
      size: 9 + Math.random() * 9,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.22,
      color: colors[i % colors.length],
      heart: Math.random() < 0.45,
    });
  }

  const t0 = performance.now();
  function frame(now) {
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.995;
      p.rot += p.vr;
      if (p.y > H + 40) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - t / 3600);
      ctx.fillStyle = p.color;
      if (p.heart) {
        ctx.font = (p.size + 7) + 'px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♥', 0, 0);
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    if (t < 3900) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
}

function initFinale() {
  const box = document.getElementById('finale');
  const btn = document.getElementById('finale-btn');
  if (!box || !btn) return;
  const title = document.getElementById('finale-title');
  const text = document.getElementById('finale-text');
  const sign = document.getElementById('finale-sign');
  if (title) title.textContent = LETTER.title;
  if (text) text.textContent = LETTER.text;
  if (sign) sign.textContent = LETTER.sign;

  btn.addEventListener('click', () => { box.hidden = true; });
  box.addEventListener('click', (e) => { if (e.target === box) box.hidden = true; });
}

function showFinale() {
  const box = document.getElementById('finale');
  if (!box) return;
  box.hidden = false;
  const btn = document.getElementById('finale-btn');
  if (btn) btn.focus({ preventScroll: true });
}

function initIntro() {
  const intro = document.getElementById('intro');
  const env = document.getElementById('envelope');
  if (!intro || !env) return;

  let seen = false;
  try {
    seen = localStorage.getItem(CONFIG.introKey) === '1';
  } catch {
    seen = false;
  }

  // В режиме проверки показываем всегда, в обычном — только один раз.
  if (seen && !CONFIG.preview) return;

  intro.hidden = false;
  document.body.classList.add('intro-open');

  env.addEventListener('click', () => {
    if (intro.classList.contains('opening')) return;
    intro.classList.add('opening');
    if (!CONFIG.preview) {
      try { localStorage.setItem(CONFIG.introKey, '1'); } catch { /* ок */ }
    }
    setTimeout(() => document.body.classList.remove('intro-open'), 900);
    setTimeout(() => { intro.hidden = true; }, 1500);
  }, { once: true });
}

/* ============================================================
   Снег
   ============================================================ */

function startSnow() {
  const canvas = document.getElementById('snow');
  if (!canvas) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let flakes = [];

  const count = () => Math.min(160, Math.round((window.innerWidth * window.innerHeight) / 14000));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = Math.floor(window.innerWidth * dpr);
    h = canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = count();
    while (flakes.length < n) flakes.push(makeFlake(true));
    flakes = flakes.slice(0, n);
  }

  function makeFlake(initial) {
    return {
      x: Math.random() * window.innerWidth,
      y: initial ? Math.random() * window.innerHeight : -10,
      r: 0.7 + Math.random() * 2.1,
      vy: 0.25 + Math.random() * 0.75,
      drift: Math.random() * Math.PI * 2,
      speed: 0.004 + Math.random() * 0.01,
      alpha: 0.25 + Math.random() * 0.55,
    };
  }

  function frame() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const f of flakes) {
      f.drift += f.speed;
      f.y += f.vy;
      f.x += Math.sin(f.drift) * 0.55;
      if (f.y > window.innerHeight + 8) {
        f.y = -8;
        f.x = Math.random() * window.innerWidth;
      }
      if (f.x < -12) f.x = window.innerWidth + 8;
      if (f.x > window.innerWidth + 12) f.x = -8;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  frame();
}

/* ============================================================
   Старт
   ============================================================ */

buildCards();
buildGarland();
buildProgress();
initFinale();
tick();
setInterval(tick, 1000);
startSnow();
initIntro();

// Восстанавливаем открытые карточки без анимации
opened.forEach((i) => {
  const node = nodes[i];
  if (!node) return;
  node.el.classList.remove('locked', 'ready');
  node.el.classList.add('open', 'no-anim');
  node.el.setAttribute('aria-expanded', 'true');
});
setTimeout(() => {
  nodes.forEach((n) => n.el.classList.remove('no-anim'));
}, 50);
