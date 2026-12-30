'use strict';
// 빈칸은 0. limit개까지 풀이 수를 센다.
function sudokuSolve(b, limit, order = [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
  const row = Array(9).fill(0), col = Array(9).fill(0), box = Array(9).fill(0), k = (i) => Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3);
  b.forEach((v, i) => { if (v) { const m = 1 << v; row[Math.floor(i / 9)] |= m; col[i % 9] |= m; box[k(i)] |= m; } });
  let found = 0, first = null;
  (function go() {
    let at = -1, bestN = 10, used = 0;
    for (let i = 0; i < 81; i++) if (!b[i]) { const u = row[Math.floor(i / 9)] | col[i % 9] | box[k(i)]; let c = 0; for (let v = 1; v < 10; v++) if (!(u >> v & 1)) c++; if (c < bestN) { bestN = c; at = i; used = u; if (c < 2) break; } }
    if (at < 0) { found++; first ??= [...b]; return; }
    const r = Math.floor(at / 9), c = at % 9;
    for (const v of order) if (!(used >> v & 1)) {
      const m = 1 << v; b[at] = v; row[r] |= m; col[c] |= m; box[k(at)] |= m;
      go(); b[at] = 0; row[r] ^= m; col[c] ^= m; box[k(at)] ^= m;
      if (found >= limit) return;
    }
  })();
  return { found, first };
}
function sudokuMake(givens) {
  const seed = Array(81).fill(0); shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).forEach((v, i) => { seed[i] = v; });
  shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).some((v) => v !== seed[0] && v !== seed[1] && v !== seed[2] && (seed[9] = v));
  const full = sudokuSolve(seed, 1, shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])).first, p = [...full];
  let left = 81;
  for (const i of shuffle([...Array(81).keys()])) { if (left <= givens) break; const v = p[i]; p[i] = 0; if (sudokuSolve([...p], 2).found > 1) p[i] = v; else left--; }
  return p;
}
register({
  id: 'sudoku', name: '스도쿠', kind: '논리', color: C.yellow, score: 'low', format: clock, levels: ['쉬움', '보통', '어려움'],
  help: '가로줄, 세로줄, 굵은 네모마다 1부터 9까지 한 번씩 들어가요. 칸을 고르고 숫자를 누르세요. 겹치는 숫자는 빨갛게 보여요.',
  art: `<path d="M24 4h72v72H24z" fill="#fff"/><path d="M48 4v72M72 4v72M24 28h72M24 52h72" stroke="${C.ink}" stroke-width="3"/><path d="M50 30h20v20H50z" fill="${C.sky}"/><g font-size="18" font-weight="800" text-anchor="middle" fill="${C.ink}"><text x="36" y="23">5</text><text x="84" y="23">3</text><text x="60" y="47">7</text><text x="36" y="71">1</text><text x="84" y="71">9</text></g>`,
  start(ctx) {
    const old = ctx.saved, puzzle = old?.puzzle ?? sudokuMake([42, 34, 28][ctx.level]), v = [...(old?.v ?? puzzle)], memo = v.map((_, i) => new Set(old?.memo[i]));
    const box = ctx.el('div', 'grid sudoku'); box.style.gridTemplateColumns = 'repeat(9,1fr)'; box.style.setProperty('--w', 'max(300px, min(460px, calc(100dvh - 400px)))');
    const cells = v.map((_, i) => { const e = ctx.el('button', '', box); if (i % 9 === 2 || i % 9 === 5) e.classList.add('br'); if ([2, 5].includes(Math.floor(i / 9))) e.classList.add('bb'); return e; });
    const pad = ctx.el('div', 'pad'), nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => { const b = ctx.el('button', 'btn', pad); b.textContent = k; b.onclick = () => put(k); return b; });
    const row = ctx.el('div', 'row'), memoBtn = ctx.el('button', 'btn', row), erase = ctx.el('button', 'btn', row);
    let sel = puzzle.indexOf(0), memoOn = false, time = old?.time ?? 0, begun = !!old;
    erase.textContent = '지우기'; erase.onclick = () => put(0);
    memoBtn.onclick = () => { memoOn = !memoOn; draw(); };
    const peer = (a, b) => a !== b && (Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || (Math.floor(a / 27) === Math.floor(b / 27) && Math.floor(a % 9 / 3) === Math.floor(b % 9 / 3)));
    const clash = (i) => v[i] && v.some((x, j) => x === v[i] && peer(i, j));
    function draw() {
      cells.forEach((e, i) => {
        e.classList.toggle('given', !!puzzle[i]); e.classList.toggle('sel', i === sel); e.classList.toggle('same', i !== sel && !!v[i] && v[i] === v[sel]); e.classList.toggle('bad', !!clash(i));
        if (v[i] || !memo[i].size) e.textContent = v[i] || '';
        else e.innerHTML = `<span class="memo">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<span>${memo[i].has(k) ? k : ''}</span>`).join('')}</span>`;
        e.setAttribute('aria-label', `${Math.floor(i / 9) + 1}행 ${i % 9 + 1}열, ${v[i] || (memo[i].size ? '메모 ' + [...memo[i]].sort().join(' ') : '빈칸')}`);
      });
      nums.forEach((b, i) => { b.disabled = v.filter((x) => x === i + 1).length >= 9; });
      memoBtn.textContent = memoOn ? '메모 켜짐' : '메모 꺼짐'; memoBtn.setAttribute('aria-pressed', memoOn);
    }
    const show = () => ctx.stat({ 빈칸: v.filter((x) => !x).length, 시간: clock(time) });
    function put(k) {
      if (ctx.over || puzzle[sel]) return;
      if (!k) { v[sel] = 0; memo[sel].clear(); }
      else if (memoOn) { if (v[sel]) return; memo[sel].has(k) ? memo[sel].delete(k) : memo[sel].add(k); }
      else { v[sel] = v[sel] === k ? 0 : k; if (v[sel]) memo.forEach((m, i) => { if (peer(i, sel)) m.delete(k); }); }
      begun = true; beep(clash(sel) ? 180 : 440, .05); draw(); show();
      if (v.every(Boolean) && !v.some((_, i) => clash(i))) ctx.finish({ title: '다 풀었어요!', text: `${clock(time)} 걸렸어요.`, value: Math.max(1, time), win: true });
    }
    cells.forEach((e, i) => { e.onclick = () => { sel = i; draw(); }; });
    ctx.gridKeys(cells, 9, (i) => { sel = i; draw(); });
    ctx.on(window, 'keydown', (e) => { if (e.ctrlKey || e.metaKey) return; if (/^[1-9]$/.test(e.key)) put(+e.key); else if (['Backspace', 'Delete', '0'].includes(e.key)) put(0); else if (e.key.toLowerCase() === 'm') { memoOn = !memoOn; draw(); } });
    ctx.seconds((s) => { time = s; show(); }, time);
    ctx.autosave(() => begun && { puzzle, v, memo: memo.map((m) => [...m]), time });
    draw(); show();
  },
});
