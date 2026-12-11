const $ = id => document.getElementById(id);
const fresh = () => ({ user: 'O‘yinchi', avatar: '🦊', fav: [], best: {}, plays: {}, recent: [], wins: 0, time: 0, got: [], sound: true, theme: 'dark', anim: true });
let S = fresh();
try { Object.assign(S, JSON.parse(localStorage.hub || '{}')); } catch {}
const save = () => { try { localStorage.hub = JSON.stringify(S); } catch {} };
const el = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const btn = (text, fn, cls) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = () => { beep(500, .04); fn(b); }; return b; };
let ac, view = 'Bosh sahifa', sort = 'az', game, run;
function beep(f, d = .12) {
  if (!S.sound || !window.AudioContext) return;
  ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = f; g.gain.value = .06; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
}
const total = () => Object.values(S.plays).reduce((x, y) => x + y, 0);
const AWARDS = [['Birinchi o‘yin', () => total() >= 1], ['Birinchi g‘alaba', () => S.wins >= 1], ['10 ta o‘yin', () => total() >= 10], ['100 ta o‘yin', () => total() >= 100], ['Yuqori ochko: 500', () => Math.max(0, ...Object.values(S.best)) >= 500], ['Hamma o‘yinni sinagan', () => Object.keys(S.plays).length === GAMES.length]];
function awards() {
  for (const [n, ok] of AWARDS) if (!S.got.includes(n) && ok()) {
    S.got.push(n); const t = el('div', '🏆 ' + n); ($('player').open ? $('player') : document.body).append($('toast')); $('toast').append(t); setTimeout(() => t.remove(), 3000); beep(900, .3);
  }
  save();
}
function stop() {
  if (!run) return;
  cancelAnimationFrame(run.raf); run.abort.abort(); S.time += run.time; run = null; save();
}
function play(g) {
  stop(); game = g;
  const stage = $('stage'); stage.replaceChildren(); $('gname').textContent = g.name; $('score').textContent = 0; $('best').textContent = S.best[g.id] || 0; $('pause').textContent = '⏸ Pauza';
  S.plays[g.id] = (S.plays[g.id] || 0) + 1; S.recent = [g.id, ...S.recent.filter(x => x !== g.id)].slice(0, 4);
  const r = run = { score: 0, time: 0, paused: false, done: false, timers: [], abort: new AbortController() };
  const live = () => r === run && !r.paused && !r.done;
  const button = (t, fn) => { const b = btn(t, () => live() && fn()); stage.append(b); return b; };
  const api = {
    beep, button,
    text: t => { const p = el('p', t); stage.append(p); return p; },
    board(n) { const d = el('div', '', 'board'); d.style.gridTemplateColumns = `repeat(${n},1fr)`; stage.append(d); return { add: (t, fn) => { const b = button(t, fn || (() => {})); d.append(b); return b; } }; },
    canvas(w, h) { const c = el('canvas'); c.width = w; c.height = h; stage.append(c); return c.getContext('2d'); },
    on: (target, type, fn) => target.addEventListener(type, e => live() && fn(e), { signal: r.abort.signal }),
    every: (ms, fn) => r.timers.push({ ms, fn, t: 0, loop: true }),
    after: (ms, fn) => r.timers.push({ ms, fn, t: 0 }),
    add(n) { if (r.done) return; r.score += n; $('score').textContent = r.score; if (r.score > (S.best[g.id] || 0)) $('best').textContent = S.best[g.id] = r.score; beep(700, .06); awards(); },
    over(win) {
      if (r.done) return; r.done = true; if (win) S.wins++; beep(win ? 880 : 160, .35); awards();
      const c = el('div', '', 'cover'); c.append(el('div', win ? 'G‘alaba! 🎉' : 'O‘yin tugadi'), el('div', 'Ochko: ' + r.score), btn('Yana o‘ynash', () => play(g))); stage.append(c);
    }
  };
  if (!$('player').open) $('player').showModal();
  const start = el('div', '', 'cover');
  start.append(el('div', g.icon), el('small', g.desc), btn('▶ Boshlash', () => {
    start.remove(); beep(660, .2); g.run(api);
    let last = performance.now();
    const tick = now => {
      if (r !== run) return;
      const dt = Math.min(now - last, 100); last = now;
      if (live()) { r.time += dt; for (const t of [...r.timers]) { t.t += dt; if (t.t >= t.ms && live()) { if (t.loop) t.t -= t.ms; else r.timers.splice(r.timers.indexOf(t), 1); t.fn(); } } }
      r.raf = requestAnimationFrame(tick);
    };
    r.raf = requestAnimationFrame(tick);
  }));
  stage.append(start); awards();
}
function card(g) {
  const c = el('article', '', 'card'), row = el('div', '', 'bar');
  row.append(btn('▶ O‘ynash', () => play(g), 'on'), btn(S.fav.includes(g.id) ? '❤️' : '🤍', () => { S.fav = S.fav.includes(g.id) ? S.fav.filter(x => x !== g.id) : [...S.fav, g.id]; save(); render(); }));
  c.append(el('div', g.icon, 'thumb'), el('h3', g.name), el('small', `${g.cat} | Rekord: ${S.best[g.id] || 0}`), el('p', g.desc), row);
  return c;
}
const grid = list => { const d = el('div', '', 'grid'); d.append(...list.map(card)); return list.length ? d : el('p', 'Hech narsa topilmadi. Boshqa so‘z yozing yoki o‘yinni ❤️ bilan belgilang.'); };
const section = (title, list) => $('main').append(el('h2', title), grid(list));
const CATS = ['Hammasi', ...new Set(GAMES.map(g => g.cat))]; let cat = CATS[0];
function render() {
  const m = $('main'), q = $('search').value.trim().toLowerCase(); m.replaceChildren();
  document.documentElement.dataset.theme = S.theme; document.body.classList.toggle('still', !S.anim);
  $('mute').textContent = S.sound ? '🔊 Ovoz' : '🔇 Ovozsiz';
  [...$('nav').children].forEach(b => b.classList.toggle('on', b.textContent === view));
  const popular = [...GAMES].sort((x, y) => (S.plays[y.id] || 0) - (S.plays[x.id] || 0));
  if (q) return section('Qidiruv natijasi', GAMES.filter(g => (g.name + g.cat).toLowerCase().includes(q)));
  if (view === 'Bosh sahifa') {
    const h = el('div', '', 'hero'); h.append(el('h1', 'PLAY. ENJOY. REPEAT.'), el('p', `${GAMES.length} ta o‘yin. Yuklab olmasdan o‘ynang.`), btn('PLAY NOW', () => play(GAMES[0]), 'on')); m.append(h);
    if (S.recent.length) section('Oxirgi o‘ynalgan', S.recent.map(id => GAMES.find(g => g.id === id)).filter(Boolean));
    section('Mashhur', popular.slice(0, 4));
  } else if (view === 'O‘yinlar') {
    const bar = el('div', '', 'bar'), s = el('select');
    bar.append(...CATS.map(c => btn(c, () => { cat = c; render(); }, c === cat ? 'on' : '')));
    for (const [v, t] of [['az', 'A–Z'], ['za', 'Z–A'], ['plays', 'Ko‘p o‘ynalgan'], ['best', 'Eng yuqori ochko']]) s.add(new Option(t, v));
    s.value = sort; s.onchange = () => { sort = s.value; render(); }; bar.append(s); m.append(bar);
    const by = { az: (x, y) => x.name.localeCompare(y.name), za: (x, y) => y.name.localeCompare(x.name), plays: (x, y) => (S.plays[y.id] || 0) - (S.plays[x.id] || 0), best: (x, y) => (S.best[y.id] || 0) - (S.best[x.id] || 0) };
    section(cat, GAMES.filter(g => cat === CATS[0] || g.cat === cat).sort(by[sort]));
  } else if (view === 'Sevimlilar') section(view, GAMES.filter(g => S.fav.includes(g.id)));
  else if (view === 'Reyting') {
    m.append(el('h2', 'Shu qurilmadagi rekordlar'));
    for (const g of [...GAMES].sort((x, y) => (S.best[y.id] || 0) - (S.best[x.id] || 0))) m.append(el('p', `${g.icon} ${g.name}: ${S.best[g.id] || 0} ochko, ${S.plays[g.id] || 0} marta`));
  } else if (view === 'Profil') {
    m.append(el('h2', `${S.avatar} ${S.user}`), el('p', `O‘ynalgan: ${total()} | G‘alaba: ${S.wins} | Vaqt: ${Math.round(S.time / 60000)} daqiqa | Sevimli: ${S.fav.length}`),
      btn('Ismni o‘zgartirish', () => { const n = prompt('Ismingiz', S.user); if (n) { S.user = n.slice(0, 20); save(); render(); } }),
      btn('Avatarni almashtirish', () => { const a = ['🦊', '🐼', '🤖', '🐯', '👾']; S.avatar = a[(a.indexOf(S.avatar) + 1) % 5]; save(); render(); }), el('h3', 'Yutuqlar'));
    for (const [n] of AWARDS) m.append(el('p', (S.got.includes(n) ? '🏆 ' : '🔒 ') + n));
  } else {
    m.append(el('h2', 'Sozlamalar'),
      btn('Mavzu: ' + (S.theme === 'dark' ? 'tungi' : 'kunduzgi'), () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); render(); }),
      btn('Ovoz: ' + (S.sound ? 'yoniq' : 'o‘chiq'), () => { S.sound = !S.sound; save(); render(); }),
      btn('Animatsiya: ' + (S.anim ? 'yoniq' : 'o‘chiq'), () => { S.anim = !S.anim; save(); render(); }),
      btn('Statistikani tozalash', () => { if (confirm('Barcha natijalar o‘chirilsinmi?')) { S = fresh(); save(); render(); } }));
  }
}
for (const v of ['Bosh sahifa', 'O‘yinlar', 'Sevimlilar', 'Reyting', 'Profil', 'Sozlamalar']) $('nav').append(btn(v, () => { view = v; $('search').value = ''; $('nav').classList.remove('open'); render(); }));
$('burger').onclick = () => $('nav').classList.toggle('open');
$('search').oninput = render;
$('restart').onclick = () => play(game);
$('pause').onclick = () => { if (!run || run.done) return; run.paused = !run.paused; $('pause').textContent = run.paused ? '▶ Davom etish' : '⏸ Pauza'; };
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('player').requestFullscreen?.().catch(() => {});
$('mute').onclick = () => { S.sound = !S.sound; save(); render(); };
$('exit').onclick = () => $('player').close();
$('player').onclose = () => { stop(); if (document.fullscreenElement) document.exitFullscreen(); render(); };
render();
