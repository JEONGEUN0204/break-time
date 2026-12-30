'use strict';
// 첫 화면 그리기와 화면 전환
const LETTERS = [
  ['...#.....#', '...#.....#', '..#.#....#', '.#...#...#', '#.....#..#', '.........#', '#######..#', '...#.....#', '...#.....#', '...#.....#'],
  ['.#........', '.#........', '.#........', '.########.', '..........', '##########', '..........', '.#........', '.#........', '.########.'],
  ['...#.....#', '...#.....#', '...#.....#', '..#.#....#', '..#.#....#', '.#...#...#', '.#...#...#', '#.....#..#', '.........#', '.........#'],
  ['######.#..', '.....#.#..', '.....#.###', '....#..#..', '..##...#..', '.......#..', '..........', '.#........', '.#........', '.########.'],
];
$('#logo').innerHTML = LETTERS.map((rows) => `<svg viewBox="0 0 10 10" aria-hidden="true">${rows.map((r, y) => [...r].map((c, x) => c === '#' ? `<path d="M${x + .04} ${y + .04}h.92v.92h-.92z"/>` : '').join('')).join('')}</svg>`).join('');

let ctx = null, current = null;
const levelOf = (g) => g.levels ? store.get('level:' + g.id, 0) : 0;

function drawHome() {
  $('#board').innerHTML = GAMES.map((g) => {
    const best = store.get(bestKey(g, levelOf(g)));
    return `<a href="#${g.id}" style="--tile:${g.color}"><svg viewBox="0 0 120 80" aria-hidden="true">${g.art}</svg>${store.get(saveKey(g, levelOf(g))) ? '<em>이어하기</em>' : ''}<b>${g.name}</b><small>${best === null ? g.kind : (g.score === 'sum' ? '' : '최고 ') + g.format(best)}</small></a>`;
  }).join('');
}

// fresh면 하던 판을 버리고 새로 시작한다
function start(fresh = false) {
  ctx?.destroy();
  const g = current, lv = levelOf(g);
  if (fresh) { store.del(saveKey(g, lv)); store.del(newKey(g, lv)); }
  $('#levels').replaceChildren(...(g.levels ?? []).map((name, i) => {
    const b = document.createElement('button');
    b.className = 'btn'; b.textContent = name; b.setAttribute('aria-pressed', i === lv);
    b.onclick = () => { store.set('level:' + g.id, i); start(); };
    return b;
  }));
  ctx = createContext(g, lv);
  try { g.start(ctx); } catch (err) {
    if (!ctx.saved) throw err;
    // 저장된 판을 읽을 수 없으면 새 판으로
    ctx.destroy(); store.del(saveKey(g, lv)); ctx = createContext(g, lv); g.start(ctx);
  }
}

function route() {
  const g = GAMES.find((x) => x.id === location.hash.slice(1));
  ctx?.destroy(); ctx = null; current = g ?? null;
  $('#home').hidden = !!g; $('#play').hidden = !g;
  const color = g ? g.color : C.yellow;
  document.documentElement.style.setProperty('--page', color);
  $('meta[name=theme-color]').content = color;
  document.title = g ? `${g.name} | 쉬는시간` : '쉬는시간';
  if (!g) return drawHome();
  $('#name').textContent = g.name; $('#help').textContent = g.help;
  scrollTo(0, 0); start();
}

function drawSound() { document.querySelectorAll('.sound').forEach((b) => { b.textContent = store.get('mute', false) ? '소리 꺼짐' : '소리 켜짐'; }); }
document.querySelectorAll('.sound').forEach((b) => { b.onclick = () => { store.set('mute', !store.get('mute', false)); drawSound(); beep(660); b.blur(); }; });
$('#restart').onclick = (e) => { e.currentTarget.blur(); start(true); };
$('#again').onclick = () => start(true);
$('#random').onclick = () => { location.hash = GAMES[rand(GAMES.length)].id; };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) location.hash = ''; });
addEventListener('hashchange', route);
drawSound(); route();

// 웹에 올렸을 때만: 한 번 연 뒤에는 오프라인에서도 열리게 저장. 파일로 직접 열면 필요 없다.
if (location.protocol.startsWith('http')) {
  const link = document.createElement('link'); link.rel = 'manifest'; link.href = 'manifest.webmanifest'; document.head.append(link);
  // 새 버전이 받아졌을 때 첫 화면이면 바로 바꿔 보여 준다
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!current) location.reload(); }, { once: true });
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}
