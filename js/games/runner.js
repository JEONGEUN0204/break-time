'use strict';
register({
  id: 'runner', name: '지우개 달리기', kind: '타이밍', color: C.pink, score: 'high', format: (v) => v + 'm',
  help: '화면을 누르거나 스페이스 키로 연필을 뛰어넘어요. 길게 누르면 더 높이 떠요. 갈수록 빨라져요.',
  art: `<path d="M0 68h120v4H0z" fill="${C.ink}"/><path d="M24 22h26v13H24z" fill="${C.white}"/><path d="M24 35h26v15H24z" fill="#2f6be0"/><path d="M40 27h4v4h-4z" fill="${C.ink}"/><path d="M80 68V40l6-12 6 12v28z" fill="${C.yellow}"/><path d="M83 34l3-6 3 6z" fill="${C.ink}"/><path d="M97 68V52l5-10 5 10v16z" fill="${C.green}"/><path d="M99.500 47l2.500-5 2.500 5z" fill="${C.ink}"/>`,
  start(ctx) {
    const W = 480, H = 300, GY = 246, { c, g } = ctx.canvas(W, H, '지우개 달리기 놀이판');
    const P = { x: 64, y: GY, vy: 0, w: 28, h: 38 }, FILL = [C.yellow, C.green, C.orange, C.sky];
    let going = false, dist = 0, speed = 250, obs = [], gap = 260, hold = false, t = 0;
    const press = () => { if (ctx.over) return; going = true; hold = true; if (P.y >= GY) { P.vy = -640; beep(420, .08); } };
    if (ctx.saved) ({ dist, t } = ctx.saved);
    ctx.autosave(() => dist > 0 && { dist, t });
    ctx.stat({ 거리: Math.floor(dist / 50) + 'm' });
    ctx.on(c, 'pointerdown', press); ctx.on(window, 'pointerup', () => { hold = false; }); ctx.on(window, 'pointercancel', () => { hold = false; });
    ctx.on(window, 'keydown', (e) => { if (e.key === ' ' || e.key === 'ArrowUp') { if (!ctx.over) e.preventDefault(); if (!e.repeat) press(); } });
    ctx.on(window, 'keyup', () => { hold = false; });
    ctx.loop((dt) => {
      if (going && !ctx.over) {
        t += dt; speed = Math.min(560, 250 + t * 6); dist += speed * dt;
        P.vy += (hold && P.vy < 0 ? 1700 : 2900) * dt; P.y = Math.min(GY, P.y + P.vy * dt); if (P.y >= GY) P.vy = 0;
        gap -= speed * dt;
        if (gap <= 0) {
          const n = 1 + rand(t > 12 ? 3 : 2);
          for (let i = 0; i < n; i++) obs.push({ x: W + 10 + i * 19, h: 30 + rand(26), f: FILL[rand(4)] });
          gap = n * 19 + speed * (.78 + Math.random() * .7) + 50;
        }
        for (const o of obs) o.x -= speed * dt;
        obs = obs.filter((o) => o.x > -30);
        ctx.live(Math.floor(dist / 50)); ctx.stat({ 거리: Math.floor(dist / 50) + 'm' });
        // 연필 끝은 뾰족하니 조금 너그럽게 판정
        if (obs.some((o) => o.x + 4 < P.x + P.w - 3 && o.x + 13 > P.x + 3 && P.y > GY - o.h + 6)) { const m = Math.floor(dist / 50); ctx.finish({ title: '연필에 걸렸어요', text: `${m}m 달렸어요.`, value: m }); }
      }
      g.fillStyle = C.white; g.fillRect(0, 0, W, H);
      g.fillStyle = '#cfe6f5'; for (let y = 38; y < GY; y += 34) g.fillRect(0, y, W, 2);
      g.fillStyle = C.pink; g.fillRect(((-dist * .3) % W + W) % W, 0, 2, GY);
      g.fillStyle = C.ink; g.fillRect(0, GY, W, 4);
      for (let i = 0; i < 14; i++) { const x = ((i * 40 - dist) % 560 + 560) % 560 - 40; g.fillRect(x, GY + 14 + i % 3 * 9, 14, 3); }
      for (const o of obs) {
        const y = GY - o.h; g.fillStyle = o.f; g.beginPath(); g.moveTo(o.x, GY); g.lineTo(o.x, y + 16); g.lineTo(o.x + 8.5, y); g.lineTo(o.x + 17, y + 16); g.lineTo(o.x + 17, GY); g.fill();
        g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(o.x + 5, y + 7); g.lineTo(o.x + 8.5, y); g.lineTo(o.x + 12, y + 7); g.fill();
      }
      const air = P.y < GY, y = P.y - P.h; g.save(); g.translate(P.x + P.w / 2, y + P.h / 2); g.rotate(air ? Math.max(-.2, Math.min(.2, P.vy / 2500)) : going && !ctx.over ? Math.sin(t * 22) * .05 : 0); g.translate(-P.w / 2, -P.h / 2);
      g.fillStyle = C.white; g.fillRect(0, 0, P.w, P.h); g.fillStyle = '#2f6be0'; g.fillRect(0, 18, P.w, P.h - 18); g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(0, 0, P.w, P.h - 1);
      g.fillStyle = C.ink; if (ctx.over) { g.fillRect(16, 9, 8, 3); } else g.fillRect(18, 7, 4, 6); g.restore();
      if (!going) banner(g, W, H - 60, dist ? '눌러서 이어 달리기' : '눌러서 출발');
    });
  },
});
