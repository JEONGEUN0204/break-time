'use strict';
register({
  id: 'reaction', name: '반응 속도', kind: '순발력', color: C.sky, score: 'low', format: (v) => v + 'ms',
  help: '빨간 판이 초록으로 바뀌는 순간 누르세요. 다섯 번 재서 평균을 내요. 스페이스 키도 돼요.',
  art: `<path d="M8 12h48v56H8z" fill="${C.red}"/><path d="M64 12h48v56H64z" fill="#1c7a4a"/><path d="M92 20L76 44h11l-4 17 17-24H89z" fill="${C.yellow}"/>`,
  start(ctx) {
    const pad = ctx.el('button', 'react'), times = ctx.saved?.times ?? []; let state = 'idle', t0 = 0, timer;
    const show = () => ctx.stat({ 횟수: `${times.length}/5`, 방금: times.length ? times.at(-1) + 'ms' : '없음' });
    const set = (s, text) => { state = s; pad.className = 'react ' + s; pad.textContent = text; };
    function arm() { set('wait', '초록이 되면 누르세요'); timer = ctx.after(1200 + Math.random() * 2600, () => { set('go', '지금!'); t0 = 0; requestAnimationFrame((t) => { t0 = t; }); }); }
    function hit(now) {
      if (ctx.over) return;
      if (state === 'idle') return arm();
      if (state === 'wait') { clearTimeout(timer); beep(160, .15); return set('idle', '너무 빨랐어요\n눌러서 이번 회 다시'); }
      const ms = t0 ? Math.round(now - t0) : 0;
      if (ms < 80) { beep(160, .15); return set('idle', '미리 누른 것 같아요\n눌러서 이번 회 다시'); } // 사람이 보고 누를 수 없는 속도
      times.push(ms); beep(700); show();
      if (times.length < 5) return set('idle', `${times.at(-1)}ms\n눌러서 다음 회`);
      const avg = Math.round(times.reduce((a, b) => a + b) / 5); set('idle', `평균 ${avg}ms\n${times.join(', ')}`);
      ctx.finish({ title: `평균 ${avg}ms`, text: avg < 220 ? '아주 빨라요.' : avg < 300 ? '빠른 편이에요.' : '손을 풀고 한 번 더 해 보세요.', value: avg, win: true });
    }
    ctx.on(pad, 'pointerdown', (e) => hit(e.timeStamp));
    ctx.on(window, 'keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !ctx.over && !e.target.closest('.bar')) { e.preventDefault(); if (!e.repeat) hit(e.timeStamp); } });
    set('idle', times.length ? `${times.length}번 쟀어요\n눌러서 이어하기` : '눌러서 시작'); show();
    ctx.autosave(() => times.length > 0 && { times });
  },
});
