'use strict';
register({
  id: 'memory', name: '짝 맞추기', kind: '기억력', color: C.green, score: 'low', format: (v) => v + '번', levels: ['16장', '20장', '24장'],
  help: '카드를 두 장씩 뒤집어 같은 그림을 찾아요. 적게 뒤집을수록 좋은 기록이에요.',
  art: `<path d="M12 12h28v36H12zM80 32h28v36H80z" fill="${C.ink}"/><path d="M46 22h28v36H46z" fill="#fff"/><path d="M60 29l3.500 7.500 8 1-6 5.500 1.500 8-7-4-7 4 1.500-8-6-5.500 8-1z" fill="${C.red}"/>`,
  start(ctx) {
    const PICS = [
      ['동그라미', C.red, '<circle cx="12" cy="12" r="10"/>'], ['세모', '#2457c5', '<path d="M12 2l11 20H1z"/>'], ['네모', '#1c7a4a', '<path d="M3 3h18v18H3z"/>'],
      ['별', C.orange, '<path d="M12 1l3.300 7.200 7.700.9-5.700 5.300 1.500 7.700L12 18.200l-6.800 3.900 1.500-7.700L1 9.100l7.700-.9z"/>'], ['하트', '#e0457b', '<path d="M12 22L2 11a6 6 0 0 1 10-7 6 6 0 0 1 10 7z"/>'],
      ['달', '#7a2d91', '<path d="M16 1a11 11 0 1 0 7 15A10 10 0 0 1 16 1z"/>'], ['번개', '#c98a00', '<path d="M14 0L3 14h7l-2 10L21 9h-8z"/>'], ['물방울', '#1f8fc4', '<path d="M12 1c4 6 8 9 8 14a8 8 0 0 1-16 0c0-5 4-8 8-14z"/>'],
      ['십자', C.ink, '<path d="M8 1h8v7h7v8h-7v7H8v-7H1V8h7z"/>'], ['고리', '#00806b', '<path fill-rule="evenodd" d="M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm0 6a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/>'],
      ['모래시계', '#8a3b00', '<path d="M2 1h20L14 12l8 11H2l8-11z"/>'], ['계단', '#5560a8', '<path d="M1 23V16h7V9h7V2h8v21z"/>'],
    ];
    const pairs = [8, 10, 12][ctx.level], old = ctx.saved, deck = old ? old.deck.map((k) => PICS[k]) : shuffle([...PICS.slice(0, pairs), ...PICS.slice(0, pairs)]);
    const box = ctx.el('div', 'memory'); box.style.setProperty('--w', `max(260px, min(440px, calc((100dvh - 290px) * ${4 / (pairs / 2)})))`);
    let up = [], turns = 0, found = 0, wait = 0;
    const show = () => ctx.stat({ 뒤집기: turns + '번', '찾은 짝': `${found}/${pairs}` });
    const face = (i, on) => { const e = cards[i]; e.classList.toggle('up', on); e.innerHTML = on ? `<svg viewBox="0 0 24 24" fill="${deck[i][1]}">${deck[i][2]}</svg>` : ''; e.setAttribute('aria-label', `${i + 1}번 카드, ${on ? deck[i][0] : '뒤집힘'}`); };
    const hide = () => { clearTimeout(wait); wait = 0; up.forEach((i) => face(i, false)); up = []; };
    const cards = deck.map((_, i) => { const e = ctx.el('button', '', box); e.onclick = () => flip(i); return e; });
    cards.forEach((_, i) => face(i, false));
    if (old) {
      ({ turns, up } = old); found = old.done.length / 2;
      for (const i of [...old.done, ...up]) face(i, true);
      for (const i of old.done) cards[i].classList.add('done');
    }
    ctx.autosave(() => (turns || up.length) && { deck: deck.map((p) => PICS.indexOf(p)), done: cards.flatMap((e, i) => e.classList.contains('done') ? [i] : []), up: up.length === 1 ? up : [], turns });
    function flip(i) {
      if (cards[i].classList.contains('up')) return;
      if (up.length === 2) hide(); // 기다리지 않고 바로 다음 카드를 눌러도 된다
      face(i, true); up.push(i); beep(420, .04);
      if (up.length < 2) return;
      turns++;
      if (deck[up[0]] === deck[up[1]]) { up.forEach((j) => cards[j].classList.add('done')); up = []; found++; beep(700, .1); }
      else wait = ctx.after(900, hide);
      show();
      if (found === pairs) ctx.finish({ title: '모두 찾았어요!', text: `${turns}번 만에 끝냈어요.`, value: turns, win: true });
    }
    ctx.gridKeys(cards, 4); show();
  },
});
