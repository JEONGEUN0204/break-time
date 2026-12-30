'use strict';
register({
  id: 'merge', name: '숫자 합치기', kind: '퍼즐', color: C.orange, score: 'high', format: (v) => v.toLocaleString() + '점',
  help: '방향키나 화면 밀기로 모든 숫자를 한쪽으로 밀어요. 같은 숫자끼리 만나면 합쳐져요. 2048을 만들어 보세요.',
  art: [[16, 8, '2', C.white], [62, 8, '4', C.yellow], [16, 43, '8', C.sky], [62, 43, '16', C.ink]].map(([x, y, n, f]) => `<path d="M${x} ${y}h42v31H${x}z" fill="${f}"/><text x="${x + 21}" y="${y + 23}" text-anchor="middle" font-size="21" font-weight="800" fill="${f === C.ink ? '#fff' : C.ink}">${n}</text>`).join(''),
  start(ctx) {
    const box = ctx.el('div', 'merge'); box.dataset.once = '1';
    const FILL = { 2: '#e6e9f5', 4: C.sky, 8: C.green, 16: C.yellow, 32: C.orange, 64: C.pink, 128: C.red, 256: '#1c7a4a', 512: '#2457c5', 1024: '#7a2d91' };
    let grid = Array.from({ length: 4 }, () => Array(4).fill(null)), score = 0, reached = false;
    function paint(t) {
      t.el.style.setProperty('--r', t.r); t.el.style.setProperty('--c', t.c);
      const s = t.el.firstChild; s.textContent = t.v; s.style.background = FILL[t.v] ?? C.ink; s.style.color = t.v >= 128 ? C.white : C.ink;
      t.el.classList.toggle('long', t.v > 999);
    }
    const pop = (t) => { t.el.classList.remove('pop'); void t.el.offsetWidth; t.el.classList.add('pop'); };
    function spawn(r, c, v) { const el = ctx.el('i', 'pop', box); el.append(document.createElement('span')); paint(grid[r][c] = { r, c, v, el }); }
    function add() {
      const free = []; grid.forEach((row, r) => row.forEach((t, c) => { if (!t) free.push([r, c]); }));
      const [r, c] = free[rand(free.length)]; spawn(r, c, Math.random() < .9 ? 2 : 4);
    }
    const stuck = () => grid.every((row, r) => row.every((t, c) => t && t.v !== row[c + 1]?.v && t.v !== grid[r + 1]?.[c]?.v));
    function move(dx, dy) {
      if (ctx.over) return;
      let moved = false, gain = 0;
      for (let line = 0; line < 4; line++) {
        const at = (i) => dx ? [line, dx > 0 ? 3 - i : i] : [dy > 0 ? 3 - i : i, line];
        const tiles = []; for (let i = 0; i < 4; i++) { const [r, c] = at(i); if (grid[r][c]) tiles.push(grid[r][c]); grid[r][c] = null; }
        let slot = 0, prev = null;
        for (const t of tiles) {
          const join = prev && prev.v === t.v, [r, c] = at(join ? slot - 1 : slot);
          if (t.r !== r || t.c !== c) moved = true;
          t.r = r; t.c = c;
          if (join) { paint(t); ctx.after(110, () => t.el.remove()); prev.v *= 2; gain += prev.v; const p = prev; ctx.after(100, () => { paint(p); pop(p); }); prev = null; }
          else { grid[r][c] = t; t.el.style.setProperty('--r', r); t.el.style.setProperty('--c', c); prev = t; slot++; }
        }
      }
      if (!moved) return;
      score += gain; ctx.live(score); gain ? beep(300 + Math.log2(gain) * 50) : beep(200, .03);
      add(); ctx.stat({ 점수: score.toLocaleString() });
      const top = Math.max(...grid.flat().map((t) => t?.v ?? 0));
      if (top >= 2048 && !reached) { reached = true; tune(523, 659, 784, 1047); $('#help').textContent = '2048을 만들었어요! 막힐 때까지 계속할 수 있어요.'; }
      if (stuck()) ctx.finish({ title: reached ? '2048 달성!' : '더 움직일 곳이 없어요', text: `${score.toLocaleString()}점, 가장 큰 수 ${top}.`, value: score, win: reached });
    }
    $('#help').textContent = this.help;
    if (ctx.saved) { ({ score, reached } = ctx.saved); ctx.saved.cells.forEach((v, i) => { if (v) spawn(Math.floor(i / 4), i % 4, v); }); } else { add(); add(); }
    ctx.autosave(() => score > 0 && { score, reached, cells: grid.flat().map((t) => t?.v ?? 0) });
    ctx.stat({ 점수: score.toLocaleString() }); ctx.directions(box, move);
  },
});
