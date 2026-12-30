'use strict';
// 공통 기능: 저장, 소리, 그리고 게임 하나가 쓰는 실행 환경(ctx)
const C = { ink: '#1d2a6b', yellow: '#ffcf33', sky: '#8fd3f4', pink: '#ffa9c0', green: '#7fd8a6', orange: '#ff9a4d', red: '#d92b3a', white: '#fff' };
const $ = (s) => document.querySelector(s);
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };

const store = {
  mem: {},
  get(k, d = null) { try { const v = localStorage.getItem('break:' + k); return v === null ? (this.mem[k] ?? d) : JSON.parse(v); } catch { return this.mem[k] ?? d; } },
  del(k) { delete this.mem[k]; try { localStorage.removeItem('break:' + k); } catch { /* 위와 같음 */ } },
  set(k, v) { this.mem[k] = v; try { localStorage.setItem('break:' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저에서는 이번 실행 동안만 기억 */ } },
};

let audio;
function beep(freq, dur = 0.07, type = 'square', delay = 0) {
  if (store.get('mute', false)) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch { /* 소리가 없어도 게임은 된다 */ }
}
const tune = (...notes) => notes.forEach((n, i) => beep(n, 0.12, 'triangle', i * 0.09));

const GAMES = [];
// score: 'high' 높을수록 / 'low' 낮을수록 / 'sum' 누적
const register = (g) => GAMES.push(g);
const bestKey = (g, lv) => `best:${g.id}:${lv}`;

const newKey = (g, lv) => `new:${g.id}:${lv}`; // 이번 판에서 최고 기록을 넘었는지
const saveKey = (g, lv) => `save:${g.id}:${lv}`;

function createContext(game, level) {
  const cleanup = [], stage = $('#stage');
  let over = false, snapshot = null;
  const persist = () => { const s = !over && snapshot?.(); if (s) store.set(saveKey(game, level), s); };
  stage.replaceChildren();
  const ctx = {
    level, stage,
    saved: store.get(saveKey(game, level)), // 하던 판. 없으면 null
    // 하던 판을 저장한다. fn은 저장할 값을, 아직 시작 전이면 null을 돌려준다.
    autosave(fn) {
      snapshot = fn;
      const id = setInterval(persist, 1000); cleanup.push(() => clearInterval(id));
      ctx.on(document, 'visibilitychange', () => { if (document.hidden) persist(); });
      ctx.on(window, 'pagehide', persist);
    },
    el(tag, cls, parent = stage) { const e = document.createElement(tag); if (cls) e.className = cls; parent.append(e); return e; },
    on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); cleanup.push(() => t.removeEventListener(ev, fn, opt)); },
    after(ms, fn) { const id = setTimeout(fn, ms); cleanup.push(() => clearTimeout(id)); return id; },
    // 화면이 보일 때만 세는 초시계
    seconds(fn, from = 0) { let n = from; const id = setInterval(() => { if (!document.hidden && !over) fn(++n); }, 1000); cleanup.push(() => clearInterval(id)); },
    loop(fn) {
      let last = performance.now(), id;
      const step = (now) => { const dt = Math.min(0.034, Math.max(0, (now - last) / 1000)); last = now; id = requestAnimationFrame(step); fn(dt); };
      id = requestAnimationFrame(step); cleanup.push(() => cancelAnimationFrame(id));
    },
    canvas(w, h, label, reserve = 290) {
      const c = ctx.el('canvas'), r = Math.max(2, Math.min(3, devicePixelRatio || 1));
      c.width = w * r; c.height = h * r;
      c.style.width = `min(100%, ${Math.round(w * 1.35)}px, calc((100dvh - ${reserve}px) * ${w / h}))`;
      c.style.minWidth = 'min(100%, 260px)';
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', label);
      const g = c.getContext('2d'); g.scale(r, r);
      const pos = (e) => { const b = c.getBoundingClientRect(), k = c.clientLeft; return [(e.clientX - b.left - k) * w / c.clientWidth, (e.clientY - b.top - k) * h / c.clientHeight]; };
      return { c, g, pos };
    },
    // 방향키, WASD, 밀기를 한 가지 입력으로
    directions(target, fn) {
      ctx.on(window, 'keydown', (e) => { const d = ARROWS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (d && !e.ctrlKey && !e.metaKey) { e.preventDefault(); fn(...d); } });
      let from = null;
      ctx.on(target, 'pointerdown', (e) => { from = [e.clientX, e.clientY]; });
      ctx.on(window, 'pointermove', (e) => {
        if (!from) return;
        const x = e.clientX - from[0], y = e.clientY - from[1];
        if (Math.max(Math.abs(x), Math.abs(y)) < 24) return;
        from = target.dataset.once ? null : [e.clientX, e.clientY];
        Math.abs(x) > Math.abs(y) ? fn(Math.sign(x), 0) : fn(0, Math.sign(y));
      });
      for (const ev of ['pointerup', 'pointercancel']) ctx.on(window, ev, () => { from = null; });
    },
    // 방향키로 칸 사이를 옮겨 다니기
    gridKeys(cells, cols, onMove) {
      ctx.on(window, 'keydown', (e) => {
        const d = e.key.startsWith('Arrow') && ARROWS[e.key]; if (!d) return;
        e.preventDefault();
        const i = cells.indexOf(document.activeElement); if (i < 0) return cells[0].focus();
        const x = i % cols + d[0], n = i + d[0] + d[1] * cols;
        if (x >= 0 && x < cols && cells[n]) { cells[n].focus(); onMove?.(n); }
      });
    },
    // 점수가 최고 기록을 넘는 순간 바로 남긴다. 판을 끝내지 않고 꺼도 사라지지 않는다.
    live(value) {
      if (value <= (store.get(bestKey(game, level)) ?? 0)) return;
      store.set(bestKey(game, level), value);
      if (!store.get(newKey(game, level))) store.set(newKey(game, level), true);
    },
    stat(obj) {
      const best = store.get(bestKey(game, level));
      const all = { ...obj, [game.score === 'sum' ? '이긴 판' : '최고']: best === null ? '없음' : game.format(best) };
      const dl = $('#stats'), keys = Object.keys(all);
      if (dl.dataset.keys !== keys.join()) {
        dl.dataset.keys = keys.join();
        dl.replaceChildren(...keys.map((k) => { const d = document.createElement('div'), t = document.createElement('dt'); t.textContent = k; d.append(t, document.createElement('dd')); return d; }));
      }
      keys.forEach((k, i) => { const dd = dl.children[i].lastChild, v = String(all[k]); if (dd.textContent !== v) dd.textContent = v; });
    },
    // value를 주면 기록으로 남긴다
    finish({ title, text = '', value, win = false }) {
      if (over) return; over = true; store.del(saveKey(game, level));
      const key = bestKey(game, level), old = store.get(key);
      let record = !!store.get(newKey(game, level)); store.del(newKey(game, level));
      if (value !== undefined) {
        if (game.score === 'sum') store.set(key, (old ?? 0) + value);
        else if (old === null ? value > 0 : game.score === 'low' ? value < old : value > old) { store.set(key, value); record = true; }
      }
      win || record ? tune(523, 659, 784) : tune(330, 262, 196);
      $('#r-title').textContent = title;
      $('#r-text').textContent = [text, record && '최고 기록이에요!'].filter(Boolean).join(' ');
      $('#result').hidden = false;
      // 연타하던 손이 바로 재시작을 누르지 않도록 잠깐 막는다
      const again = $('#again'); again.disabled = true;
      ctx.after(600, () => { again.disabled = false; again.focus({ preventScroll: true }); });
    },
    get over() { return over; },
    destroy() { persist(); over = true; cleanup.forEach((f) => f()); stage.replaceChildren(); $('#result').hidden = true; },
  };
  return ctx;
}

function banner(g, w, h, text) {
  g.fillStyle = C.ink; g.fillRect(0, h / 2 - 26, w, 52);
  g.fillStyle = C.white; g.font = '800 18px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 1);
}
