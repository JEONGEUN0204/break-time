'use strict';
register({
  id: 'snake', name: '뱀 키우기', kind: '방향 조종', color: C.green, score: 'high', format: (v) => v + '점',
  help: '방향키나 화면 밀기로 움직여요. 사과를 먹으면 길어지고 조금씩 빨라져요. 벽과 내 몸은 피하세요.',
  art: `<path d="M18 58h44V30h30" fill="none" stroke="${C.ink}" stroke-width="13"/><path d="M92 23.500h4v3h-4zM92 31h4v3h-4z" fill="#fff"/><path d="M104 54h12v12h-12z" fill="${C.red}"/>`,
  start(ctx) {
    const N = 17, S = 24, W = N * S, { c, g } = ctx.canvas(W, W, '뱀 키우기 놀이판');
    let body = [[6, 8], [5, 8], [4, 8]], dir = [1, 0], queue = [], apple, score = 0, acc = 0, going = false;
    const hit = (x, y, list) => list.some((p) => p[0] === x && p[1] === y);
    const place = () => { const free = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!hit(x, y, body)) free.push([x, y]); apple = free.length ? free[rand(free.length)] : null; };
    place(); apple = [12, 8];
    const old = ctx.saved; let begun = !!old;
    if (old) ({ body, dir, apple, score } = old);
    ctx.autosave(() => begun && { body, dir, apple, score });
    ctx.stat({ 점수: score });
    ctx.directions(c, (x, y) => {
      if (ctx.over) return;
      const last = queue.at(-1) ?? dir;
      if (!going) { if (x === -dir[0] && y === -dir[1]) return; going = begun = true; }
      if (queue.length < 3 && x !== -last[0] && y !== -last[1]) queue.push([x, y]);
    });
    function step() {
      dir = queue.shift() ?? dir;
      const x = body[0][0] + dir[0], y = body[0][1] + dir[1], eat = apple && x === apple[0] && y === apple[1];
      if (x < 0 || y < 0 || x >= N || y >= N || hit(x, y, eat ? body : body.slice(0, -1))) { going = false; return ctx.finish({ title: '부딪혔어요', text: `${score}점.`, value: score }); }
      body.unshift([x, y]);
      if (!eat) return void body.pop();
      score++; ctx.live(score); beep(520 + score * 8); ctx.stat({ 점수: score }); place();
      if (!apple) { going = false; ctx.finish({ title: '판을 가득 채웠어요!', value: score, win: true }); }
    }
    ctx.loop((dt) => {
      if (going) { acc += dt; const gap = Math.max(0.07, 0.15 - score * 0.002); while (acc > gap && going) { acc -= gap; step(); } }
      g.fillStyle = C.white; g.fillRect(0, 0, W, W);
      g.fillStyle = '#e4f7ec'; for (let i = 0; i < N * N; i += 2) g.fillRect(i % N * S, Math.floor(i / N) * S, S, S);
      if (apple) { g.fillStyle = C.red; g.fillRect(apple[0] * S + 4, apple[1] * S + 5, S - 8, S - 8); g.fillStyle = '#1c7a4a'; g.fillRect(apple[0] * S + 11, apple[1] * S + 1, 4, 6); }
      g.fillStyle = ctx.over ? '#7d85ad' : C.ink;
      body.forEach(([x, y], i) => {
        g.fillRect(x * S + 2, y * S + 2, S - 4, S - 4);
        const p = body[i + 1]; if (p) g.fillRect(Math.min(x, p[0]) * S + 2, Math.min(y, p[1]) * S + 2, S - 4 + Math.abs(x - p[0]) * S, S - 4 + Math.abs(y - p[1]) * S);
      });
      const [hx, hy] = body[0]; g.fillStyle = C.white;
      for (const k of [-1, 1]) g.fillRect(hx * S + 12 + dir[0] * 4 + dir[1] * k * 5 - 2, hy * S + 12 + dir[1] * 4 + dir[0] * k * 5 - 2, 4, 4);
      if (!going && !ctx.over) banner(g, W, W, begun ? '방향키를 누르거나 밀어서 이어하기' : '방향키를 누르거나 밀어서 시작');
    });
  },
});
