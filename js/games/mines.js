'use strict';
register({
  id: 'mines', name: '지뢰 찾기', kind: '추리', color: C.sky, score: 'low', format: clock, levels: ['쉬움', '보통', '어려움'],
  help: '숫자는 둘레 여덟 칸에 있는 지뢰 수예요. 지뢰 같은 칸은 오른쪽 클릭이나 길게 누르기로 깃발을 꽂아요. 깃발을 다 꽂은 숫자를 누르면 나머지 둘레가 열려요.',
  art: `<path d="M12 8h30v30H12zM45 8h30v30H45zM45 41h30v30H45z" fill="#fff"/><path d="M78 8h30v30H78zM12 41h30v30H12zM78 41h30v30H78z" fill="${C.ink}"/><g font-size="22" font-weight="800" text-anchor="middle"><text x="27" y="31" fill="#2457c5">1</text><text x="60" y="31" fill="#1c7a4a">2</text><text x="60" y="64" fill="${C.red}">3</text></g><path d="M91 48h3v17h-3z" fill="#fff"/><path d="M94 48l10 5-10 5z" fill="${C.yellow}"/>`,
  start(ctx) {
    const [cols, rows, total] = [[9, 9, 10], [10, 13, 20], [12, 18, 40]][ctx.level], n = cols * rows;
    const NUM = ['', '#2457c5', '#1c7a4a', C.red, '#7a2d91', '#8a3b00', '#00697a', C.ink, C.ink];
    const FLAG = `<svg viewBox="0 0 20 20"><path d="M5 1h3v18H5z" fill="${C.ink}"/><path d="M8 1l10 5-10 5z" fill="${C.red}"/></svg>`;
    const MINE = `<svg viewBox="0 0 20 20" fill="${C.ink}"><circle cx="10" cy="10" r="6"/><path d="M9 0h2v20H9zM0 9h20v2H0z"/><path d="M7 7h2v2H7z" fill="#fff"/></svg>`;
    const box = ctx.el('div', 'grid mines'); box.style.gridTemplateColumns = `repeat(${cols},1fr)`; box.style.setProperty('--w', `max(300px, min(${cols * 42}px, calc((100dvh - 290px) * ${cols / rows})))`);
    const cells = Array.from({ length: n }, () => ctx.el('button', '', box));
    const mode = ctx.el('button', 'btn');
    let mine = null, open = Array(n).fill(false), flag = Array(n).fill(false), time = 0, flagMode = false, touch = false, long = false, timer;
    const near = (i) => { const x = i % cols, y = Math.floor(i / cols), out = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < cols && y + b >= 0 && y + b < rows) out.push(i + a + b * cols); return out; };
    const count = (i) => near(i).filter((j) => mine[j]).length;
    const show = () => ctx.stat({ '남은 지뢰': total - flag.filter(Boolean).length, 시간: clock(time) });
    const label = (i, s) => cells[i].setAttribute('aria-label', `${Math.floor(i / cols) + 1}행 ${i % cols + 1}열, ${s}`);
    const drawMode = () => { mode.textContent = flagMode ? '누르면 깃발 꽂기' : '누르면 칸 열기'; mode.setAttribute('aria-pressed', flagMode); };
    mode.onclick = () => { flagMode = !flagMode; drawMode(); }; drawMode();
    cells.forEach((_, i) => label(i, '닫힘'));
    function lay(first) {
      const safe = new Set([first, ...near(first)]);
      mine = Array(n).fill(false); shuffle([...Array(n).keys()].filter((i) => !safe.has(i))).slice(0, total).forEach((i) => { mine[i] = true; });
      tick();
    }
    function tick() { ctx.seconds((s) => { time = s; show(); }, time); }
    function paint(i) { const k = count(i); cells[i].classList.add('open'); cells[i].textContent = k || ''; cells[i].style.color = NUM[k]; label(i, k ? `둘레 지뢰 ${k}` : '빈칸'); return k; }
    function toggle(i) { if (ctx.over || open[i]) return; flag[i] = !flag[i]; cells[i].innerHTML = flag[i] ? FLAG : ''; label(i, flag[i] ? '깃발' : '닫힘'); beep(flag[i] ? 500 : 350); show(); }
    function reveal(list) {
      const stack = [...list];
      while (stack.length) {
        const i = stack.pop(); if (open[i] || flag[i]) continue;
        if (mine[i]) { mine.forEach((m, j) => { if (m && !flag[j]) cells[j].innerHTML = MINE; }); cells[i].classList.add('boom'); return ctx.finish({ title: '지뢰를 밟았어요', text: '이번 판은 기록에 남지 않아요.' }); }
        open[i] = true; const k = paint(i);
        if (!k) stack.push(...near(i));
      }
      beep(260, .04);
      if (open.filter(Boolean).length === n - total) { mine.forEach((m, j) => { if (m) { flag[j] = true; cells[j].innerHTML = FLAG; } }); show(); ctx.finish({ title: '지뢰를 모두 찾았어요!', text: `${clock(time)} 걸렸어요.`, value: Math.max(1, time), win: true }); }
    }
    const idx = (e) => cells.indexOf(e.target.closest('button'));
    ctx.on(box, 'click', (e) => {
      const i = idx(e); if (long) { long = false; return; } if (i < 0 || ctx.over) return;
      if (open[i]) { const a = near(i), k = count(i); if (k && a.filter((j) => flag[j]).length === k) reveal(a.filter((j) => !open[j])); return; }
      if (flagMode) return toggle(i);
      if (flag[i]) return;
      if (!mine) lay(i); reveal([i]);
    });
    ctx.on(box, 'contextmenu', (e) => { e.preventDefault(); if (!touch && idx(e) >= 0) toggle(idx(e)); });
    ctx.on(box, 'pointerdown', (e) => { touch = e.pointerType !== 'mouse'; long = false; clearTimeout(timer); const i = idx(e); if (touch && i >= 0) timer = ctx.after(380, () => { long = true; toggle(i); navigator.vibrate?.(20); }); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) ctx.on(box, ev, () => clearTimeout(timer));
    ctx.on(window, 'keydown', (e) => { long = false; touch = false; const i = cells.indexOf(document.activeElement); if (e.key.toLowerCase() === 'f' && !e.ctrlKey && i >= 0) toggle(i); });
    if (ctx.saved) {
      ({ mine, open, flag, time } = ctx.saved);
      cells.forEach((e, i) => { if (open[i]) paint(i); else if (flag[i]) { e.innerHTML = FLAG; label(i, '깃발'); } });
      tick();
    }
    ctx.autosave(() => mine && { mine, open, flag, time });
    ctx.gridKeys(cells, cols); show();
  },
});
