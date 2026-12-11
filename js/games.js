// Har bir o‘yin: run(a). a = boshqaruv API (app.js)
const rand = n => Math.random() * n | 0;
const mix = list => list.sort(() => Math.random() - .5);
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function arrows(a, fn) {
  a.on(document, 'keydown', e => { if (KEYS[e.key]) { e.preventDefault(); fn(...KEYS[e.key]); } });
  const pad = a.board(4);
  for (const [k, t] of [['ArrowLeft', '←'], ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowRight', '→']]) pad.add(t, () => fn(...KEYS[k]));
}
const GAMES = [
['snake', 'Snake Lite', 'Arcade', '🐍', 'Olmani yeng, devorga urilmang. Strelkalar.', a => {
  const c = a.canvas(400, 400); let s = [[5, 5]], d = [1, 0], next = d, food = [12, 10];
  arrows(a, (x, y) => { if (x !== -d[0] || y !== -d[1]) next = [x, y]; });
  a.every(130, () => {
    d = next; const h = [s[0][0] + d[0], s[0][1] + d[1]], hit = p => p[0] === h[0] && p[1] === h[1];
    if (h.some(v => v < 0 || v > 19) || s.some(hit)) return a.over();
    s.unshift(h);
    if (hit(food)) { a.add(10); do food = [rand(20), rand(20)]; while (s.some(p => p + '' === food + '')); } else s.pop();
    c.clearRect(0, 0, 400, 400);
    for (const [p, col] of [...s.map(p => [p, '#3df2a0']), [food, '#ff4d6d']]) { c.fillStyle = col; c.fillRect(p[0] * 20, p[1] * 20, 18, 18); }
  });
}],
['2048', '2048', 'Puzzle', '🔢', 'Bir xil sonlarni birlashtiring.', a => {
  const b = a.board(4), g = Array(16).fill(0), cells = g.map(() => b.add(''));
  const spawn = () => { const free = g.flatMap((v, i) => v ? [] : [i]); g[free[rand(free.length)]] = 2; };
  const draw = () => cells.forEach((c, i) => c.textContent = g[i] || '');
  spawn(); spawn(); draw();
  arrows(a, (x, y) => {
    let moved = false;
    for (let n = 0; n < 4; n++) {
      const ids = [0, 1, 2, 3].map(k => x ? n * 4 + k : k * 4 + n); if (x > 0 || y > 0) ids.reverse();
      const v = ids.map(i => g[i]).filter(Boolean);
      for (let k = 0; k < v.length - 1; k++) if (v[k] === v[k + 1]) { v[k] *= 2; a.add(v[k]); if (v[k] === 2048) a.over(true); v.splice(k + 1, 1); }
      ids.forEach((i, k) => { if (g[i] !== (v[k] || 0)) moved = true; g[i] = v[k] || 0; });
    }
    if (moved) { spawn(); draw(); }
    if (g.every((v, i) => v && (i % 4 === 3 || v !== g[i + 1]) && v !== g[i + 4])) a.over();
  });
}],
['memory', 'Memory Match', 'Puzzle', '🃏', 'Juft kartalarni toping.', a => {
  const b = a.board(4), deck = mix([...'🍎🍌🍇🍒🥝🍋🍉🍓🍎🍌🍇🍒🥝🍋🍉🍓'.match(/./gu)]); let open = [], found = 0;
  deck.forEach(v => { const c = b.add('?', () => {
    if (open.length > 1 || c.textContent !== '?') return;
    c.textContent = v; open.push(c);
    if (open.length < 2) return;
    if (open[0].textContent === v) { open = []; a.add(10); if (++found === 8) a.over(true); }
    else a.after(700, () => { open.forEach(x => x.textContent = '?'); open = []; });
  }); });
}],
['mines', 'Minesweeper', 'Puzzle', '💣', 'Minasiz kataklarni oching. Raqam: yonidagi minalar.', a => {
  const b = a.board(8), mines = new Set(mix([...Array(64).keys()]).slice(0, 9)); let opened = 0, flag = false;
  const f = a.button('🚩 Bayroq: o‘chiq', () => { flag = !flag; f.textContent = '🚩 Bayroq: ' + (flag ? 'yoniq' : 'o‘chiq'); });
  const near = i => [-9, -8, -7, -1, 1, 7, 8, 9].map(d => i + d).filter(j => j >= 0 && j < 64 && Math.abs(j % 8 - i % 8) < 2);
  const open = i => {
    const c = cells[i]; if (c.disabled || c.textContent === '🚩') return;
    if (mines.has(i)) { c.textContent = '💥'; return a.over(); }
    c.disabled = true; opened++; a.add(1);
    const n = near(i).filter(j => mines.has(j)).length; c.textContent = n || '·';
    if (!n) near(i).forEach(open);
    if (opened === 55) a.over(true);
  };
  const cells = [...Array(64)].map((_, i) => b.add('', () => { const c = cells[i]; if (flag) c.textContent = c.textContent ? '' : '🚩'; else open(i); }));
}],
['ttt', 'Tic Tac Toe', 'Classic', '❌', 'Kompyuterga qarshi uchtasini tizing.', a => {
  const b = a.board(3), g = Array(9).fill(''), L = ['012', '345', '678', '036', '147', '258', '048', '246'];
  const win = p => L.some(l => [...l].every(i => g[i] === p));
  const put = (i, p) => { g[i] = p; cells[i].textContent = p; };
  const cells = g.map((_, i) => b.add('', () => {
    if (g[i]) return; put(i, 'X');
    if (win('X')) { a.add(100); return a.over(true); }
    const free = g.flatMap((v, j) => v ? [] : [j]); if (!free.length) return a.over();
    const finds = p => free.find(j => { g[j] = p; const w = win(p); g[j] = ''; return w; });
    put(finds('O') ?? finds('X') ?? (g[4] ? free[rand(free.length)] : 4), 'O');
    if (win('O') || g.every(Boolean)) a.over();
  }));
}],
['rps', 'Rock Paper Scissors', 'Classic', '✂️', '5 ta g‘alaba to‘plang.', a => {
  const out = a.text('Tanlang'), b = a.board(3), h = ['✊', '✋', '✌️']; let me = 0, pc = 0;
  h.forEach((t, i) => b.add(t, () => { const j = rand(3), r = (i - j + 3) % 3; if (r === 1) { me++; a.add(20); } if (r === 2) pc++; out.textContent = `${t} : ${h[j]}  hisob ${me}:${pc}`; if (me === 5 || pc === 5) a.over(me === 5); }));
}],
['mole', 'Whack a Mole', 'Arcade', '🐹', '30 soniyada ko‘proq uring.', a => {
  const t = a.text('30 soniya'), b = a.board(3); let at = -1, left = 30;
  const cells = [...Array(9)].map((_, i) => b.add('', () => { if (i === at) { a.add(10); cells[i].textContent = ''; at = -1; } }));
  a.every(750, () => { if (at >= 0) cells[at].textContent = ''; at = rand(9); cells[at].textContent = '🐹'; });
  a.every(1000, () => { t.textContent = --left + ' soniya'; if (!left) a.over(true); });
}],
['simon', 'Simon Says', 'Casual', '🚦', 'Ranglar ketma-ketligini takrorlang.', a => {
  const t = a.text('Kuzating'), b = a.board(2), seq = []; let at = 0, busy = true;
  const cells = ['🟥', '🟦', '🟩', '🟨'].map((x, i) => b.add(x, () => {
    if (busy) return; flash(i);
    if (i !== seq[at]) return a.over();
    if (++at === seq.length) { a.add(10); round(); }
  }));
  const flash = i => { a.beep(300 + i * 120); cells[i].classList.add('on'); a.after(300, () => cells[i].classList.remove('on')); };
  function round() { busy = true; at = 0; seq.push(rand(4)); t.textContent = 'Kuzating'; seq.forEach((v, i) => a.after(700 + i * 550, () => flash(v))); a.after(700 + seq.length * 550, () => { busy = false; t.textContent = 'Sizning navbatingiz'; }); }
  round();
}],
['react', 'Reaction Test', 'Casual', '⚡', 'Yashil bo‘lganda darhol bosing. 5 urinish.', a => {
  let ready = false, from = 0, n = 0, run = 0;
  const c = a.button('', () => {
    if (ready) { const ms = Math.round(performance.now() - from); a.add(Math.max(0, 1000 - ms)); if (++n === 5) return a.over(true); wait(ms + ' ms. '); }
    else wait('Erta bosdingiz. ');
  });
  c.className = 'big';
  function wait(msg) { ready = false; const id = ++run; c.classList.remove('on'); c.textContent = msg + 'Kuting…'; a.after(1000 + rand(2500), () => { if (id !== run) return; ready = true; from = performance.now(); c.classList.add('on'); c.textContent = 'BOSING!'; }); }
  wait('');
}],
['math', 'Math Challenge', 'Brain', '➗', 'To‘g‘ri javobni tanlang. Xato = tugadi.', a => {
  const q = a.text(''), b = a.board(2); let ans;
  const cells = [0, 1, 2, 3].map(() => { const c = b.add('', () => { if (+c.textContent !== ans) return a.over(); a.add(10); ask(); }); return c; });
  function ask() { const x = rand(20) + 1, y = rand(12) + 1; ans = x * y; q.textContent = `${x} × ${y} = ?`; mix([ans, ans + x, ans + 1, ans + 10]).forEach((v, i) => cells[i].textContent = v); }
  ask();
}],
['flappy', 'Flappy Bird', 'Arcade', '🐤', 'Bosing yoki Space: qushni uchiring.', a => {
  const c = a.canvas(400, 400); let y = 200, v = 0, x = 400, gap = 130, passed = false;
  const jump = () => v = -6;
  a.on(c.canvas, 'pointerdown', jump); a.on(document, 'keydown', e => { if (e.code === 'Space') { e.preventDefault(); jump(); } });
  a.every(20, () => {
    v += .32; y += v; x -= 2.5;
    if (x < -50) { x = 400; gap = 40 + rand(200); passed = false; }
    if (!passed && x < 30) { passed = true; a.add(1); }
    if (y > 390 || y < 0 || (x < 90 && x > 20 && (y < gap + 10 || y > gap + 120))) return a.over();
    c.clearRect(0, 0, 400, 400); c.fillStyle = '#3df2a0'; c.fillRect(x, 0, 50, gap); c.fillRect(x, gap + 130, 50, 400);
    c.fillStyle = '#ffd23d'; c.fillRect(60, y - 10, 20, 20);
  });
}],
['breakout', 'Breakout', 'Action', '🧱', 'G‘ishtlarni sindiring. Sichqoncha yoki barmoq.', a => {
  const c = a.canvas(400, 400); let p = 160, x = 200, y = 300, dx = 3, dy = -3;
  let bricks = [...Array(32)].map((_, i) => [i % 8 * 50 + 2, (i / 8 | 0) * 22 + 30]);
  a.on(c.canvas, 'pointermove', e => { const r = c.canvas.getBoundingClientRect(); p = (e.clientX - r.left) * 400 / r.width - 40; });
  a.on(document, 'keydown', e => { if (KEYS[e.key]) p += KEYS[e.key][0] * 30; });
  a.every(16, () => {
    p = Math.max(0, Math.min(320, p)); x += dx; y += dy;
    if (x < 5 || x > 395) dx = -dx; if (y < 5) dy = -dy;
    if (dy > 0 && y > 375 && y < 385 && x > p && x < p + 80) { dy = -dy; dx = (x - p - 40) / 9; }
    if (y > 400) return a.over();
    const i = bricks.findIndex(([bx, by]) => x > bx && x < bx + 46 && y > by && y < by + 18);
    if (i >= 0) { bricks.splice(i, 1); dy = -dy; a.add(10); if (!bricks.length) a.over(true); }
    c.clearRect(0, 0, 400, 400); c.fillStyle = '#9b6bff'; bricks.forEach(([bx, by]) => c.fillRect(bx, by, 46, 18));
    c.fillStyle = '#2fd4ff'; c.fillRect(p, 380, 80, 10); c.fillRect(x - 5, y - 5, 10, 10);
  });
}]
].map(([id, name, cat, icon, desc, run]) => ({ id, name, cat, icon, desc, run }));
