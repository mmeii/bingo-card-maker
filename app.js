const IDEAS = [
  'Try a new recipe', 'Read 5 books', 'Visit a new city', 'Call an old friend', 'Watch a sunrise',
  'Learn 10 words in a new language', 'Cook for friends', 'Take a solo day out', 'Go a day without my phone',
  'Try a new café', 'Start a tiny hobby', 'Walk 10,000 steps', 'See live music', 'Plant something',
  'Write a thank-you note', 'Declutter one drawer', 'Have a picnic', 'Save for something fun',
  'Go to a museum', 'Sleep before 11 for a week', 'Take a class', 'Volunteer once', 'Print my photos',
  'Say yes to an invite',
];
const SQUARES = 24; // 25 minus the free one in the middle
const KEY = 'bingo-2027';

const goals = document.getElementById('goals');
const fill = document.getElementById('fill');
const count = document.getElementById('count');
const canvas = document.getElementById('card');
const ctx = canvas.getContext('2d');

let seed = Math.floor(Math.random() * 1e9);
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  goals.value = saved.goals ?? '';
  fill.checked = saved.fill ?? true;
  seed = saved.seed ?? seed;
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

const squares = () => {
  const items = typedGoals();
  const spare = IDEAS.filter((idea) => !items.includes(idea));
  while (items.length < SQUARES) items.push(fill.checked ? spare.shift() ?? '' : '');
  return shuffled(items).slice(0, SQUARES);
};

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
  const room = size - 24;
  let font = 32;
  let lines = [];
  for (; font >= 18; font -= 2) {
    ctx.font = `700 ${font}px 'DM Sans', system-ui, sans-serif`;
    lines = wrap(text, room);
    if (lines.length * font * 1.2 <= room) break;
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

const draw = () => {
  const ink = '#1f1a17';
  const tints = ['#bfe3d0', '#c9d8ff', '#ffc9c0', '#e4d0f5', '#ffffff'];
  const size = 196;
  const gap = 8;
  const left = (canvas.width - size * 5 - gap * 4) / 2;
  const top = 250;

  ctx.fillStyle = '#fff8ec';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = "700 96px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.fillText('My 2027 Bingo', canvas.width / 2, 135);

  const items = squares();
  for (let i = 0, next = 0; i < 25; i++) {
    const x = left + (i % 5) * (size + gap);
    const y = top + Math.floor(i / 5) * (size + gap);
    const free = i === 12;

    ctx.fillStyle = free ? '#faad15' : tints[(i * 2) % tints.length];
    ctx.fillRect(x, y, size, size);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ink;
    ctx.strokeRect(x, y, size, size);
    ctx.fillStyle = ink;
    write(free ? 'FREE ★' : items[next++], x, y, size);
  }

  ctx.font = "400 30px 'DM Sans', system-ui, sans-serif";
  ctx.fillText('Make yours at bingo.iammei.com', canvas.width / 2, 1310);
};

const update = () => {
  const total = typedGoals().length;
  count.textContent =
    total > SQUARES ? `${total} goals. ${SQUARES} fit, so Shuffle to swap them.` : `${total} of ${SQUARES} goals`;
  draw();
  try {
    localStorage.setItem(KEY, JSON.stringify({ goals: goals.value, fill: fill.checked, seed }));
  } catch {
    // Storage is blocked: the card still works, it just isn't remembered.
  }
};

const picture = () =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], '2027-bingo.png', { type: 'image/png' })) : reject()),
      'image/png',
    ),
  );

goals.addEventListener('input', update);
fill.addEventListener('change', update);
document.getElementById('form').addEventListener('submit', (event) => event.preventDefault());
document.getElementById('shuffle').addEventListener('click', () => {
  seed = Math.floor(Math.random() * 1e9);
  update();
});
document.getElementById('download').addEventListener('click', async () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await picture());
  link.download = '2027-bingo.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// Phones can hand the picture straight to a chat or photo library.
const share = document.getElementById('share');
if (navigator.canShare?.({ files: [new File([], 'x.png', { type: 'image/png' })] })) {
  share.hidden = false;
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
Promise.all(
  ["700 96px 'Bricolage Grotesque'", "700 32px 'DM Sans'", "400 30px 'DM Sans'"].map((font) =>
    document.fonts.load(font),
  ),
).then(draw, () => {});
