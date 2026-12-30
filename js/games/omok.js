'use strict';
// 오목 상대. 판은 225칸 배열이고 0 빈칸, 1 흑, 2 백.
const Omok = (() => {
  const N = 15, DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]], WEIGHT = [0, 1, 12, 150, 2500, 1e6];
  const at = (b, x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : b[y * N + x];
  // i에 p가 놓였을 때 다섯이 되는 칸들, 아니면 null
  function five(b, i, p) {
    const x = i % N, y = Math.floor(i / N);
    for (const [dx, dy] of DIRS) {
      const line = [i];
      for (const s of [1, -1]) for (let k = 1; at(b, x + dx * k * s, y + dy * k * s) === p; k++) line.push(i + s * k * (dx + dy * N));
      if (line.length >= 5) return line;
    }
    return null;
  }
  // i에 두면 생기는 모양의 값: i를 지나는 다섯 칸 창을 모두 본다
  function shape(b, i, p) {
    const x = i % N, y = Math.floor(i / N); let sum = 0;
    for (const [dx, dy] of DIRS) for (let s = -4; s <= 0; s++) {
      let k = 1;
      for (let j = s; j < s + 5; j++) { if (!j) continue; const v = at(b, x + dx * j, y + dy * j); if (v === p) k++; else if (v) { k = 0; break; } }
      sum += WEIGHT[k];
    }
    return sum;
  }
  function near(b) {
    const out = [];
    for (let i = 0; i < 225; i++) { if (b[i]) continue; const x = i % N, y = Math.floor(i / N); let ok = false; for (let v = -2; v <= 2 && !ok; v++) for (let u = -2; u <= 2; u++) if (at(b, x + u, y + v) > 0) { ok = true; break; } if (ok) out.push(i); }
    return out;
  }
  const wins = (b, i, p) => { const x = i % N, y = Math.floor(i / N), out = new Set(); for (const [dx, dy] of DIRS) for (let k = -4; k <= 4; k++) if (at(b, x + dx * k, y + dy * k) === 0) { const j = i + k * (dx + dy * N); if (five(b, j, p)) out.add(j); } return [...out]; };
  // 사(四)를 계속 불러서 이기는 수순 찾기
  function force(b, p, depth, budget, must = null) {
    if (!depth || budget.n <= 0) return -1;
    for (const i of must ?? near(b)) {
      if (budget.n-- <= 0) return -1;
      if (five(b, i, p)) return i;
      b[i] = p; const w = wins(b, i, p); let ok = w.length > 1;
      if (w.length === 1) { const j = w[0], q = 3 - p; if (!five(b, j, q)) { b[j] = q; const threat = wins(b, j, q); if (threat.length < 2) ok = force(b, p, depth - 1, budget, threat.length ? threat : null) >= 0; b[j] = 0; } }
      b[i] = 0; if (ok) return i;
    }
    return -1;
  }
  function pick(b, p, level) {
    const q = 3 - p, c = near(b); if (!c.length) return b[112] ? b.indexOf(0) : 112;
    const win = c.find((i) => five(b, i, p)); if (win !== undefined) return win;
    const block = c.find((i) => five(b, i, q)); if (block !== undefined) return block;
    const guard = level ? .9 : .3;
    const ranked = c.map((i) => ({ i, s: (shape(b, i, p) + shape(b, i, q) * guard) * (1 + Math.random() * (level ? .04 : 2)) })).sort((a, z) => z.s - a.s);
    if (level < 2) return ranked[0].i;
    const f = force(b, p, 8, { n: 40000 }); if (f >= 0) return f;
    // 두고 나서 상대가 몰아칠 수 있는 자리는 버리고, 내가 다음에 몰아칠 수 있는 자리는 높이 친다
    let best = ranked[0].i, top = -Infinity;
    for (const { i, s } of ranked.slice(0, 12)) {
      b[i] = p;
      const must = wins(b, i, p), forced = must.length ? must : null;
      let v = s;
      if (force(b, q, 6, { n: 8000 }, forced) >= 0) v -= 1e6;
      else {
        if (!forced && force(b, p, 5, { n: 5000 }) >= 0) v += 3000;
        v -= .5 * Math.max(...(forced ?? near(b)).map((j) => shape(b, j, q) + shape(b, j, p) * .9));
      }
      b[i] = 0;
      if (v > top) { top = v; best = i; }
    }
    return best;
  }
  return { N, five, pick };
})();
register({
  id: 'omok', name: '오목', kind: '컴퓨터와 대결', color: C.white, score: 'sum', format: (v) => v + '승', levels: ['쉬움', '보통', '어려움'],
  help: '검은 돌이 나예요. 가로, 세로, 대각선으로 다섯 개를 먼저 이으면 이겨요. 손가락으로는 누른 채 자리를 맞추고 떼면 놓여요. 금지 수는 없어요.',
  art: `<path d="M20 0v80M44 0v80M68 0v80M92 0v80M0 16h120M0 40h120M0 64h120" stroke="${C.ink}" stroke-width="2"/><g stroke="${C.ink}" stroke-width="3"><g fill="${C.ink}"><circle cx="20" cy="64" r="9"/><circle cx="44" cy="40" r="9"/><circle cx="68" cy="16" r="9"/></g><g fill="#fff"><circle cx="44" cy="64" r="9"/><circle cx="68" cy="40" r="9"/><circle cx="92" cy="16" r="9"/></g></g>`,
  start(ctx) {
    const N = 15, S = 26, W = N * S, { c, g, pos } = ctx.canvas(W, W, '오목판', 400);
    const b = Array(225).fill(0), log = []; let turn = 1, ghost = -1, line = null, down = false;
    const undo = ctx.el('button', 'btn'); undo.textContent = '한 수 무르기';
    undo.onclick = () => { if (turn !== 1 || ctx.over || log.length < 2) return; b[log.pop()] = 0; b[log.pop()] = 0; draw(); };
    const show = () => ctx.stat({ 차례: turn === 1 ? '나' : '컴퓨터' });
    const find = (e) => { const [x, y] = pos(e).map((v) => Math.floor(v / S)); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
    function stone(i, p, alpha = 1) { g.globalAlpha = alpha; g.beginPath(); g.arc(i % N * S + S / 2, Math.floor(i / N) * S + S / 2, S / 2 - 2, 0, 7); g.fillStyle = p === 1 ? C.ink : C.white; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); g.globalAlpha = 1; }
    function draw() {
      g.fillStyle = C.yellow; g.fillRect(0, 0, W, W); g.fillStyle = C.ink;
      for (let i = 0; i < N; i++) { g.fillRect(S / 2, i * S + S / 2 - .5, W - S, 1); g.fillRect(i * S + S / 2 - .5, S / 2, 1, W - S); }
      for (const y of [3, 7, 11]) for (const x of [3, 7, 11]) g.fillRect(x * S + S / 2 - 3, y * S + S / 2 - 3, 6, 6);
      b.forEach((p, i) => { if (p) stone(i, p); });
      const mark = (i) => { g.fillStyle = C.red; g.fillRect(i % N * S + S / 2 - 4, Math.floor(i / N) * S + S / 2 - 4, 8, 8); };
      if (line) line.forEach(mark); else if (log.length) mark(log.at(-1));
      if (ghost >= 0 && turn === 1 && !ctx.over) {
        if (!b[ghost]) stone(ghost, 1, .5);
        g.strokeStyle = C.red; g.lineWidth = 2; g.strokeRect(ghost % N * S + 1, Math.floor(ghost / N) * S + 1, S - 2, S - 2);
      }
    }
    function put(i) {
      b[i] = turn; log.push(i); beep(turn === 1 ? 330 : 250, .05, 'triangle'); line = Omok.five(b, i, turn);
      const me = turn === 1;
      if (line) ctx.finish(me ? { title: '이겼어요!', text: `${log.length}수 만에 끝났어요.`, value: 1, win: true } : { title: '컴퓨터가 이겼어요', text: '붉은 표시가 다섯 줄이에요.' });
      else if (log.length === 225) ctx.finish({ title: '비겼어요' });
      else turn = 3 - turn;
      draw(); show();
    }
    function play(i) { if (i < 0 || b[i] || turn !== 1 || ctx.over) return; put(i); if (!ctx.over) reply(); }
    function reply() { ctx.after(280, () => put(Omok.pick(b, 2, ctx.level))); }
    ctx.on(c, 'pointerdown', (e) => { if (e.button) return; down = true; c.setPointerCapture(e.pointerId); ghost = find(e); draw(); });
    ctx.on(c, 'pointermove', (e) => { const i = find(e); if (i !== ghost && (down || e.pointerType === 'mouse')) { ghost = i; draw(); } });
    ctx.on(c, 'pointerup', (e) => { if (!down) return; down = false; const i = find(e); if (e.pointerType !== 'mouse') ghost = -1; play(i); draw(); });
    ctx.on(c, 'pointercancel', () => { down = false; ghost = -1; draw(); });
    ctx.on(c, 'pointerleave', () => { if (!down) { ghost = -1; draw(); } });
    ctx.on(window, 'keydown', (e) => {
      if (e.key.startsWith('Arrow')) { e.preventDefault(); const [dx, dy] = ARROWS[e.key]; if (ghost < 0) ghost = 112; else { const x = ghost % N + dx, y = Math.floor(ghost / N) + dy; if (x >= 0 && y >= 0 && x < N && y < N) ghost = y * N + x; } draw(); }
      else if ((e.key === 'Enter' || e.key === ' ') && ghost >= 0 && !ctx.over && !e.target.closest('button,a')) { e.preventDefault(); play(ghost); }
    });
    if (ctx.saved) { for (const i of ctx.saved.log) { b[i] = turn; log.push(i); turn = 3 - turn; } if (turn === 2) reply(); }
    ctx.autosave(() => log.length > 0 && { log });
    draw(); show();
  },
});
