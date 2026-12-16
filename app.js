const IDEAS = [
  'Try a new recipe', 'Read 5 books', 'Visit a new city', 'Call an old friend', 'Watch a sunrise',
  'Learn 10 words in a new language', 'Cook for friends', 'Take a solo day out', 'Go a day without my phone',
  'Try a new café', 'Start a tiny hobby', 'Walk 10,000 steps', 'See live music', 'Plant something',
  'Write a thank-you note', 'Declutter one drawer', 'Have a picnic', 'Save for something fun',
  'Go to a museum', 'Sleep before 11 for a week', 'Take a class', 'Volunteer once', 'Print my photos',
  'Say yes to an invite',
];
const SQUARES = 24; // 25 minus the free one in the middle
const LONGEST = 40; // characters in a goal, so squares stay readable
// Every row, column and diagonal on the card.
const LINES = [0, 1, 2, 3, 4].flatMap((a) => [[0, 1, 2, 3, 4].map((b) => a * 5 + b), [0, 1, 2, 3, 4].map((b) => b * 5 + a)])
  .concat([[0, 6, 12, 18, 24], [4, 8, 12, 16, 20]]);
const KEY = 'bingo-2027';

const BALLS = ['#ff5a4e', '#ffb400', '#17b890', '#3a86ff', '#9b5de5'];
const THEMES = {
  party: { bg: '#3d35c8', paper: '#fff6e5', title: '#2a1f6b', ink: '#231a4d', tiles: ['#ffffff', '#ffe3a3'], free: '#ff5a4e', freeInk: '#ffffff' },
  bubblegum: { bg: '#e8437f', paper: '#fff0f5', title: '#8c1c4b', ink: '#55102f', tiles: ['#ffffff', '#ffd3e2'], free: '#7b4dff', freeInk: '#ffffff' },
  midnight: { bg: '#100c2a', paper: '#1d1745', title: '#ffd84d', ink: '#f6f2ff', tiles: ['#2c2463', '#382e7a'], free: '#ffd84d', freeInk: '#1d1745' },
};
const vibe = () => document.querySelector('input[name="theme"]:checked').value;

const goals = document.getElementById('goals');
const limit = document.getElementById('limit');
const count = document.getElementById('count');
const meter = document.getElementById('meter');
const board = document.getElementById('board');
const canvas = document.getElementById('card');
const ctx = canvas.getContext('2d');

const done = new Set(); // keys of stamped goals
let bench = new Set(); // keys of goals sitting out when there are more than fit
let seed = Math.floor(Math.random() * 1e9);
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  goals.value = saved.goals ?? '';
  if (Array.isArray(saved.done)) saved.done.forEach((key) => done.add(key));
  if (Array.isArray(saved.bench)) bench = new Set(saved.bench);
  seed = saved.seed ?? seed;
  if (THEMES[saved.theme]) document.querySelector(`input[value="${saved.theme}"]`).checked = true;
} catch {
  // Saved card is unreadable or storage is blocked: start fresh.
}

// The same seed gives the same layout, so squares stay put while you type.
const shuffled = (list) => {
  let state = seed;
  const random = () => (state = (state * 48271) % 2147483647 || 1) / 2147483647;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const typedGoals = () => goals.value.split('\n').map((line) => line.trim()).filter(Boolean);

// Each goal gets its own key, so two that read the same are stamped separately.
const entries = () => {
  const seen = {};
  return typedGoals().map((text) => {
    seen[text] = (seen[text] ?? 0) + 1;
    return { text, key: `${text}\n${seen[text]}` };
  });
};

// The 25 squares in card order; the free one is null and unused ones are empty.
// Adding goals past 24 leaves the card as it is; Shuffle swaps them in.
const squares = () => {
  // Goals sitting out come back as soon as there is room for them.
  const sitsOut = ({ key }) => bench.has(key);
  const all = entries();
  const items = [...all.filter((goal) => !sitsOut(goal)), ...all.filter(sitsOut)].slice(0, SQUARES);
  while (items.length < SQUARES) items.push('');
  const out = shuffled(items);
  out.splice(12, 0, null);
  return out;
};

const stamped = (goal) => goal === null || (goal !== '' && done.has(goal.key));
const bingos = (items) => LINES.filter((line) => line.every((i) => stamped(items[i]))).length;

// Breaks text into lines no wider than `width`, splitting words only if they must be.
const wrap = (text, width) => {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (line && ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
};

// Centers text in a square, shrinking it until it fits.
const write = (text, x, y, size) => {
  const room = size - 22;
  let font = 34;
  let lines = [];
  for (; font >= 18; font -= 2) {
    ctx.font = `800 ${font}px 'Nunito', system-ui, sans-serif`;
    lines = wrap(text, room);
    // Shrink rather than break a word in two.
    const whole = text.split(/\s+/).every((word) => ctx.measureText(word).width <= room);
    if (whole && lines.length * font * 1.2 <= room) break;
  }
  font = Math.max(font, 18);
  const most = Math.floor(room / (font * 1.2));
  if (lines.length > most) {
    lines = lines.slice(0, most);
    lines[most - 1] = `${lines[most - 1].slice(0, -1)}…`;
  }
  const top = y + size / 2 - ((lines.length - 1) * font * 1.2) / 2;
  lines.forEach((line, i) => ctx.fillText(line, x + size / 2, top + i * font * 1.2));
};

const box = (x, y, w, h, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

const circle = (x, y, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const star = (x, y, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const reach = i % 2 ? r * 0.55 : r;
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  ctx.fill();
};

const draw = () => {
  const theme = THEMES[vibe()];
  const size = 184;
  const gap = 12;
  const left = (canvas.width - size * 5 - gap * 4) / 2;
  const top = 304;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  box(0, 0, canvas.width, canvas.height, 0, theme.bg);

  // Confetti around the edges; the paper covers the rest.
  for (let i = 0; i < 160; i++) {
    ctx.save();
    ctx.translate((i * 397) % canvas.width, (i * 271) % canvas.height);
    ctx.rotate(i);
    box(-9, -4, 18, 8, 3, BALLS[i % BALLS.length]);
    ctx.restore();
  }
  box(24, 24, canvas.width - 48, canvas.height - 48, 44, theme.paper);

  ctx.fillStyle = theme.title;
  ctx.font = "112px 'Lilita One', system-ui, sans-serif";
  ctx.fillText('MY 2027', canvas.width / 2, 114);

  [...'BINGO'].forEach((letter, i) => {
    const x = left + i * (size + gap) + size / 2;
    circle(x, 238, 56, BALLS[i]);
    circle(x, 238, 38, '#ffffff');
    ctx.fillStyle = '#231a4d';
    ctx.font = "52px 'Lilita One', system-ui, sans-serif";
    ctx.fillText(letter, x, 241);
  });

  squares().forEach((goal, i) => {
    const x = left + (i % 5) * (size + gap);
    const y = top + Math.floor(i / 5) * (size + gap);

    if (goal === '') {
      // An empty square: a dashed outline waiting for a goal.
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 26);
      ctx.stroke();
      ctx.restore();
      return;
    }

    box(x, y + 6, size, size, 28, 'rgba(20, 10, 60, 0.18)');
    box(x, y, size, size, 28, goal === null ? theme.free : theme.tiles[i % 2]);
    if (goal === null) {
      star(x + size / 2, y + size / 2 - 22, 58, theme.freeInk);
      ctx.fillStyle = theme.freeInk;
      ctx.font = "46px 'Lilita One', system-ui, sans-serif";
      ctx.fillText('FREE', x + size / 2, y + size - 40);
      return;
    }
    ctx.fillStyle = theme.ink;
    write(goal.text, x, y, size);
    if (done.has(goal.key)) {
      // The dabber's ink, see-through so the goal still reads.
      ctx.save();
      ctx.globalAlpha = 0.5;
      circle(x + size / 2, y + size / 2, size * 0.42, theme.free);
      ctx.restore();
      circle(x + size - 30, y + 30, 25, '#17b890');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + size - 42, y + 31);
      ctx.lineTo(x + size - 33, y + 40);
      ctx.lineTo(x + size - 18, y + 21);
      ctx.stroke();
    }
  });

  ctx.fillStyle = theme.title;
  ctx.font = "800 30px 'Nunito', system-ui, sans-serif";
  ctx.fillText('Make yours at bingo.iammei.com', canvas.width / 2, 1308);
};

// Real buttons laid over the drawn squares, for tapping, keyboards and screen readers.
const buttons = Array.from({ length: 25 }, (_, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.style.left = `${((56 + (i % 5) * 196) / 1080) * 100}%`;
  button.style.top = `${((304 + Math.floor(i / 5) * 196) / 1350) * 100}%`;
  button.addEventListener('click', () => stamp(i));
  document.getElementById('squares').append(button);
  return button;
});

const describe = () =>
  squares().forEach((goal, i) => {
    const button = buttons[i];
    button.disabled = goal === null;
    button.setAttribute('aria-label', goal === null ? 'Free square' : goal ? goal.text : 'Empty square, add a goal');
    if (goal) button.setAttribute('aria-pressed', done.has(goal.key));
    else button.removeAttribute('aria-pressed');
  });

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ goals: goals.value, done: [...done], bench: [...bench], seed, theme: vibe() }));
  } catch {
    // Storage is blocked: the card still works, it just isn't remembered.
  }
};

const paint = () => {
  draw();
  mini.getContext('2d').drawImage(canvas, 0, 0, mini.width, mini.height);
  describe();
};

// Fixing a typo keeps that goal's stamp: when one line changed, carry it over.
let previous = entries();
const carryOver = () => {
  const now = entries();
  const changed = now.filter((goal, i) => goal.text !== previous[i]?.text);
  if (now.length === previous.length && changed.length === 1) {
    const old = previous[now.indexOf(changed[0])].key;
    [done, bench].forEach((set) => set.delete(old) && set.add(changed[0].key));
  }
  previous = now;
  // A deleted goal takes its stamp with it, so a new one never arrives stamped.
  const keys = new Set(now.map(({ key }) => key));
  done.forEach((key) => keys.has(key) || done.delete(key));
};

const update = () => {
  carryOver();
  const total = typedGoals().length;
  const finished = entries().filter(({ key }) => done.has(key)).length;
  // Shuffling stamped squares could line up a bingo nobody earned.
  const isLocked = squares().some((goal) => goal && done.has(goal.key));
  shuffle.disabled = isLocked;
  locked.hidden = !isLocked;
  count.textContent =
    total > SQUARES
      ? `${total} goals. ${SQUARES} fit, so Shuffle to swap them.`
      : `${total} of ${SQUARES} goals${finished ? `, ${finished} done` : ''}`;
  meter.style.width = `${Math.min(total / SQUARES, 1) * 100}%`;
  document.body.dataset.theme = vibe();
  suggest();
  paint();
  save();
};

const shuffle = document.getElementById('shuffle');
const locked = document.getElementById('locked');
const toast = document.getElementById('toast');
let hiding;

const stamp = (i) => {
  const items = squares();
  const goal = items[i];
  if (!goal) return goals.focus();
  const before = bingos(items);
  if (!done.delete(goal.key)) done.add(goal.key);
  update();
  if (bingos(items) > before) {
    toast.textContent = 'BINGO! 🎉';
    toast.classList.add('show');
    clearTimeout(hiding);
    hiding = setTimeout(() => toast.classList.remove('show'), 2500);
    celebrate(buttons[i]);
  }
};

// Ideas are added one tap at a time, so every goal on the card was chosen.
const chips = document.getElementById('chips');
let page = 0;

const unused = () => {
  const taken = typedGoals();
  return IDEAS.filter((idea) => !taken.includes(idea));
};

const add = (ideas) => {
  goals.value = [...typedGoals(), ...ideas].join('\n');
  update();
};

const suggest = () => {
  const spare = unused();
  const room = typedGoals().length < SQUARES;
  const start = spare.length ? (page * 4) % spare.length : 0;
  chips.replaceChildren(
    ...[...spare.slice(start), ...spare.slice(0, start)].slice(0, room ? 4 : 0).map((idea) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = `+ ${idea}`;
      chip.addEventListener('click', () => {
        add([idea]);
        // The pressed chip is gone, so hand focus to what is left.
        (chips.firstElementChild ?? document.getElementById('download')).focus({ preventScroll: true });
      });
      return chip;
    }),
  );
  document.querySelector('.ideas').hidden = !room || !spare.length;
};

document.getElementById('more').addEventListener('click', () => {
  page++;
  suggest();
});
document.getElementById('surprise').addEventListener('click', () => {
  const picks = unused().sort(() => Math.random() - 0.5);
  add(picks.slice(0, SQUARES - typedGoals().length));
});

// Counts what people see as one character, so an emoji is never cut in half.
const segmenter = new Intl.Segmenter();
const characters = (text) => Array.from(segmenter.segment(text), (part) => part.segment);
const shorten = (text) => text.split('\n').map((line) => characters(line).slice(0, LONGEST).join('')).join('\n');

// Keeps each line short, without moving the cursor.
const trim = () => {
  const short = shorten(goals.value);
  if (short === goals.value) return;
  const at = shorten(goals.value.slice(0, goals.selectionStart)).length;
  goals.value = short;
  goals.setSelectionRange(at, at);
};

const measure = () => {
  const line = goals.value.slice(0, goals.selectionStart).split('\n').length - 1;
  const length = characters(goals.value.split('\n')[line]).length;
  limit.textContent = length
    ? `${length} of ${LONGEST} characters on this line`
    : `Up to ${LONGEST} characters a line. Saved only on your device.`;
};

// A small copy of the card that stays in view once the real one has scrolled away.
const mini = document.getElementById('mini');
// It shows only while typing, so it never sits over the rest of the form.
let cardSeen = true;
const peek = () => (mini.hidden = cardSeen || document.activeElement !== goals);
new IntersectionObserver(([entry]) => {
  cardSeen = entry.intersectionRatio > 0.4;
  peek();
}, { threshold: [0, 0.4, 0.5] }).observe(canvas);
goals.addEventListener('focus', peek);
goals.addEventListener('blur', peek);
// Pressing the preview must not blur the box first, or it would vanish before the tap lands.
mini.addEventListener('pointerdown', (event) => event.preventDefault());
mini.addEventListener('click', () => {
  goals.blur();
  canvas.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
});

const picture = () =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], '2027-bingo.png', { type: 'image/png' })) : reject()),
      'image/png',
    ),
  );

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// A burst of confetti from whatever was just pressed.
const celebrate = (from) => {
  if (calm.matches) return;
  const { left, top, width } = from.getBoundingClientRect();
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement('i');
    bit.className = 'bit';
    bit.style.cssText = `left:${left + width / 2}px;top:${top}px;background:${BALLS[i % BALLS.length]}`;
    document.body.append(bit);
    const x = (Math.random() - 0.5) * 520;
    const y = 120 + Math.random() * 260;
    bit.animate(
      [
        { translate: '0 0', rotate: '0deg', opacity: 1 },
        { translate: `${x * 0.7}px ${-y}px`, opacity: 1, offset: 0.45 },
        { translate: `${x}px 40px`, rotate: `${Math.random() * 720}deg`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 600, easing: 'ease-out' },
    ).onfinish = () => bit.remove();
  }
};

goals.addEventListener('compositionend', () => {
  trim();
  measure();
  update();
});
goals.addEventListener('input', (event) => {
  if (!event.isComposing) trim();
  measure();
  update();
});
['click', 'keyup'].forEach((type) => goals.addEventListener(type, measure));
document.querySelectorAll('input[name="theme"]').forEach((input) => input.addEventListener('change', update));
document.getElementById('form').addEventListener('submit', (event) => event.preventDefault());
document.getElementById('shuffle').addEventListener('click', () => {
  seed = Math.floor(Math.random() * 1e9);
  // With more goals than squares, pick a fresh set to sit out.
  const keys = entries().map(({ key }) => key);
  bench = new Set(keys.sort(() => Math.random() - 0.5).slice(SQUARES));
  update();
  if (!calm.matches) board.animate({ rotate: ['0deg', '-4deg', '3deg', '0deg'], scale: [1, 0.95, 1.03, 1] }, 420);
});
document.getElementById('download').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await picture());
  link.download = '2027-bingo.png';
  link.click();
  celebrate(button);
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// Phones can hand the picture straight to a chat or photo library.
const share = document.getElementById('share');
if (navigator.canShare?.({ files: [new File([], 'x.png', { type: 'image/png' })] })) {
  share.hidden = false;
  // On phones, sharing is how a picture reaches the photo library, so it leads.
  if (matchMedia('(pointer: coarse)').matches) {
    const download = document.getElementById('download');
    download.classList.remove('primary');
    download.textContent = 'Download';
    share.classList.add('primary');
    download.before(share);
  }
  share.addEventListener('click', async () => {
    try {
      await navigator.share({ files: [await picture()] });
    } catch {
      // Closed the share sheet.
    }
  });
}

update();
// Redraw once the web fonts arrive.
Promise.all(["112px 'Lilita One'", "800 34px 'Nunito'"].map((font) => document.fonts.load(font))).then(paint, () => {});
