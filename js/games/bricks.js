'use strict';
register({
  id: 'bricks', name: '벽돌 깨기', kind: '손놀림', color: C.white, score: 'high', format: (v) => v + '점',
  help: '마우스나 손가락을 좌우로 움직여 공을 받아요. 받침대 가장자리에 맞추면 공이 비스듬히 튀어요. 왼쪽, 오른쪽 방향키도 돼요.',
  art: [C.red, C.orange, C.sky].map((f, r) => [0, 1, 2, 3].map((i) => r === 2 && i === 2 ? '' : `<path d="M${10 + i * 26} ${8 + r * 13}h23v10h-23z" fill="${f}"/>`).join('')).join('') + `<circle cx="74" cy="54" r="5" fill="${C.ink}"/><path d="M42 68h36v7H42z" fill="${C.ink}"/>`,
  start(ctx) {
    const W = 360, H = 460, R = 7, PY = H - 28, { c, g, pos } = ctx.canvas(W, H, '벽돌 깨기 놀이판');
    const COLS = 7, BW = (W - 8) / COLS, BH = 20, FILL = [C.red, C.orange, C.yellow, C.green, C.sky, C.pink];
    let bricks, px = W / 2, pw = 76, ball, stuck = true, lives = 3, score = 0, stage = 0, speed; const held = {};
    const show = () => ctx.stat({ 점수: score, 공: lives, 단계: stage });
    function reset() { stuck = true; ball = { x: px, y: PY - R, vx: 0, vy: 0 }; }
    function next() {
      stage++; speed = Math.min(480, 335 + stage * 25); pw = Math.max(52, 80 - stage * 4); bricks = [];
      const rows = Math.min(8, 3 + stage);
      for (let r = 0; r < rows; r++) for (let i = 0; i < COLS; i++) {
        if (stage % 3 === 2 && (r + i) % 2) continue;
        if (stage % 3 === 0 && i === 3) continue;
        bricks.push({ x: 4 + i * BW, y: 36 + r * BH, f: FILL[r % 6] });
      }
      reset(); show();
    }
    function launch() { if (!stuck || ctx.over) return; stuck = false; const a = (Math.random() - .5) * .9; ball.vx = Math.sin(a) * speed; ball.vy = -Math.cos(a) * speed; beep(440); }
    const move = (x) => { px = Math.max(pw / 2, Math.min(W - pw / 2, x)); };
    ctx.on(window, 'pointermove', (e) => move(pos(e)[0]));
    ctx.on(c, 'pointerdown', (e) => { move(pos(e)[0]); if (e.pointerType === 'mouse') launch(); });
    ctx.on(c, 'pointerup', (e) => { if (e.pointerType !== 'mouse') launch(); });
    ctx.on(window, 'keydown', (e) => { held[e.key] = true; if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key) && !ctx.over) e.preventDefault(); if (e.key === ' ' && !e.repeat) launch(); });
    ctx.on(window, 'keyup', (e) => { held[e.key] = false; });
    ctx.on(window, 'blur', () => { for (const k in held) held[k] = false; });
    function advance(dt) {
      const b = ball; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
      if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y > PY - R && b.y < PY + 8 && Math.abs(b.x - px) < pw / 2 + R) {
        speed = Math.min(560, speed * 1.012);
        const a = Math.max(-1, Math.min(1, (b.x - px) / (pw / 2))) * 1.05;
        b.vx = Math.sin(a) * speed; b.vy = -Math.cos(a) * speed; b.y = PY - R; beep(300);
      }
      const i = bricks.findIndex((k) => { const dx = b.x - Math.max(k.x, Math.min(b.x, k.x + BW)), dy = b.y - Math.max(k.y, Math.min(b.y, k.y + BH)); return dx * dx + dy * dy < R * R; });
      if (i >= 0) {
        const [k] = bricks.splice(i, 1), ox = (BW / 2 + R) - Math.abs(b.x - k.x - BW / 2), oy = (BH / 2 + R) - Math.abs(b.y - k.y - BH / 2);
        if (ox < oy) b.vx = Math.abs(b.vx) * Math.sign(b.x - k.x - BW / 2); else b.vy = Math.abs(b.vy) * (Math.sign(b.y - k.y - BH / 2) || 1);
        score += 10; ctx.live(score); beep(620); show();
        if (!bricks.length) { tune(523, 784); next(); }
      }
      if (b.y > H + R) { lives--; show(); if (!lives) ctx.finish({ title: '공을 다 썼어요', text: `${stage}단계, ${score}점.`, value: score }); else beep(160, .2); reset(); }
    }
    if (ctx.saved) { ({ bricks, px, pw, lives, score, stage, speed } = ctx.saved); reset(); show(); } else next();
    ctx.autosave(() => (score || lives < 3) && { bricks, px, pw, lives, score, stage, speed });
    ctx.loop((dt) => {
      if (!ctx.over) {
        if (held.ArrowLeft) move(px - 420 * dt); if (held.ArrowRight) move(px + 420 * dt);
        if (stuck) ball.x = px; else { const n = Math.ceil(speed * dt / 4) || 1; for (let i = 0; i < n && !stuck; i++) advance(dt / n); }
      }
      g.fillStyle = C.white; g.fillRect(0, 0, W, H);
      for (const k of bricks) { g.fillStyle = k.f; g.fillRect(k.x + 1, k.y + 1, BW - 2, BH - 2); }
      g.fillStyle = C.ink; g.fillRect(px - pw / 2, PY, pw, 10);
      g.beginPath(); g.arc(ball.x, ball.y, R, 0, 7); g.fill();
      if (stuck && !ctx.over) banner(g, W, H + 80, '눌러서 공 띄우기');
    });
  },
});
