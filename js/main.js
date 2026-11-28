import { h, byeol, speak, stopSpeak, guide, confetti, fill, toast } from './ui.js';
import { store, today } from './store.js';
import { AREAS, areaById, activitiesOf, findActivity, SESSION_SLOTS, STAGE_NAMES, setCustomProvider } from './content/index.js';
import { choice } from './engines/choice.js';
import { dialog } from './engines/dialog.js';
import { sequence, multi, starjar, breath, live } from './engines/simple.js';
import { math } from './engines/math.js';
import { trace } from './engines/trace.js';
import { draw } from './engines/draw.js';
import { renderParent } from './parent.js';

setCustomProvider(() => store.custom);

const ENGINES = { choice, dialog, sequence, multi, starjar, breath, live, math, trace, draw };
const app = document.getElementById('app');
let leaveHooks = [];

// ---------- 오늘의 20분 묶음 ----------
let session = null; // { slot, history: [{actId, help}] }
function newSession() { session = { slot: 0, history: [] }; }

// 영역에서 다음에 할 활동: 현재 단계에서 가장 적게 한 것 (같으면 앞 순서)
export function nextActivity(areaId) {
  const list = activitiesOf(areaId, store.stageOf(areaId));
  if (!list.length) return null;
  let best = list[0];
  for (const a of list) if (store.timesDone(a.id) < store.timesDone(best.id)) best = a;
  return best;
}

function slotChoices(slot) {
  const allowed = new Set(store.settings.sessionAreas);
  let cands = SESSION_SLOTS[slot].filter(a => allowed.has(a));
  if (!cands.length) cands = SESSION_SLOTS[slot];
  // 이미 오늘 묶음에서 한 영역은 뒤로
  const doneAreas = new Set(session.history.map(x => findActivity(x.actId)?.area));
  cands = [...cands.filter(a => !doneAreas.has(a)), ...cands.filter(a => doneAreas.has(a))];
  // 칸에 후보가 셋이면 날짜에 따라 돌아가며 둘을 보여 줍니다.
  if (cands.length > 2) {
    const d = new Date().getDate();
    const fresh = cands.filter(a => !doneAreas.has(a));
    if (fresh.length >= 2) cands = [fresh[d % fresh.length], fresh[(d + 1) % fresh.length]];
    else cands = cands.slice(0, 2);
  }
  return cands.slice(0, 2);
}

// ---------- 화면 ----------
function topbar(title, back = '#/') {
  return h('div', { class: 'topbar' },
    h('a', { href: back, class: 'icon-btn', 'aria-label': '뒤로' }, '🏠'),
    h('div', { class: 'title' }, title));
}

function home() {
  const name = store.childName();
  const hold = holdButton('👪 어른 메뉴', () => (location.hash = '#/parent'));
  app.append(
    h('div', { class: 'topbar' }, h('div', { class: 'title' }, '별랑이 배움터 ⭐'), h('a', { href: '#/stars', class: 'icon-btn' }, '⭐', h('small', {}, `${store.stars.length}`)), h('a', { href: '#/gallery', class: 'icon-btn', 'aria-label': '내 그림' }, '🖼️'), hold),
    h('div', { class: 'hero' }, byeol(120, 'wave'), h('div', {}, h('h1', {}, `안녕, ${name}! 나는 별랑이야.`), h('p', {}, '오늘도 천천히, 하고 싶은 만큼 같이 해 보자.'))),
    h('button', { class: 'big-start', onclick: () => { newSession(); location.hash = '#/today'; } }, byeol(60, 'happy'), '오늘의 20분 시작'),
    h('h2', { class: 'section-title' }, '골라서 하기'),
    h('div', { class: 'area-grid' }, AREAS.map(a => h('a', { href: `#/area/${a.id}`, class: 'area-card', style: { '--c': a.color, textDecoration: 'none', color: 'inherit' } },
      h('div', { class: 'e' }, a.e), h('div', { class: 'n' }, a.name), h('div', { class: 's' }, `${store.stageOf(a.id)}단계 · ${a.desc}`)))),
  );
}

function holdButton(label, onDone) {
  // 어른 메뉴는 2초 길게 누르면 열립니다(아이가 실수로 들어가지 않도록).
  const fillBar = h('span', { class: 'fill' });
  const b = h('button', { class: 'icon-btn hold-btn', 'aria-label': '어른 메뉴: 2초 동안 누르세요' }, h('small', {}, label), fillBar);
  let t = null, start = 0, raf = 0;
  const tick = () => { const p = Math.min(1, (Date.now() - start) / 2000); fillBar.style.width = p * 100 + '%'; if (p >= 1) { stop(); onDone(); } else raf = requestAnimationFrame(tick); };
  const stop = () => { clearTimeout(t); cancelAnimationFrame(raf); fillBar.style.width = '0'; };
  b.addEventListener('pointerdown', () => { start = Date.now(); raf = requestAnimationFrame(tick); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
  b.addEventListener('click', () => toast('어른 메뉴는 2초 동안 꾹 눌러요.'));
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}

function todayScreen() {
  if (!session) newSession();
  app.append(topbar('오늘의 20분'));
  const path = h('div', { class: 'session-path' }, SESSION_SLOTS.map((_, k) => h('span', { class: k < session.slot ? 'done' : k === session.slot ? 'now' : '' }, k < session.slot ? '⭐' : String(k + 1))));
  const stage = h('div', { class: 'stage' });
  app.append(path, stage);
  if (session.slot >= SESSION_SLOTS.length) {
    confetti();
    stage.append(h('div', { class: 'finish' }, byeol(130, 'wave'), h('h2', {}, `오늘 20분 끝! ${store.childName()}, 정말 멋졌어!`),
      h('p', {}, '오늘 한 활동: ' + session.history.map(x => findActivity(x.actId)?.title).filter(Boolean).join(', ')),
      h('div', { class: 'row-btns' }, h('a', { class: 'btn primary', href: '#/stars', style: { textDecoration: 'none' } }, '별 모음 보기 ⭐'), h('a', { class: 'btn', href: '#/', style: { textDecoration: 'none' } }, '처음으로'))));
    speak(`오늘 이십 분 끝! ${store.childName()}, 정말 멋졌어!`);
    session = null;
    return;
  }
  const cands = slotChoices(session.slot);
  stage.append(guide(session.slot === 0 ? '안녕! 무엇부터 할까? 하나를 골라 줘.' : session.slot === 3 ? '마지막이야! 무엇을 할까?' : '잘하고 있어! 다음은 무엇을 할까?', 'wave'));
  stage.append(h('div', { class: 'choose2' }, cands.map(id => {
    const a = areaById(id), act = nextActivity(id);
    return h('button', { style: { '--c': a.color }, onclick: () => { location.hash = `#/act/${act.id}?s=1`; } },
      h('div', { class: 'e' }, a.e), h('div', { class: 'n' }, a.name), h('div', { class: 't' }, act ? act.title : ''));
  })));
  stage.append(h('div', { class: 'row-btns' }, h('button', { class: 'btn', onclick: () => { session.slot = SESSION_SLOTS.length; render(); } }, '오늘은 여기까지 할래요')));
}

function areaScreen(id) {
  const a = areaById(id);
  if (!a) return notFound();
  let st = store.stageOf(id);
  app.append(topbar(`${a.e} ${a.name}`));
  const tabs = h('div', { class: 'stage-tabs', style: { '--c': a.color } });
  const list = h('div', { class: 'act-list' });
  const draw = () => {
    tabs.innerHTML = '';
    [1, 2, 3].forEach(n => tabs.append(h('button', { class: n === st ? 'on' : '', onclick: () => { st = n; draw(); } }, STAGE_NAMES[n] + (n === store.stageOf(id) ? ' ✓' : ''))));
    list.innerHTML = '';
    for (const act of activitiesOf(id, st)) {
      const n = store.timesDone(act.id);
      list.append(h('a', { href: `#/act/${act.id}`, class: 'act-item', style: { '--c': a.color, textDecoration: 'none', color: 'inherit' } },
        h('div', { class: 't' }, act.custom ? h('span', { class: 'mine-badge' }, '📝 우리 이야기') : null, act.title, h('div', { class: 'm' }, `약 ${act.min || 5}분`)),
        h('div', { class: 'done' }, n ? '⭐'.repeat(Math.min(n, 3)) : '○')));
    }
  };
  draw();
  app.append(tabs, list);
}

function activityScreen(id, fromSession) {
  const act = findActivity(id);
  if (!act) return notFound();
  const a = areaById(act.area);
  app.append(topbar(`${a.e} ${a.name} · ${act.stage}단계`, fromSession ? '#/today' : `#/area/${a.id}`));
  const stage = h('div', { class: 'stage', style: { borderTop: `10px solid ${a.color}` } });
  const body = h('div', {});
  stage.append(h('div', { class: 'stage-head' }, h('h2', {}, act.title),
    h('button', { class: 'btn soft', style: { fontSize: '18px', minHeight: '52px' }, onclick: () => finish('skip') }, '쉬고 싶어요')));
  if (act.guide) stage.append(guide(act.guide, 'happy'));
  stage.append(body);
  app.append(stage);

  let finished = false;
  function finish(help, note = '') {
    if (finished) return; finished = true;
    stopSpeak();
    store.addRecord({ actId: act.id, area: act.area, stage: act.stage, title: act.title, help, note, session: !!fromSession });
    if (fromSession && session) { session.history.push({ actId: act.id, help }); session.slot++; }
    stage.innerHTML = '';
    const rest = help === 'skip';
    if (!rest) confetti();
    const msg = rest ? '쉬어도 괜찮아요. 다음에 또 하자!' : help === 'hint' ? '힌트를 보고 끝까지 해냈어요! 멋져요!' : help === 'together' ? '같이 해서 더 즐거웠어요!' : '혼자서 해냈어요! 반짝반짝!';
    speak(msg);
    stage.append(h('div', { class: 'finish' }, byeol(120, rest ? 'calm' : 'wave'), h('h2', {}, msg), rest ? null : h('div', { style: { fontSize: '60px' } }, '⭐'),
      h('div', { class: 'row-btns' },
        fromSession && session ? h('a', { class: 'btn primary', href: '#/today', style: { textDecoration: 'none' } }, session.slot >= SESSION_SLOTS.length ? '마무리 ▶' : '다음 활동 ▶')
          : h('a', { class: 'btn primary', href: `#/area/${a.id}`, style: { textDecoration: 'none' } }, '목록으로'),
        rest && fromSession && session ? h('button', { class: 'btn', onclick: () => { session.slot = SESSION_SLOTS.length; location.hash = '#/today'; } }, '오늘은 끝') : null,
        h('a', { class: 'btn', href: '#/', style: { textDecoration: 'none' } }, '처음으로'))));
  }
  const ctx = { finish, onLeave: fn => leaveHooks.push(fn) };
  ENGINES[act.type](body, act, ctx);
}

function starsScreen() {
  app.append(topbar('⭐ 나의 별 모음'));
  const recs = store.records.filter(r => r.help !== 'skip');
  const byArea = AREAS.map(a => ({ a, n: recs.filter(r => r.area === a.id).length }));
  app.append(h('div', { class: 'stage' },
    guide(`${store.childName()}가 지금까지 해낸 활동이 ${recs.length}개예요!`, 'wave'),
    h('div', { class: 'area-grid' }, byArea.map(({ a, n }) => h('div', { class: 'area-card', style: { '--c': a.color } }, h('div', { class: 'e' }, a.e), h('div', { class: 'n' }, a.name),
      h('div', { class: 'stars-row' }, n ? '⭐'.repeat(Math.min(n, 12)) + (n > 12 ? ` +${n - 12}` : '') : '')))),
    h('h2', { class: 'section-title' }, '해낸 일 별 병'),
    h('div', { class: 'jar' }, store.stars.length ? store.stars.slice(-40).map(s => h('div', {}, h('b', {}, '⭐'), `${s.e} ${s.t}`)) : h('div', { style: { gridColumn: '1/-1' } }, '자신감 활동에서 별을 모을 수 있어요.'))));
}

// 아이가 직접 그림을 지울 수 있습니다. 한 번 더 묻고, 지운 뒤에도 이 화면에 있는 동안은 되살릴 수 있습니다.
export function drawingCard(x, { onGone } = {}) {
  const fig = h('figure', { class: 'kid-fig' });
  const normal = () => {
    fig.innerHTML = '';
    fig.append(h('img', { src: x.img, alt: x.title }), h('figcaption', {}, `${x.title} · ${new Date(x.ts).toLocaleDateString('ko-KR')}`),
      h('button', { class: 'del-btn', onclick: ask }, '🗑️ 지울래요'));
  };
  const ask = () => {
    speak('이 그림을 지울까요?');
    fig.innerHTML = '';
    fig.append(h('img', { src: x.img, alt: x.title, style: { opacity: '.5' } }), h('div', { class: 'ask' }, '이 그림을 지울까요?'),
      h('div', { class: 'del-row' },
        h('button', { class: 'btn primary', onclick: gone }, '응, 지울래'),
        h('button', { class: 'btn', onclick: normal }, '아니, 둘래')));
  };
  const gone = () => {
    const removed = store.removeDrawing(x.ts);
    speak('그림을 지웠어요. 또 그리고 싶을 때 언제든 그려요.');
    fig.innerHTML = '';
    fig.classList.add('gone');
    fig.append(h('div', { class: 'ask' }, '지웠어요 🫧'),
      h('button', { class: 'btn soft', onclick: () => { store.restoreDrawing(removed); fig.classList.remove('gone'); normal(); speak('그림이 다시 돌아왔어요!'); } }, '↩️ 다시 살리기'));
    onGone && onGone();
  };
  normal();
  return fig;
}

function galleryScreen() {
  app.append(topbar('🖼️ 내 그림'));
  const g = store.gallery.slice().reverse();
  app.append(h('div', { class: 'stage' },
    g.length ? h('div', { class: 'gallery kid' }, g.map(x => drawingCard(x)))
      : guide('아직 그림이 없어요. 미술 활동에서 그림을 그리면 여기에 모여요!', 'happy')));
}

function notFound() {
  app.append(topbar('앗!'), h('div', { class: 'stage' }, guide('길을 잃었어요. 처음으로 돌아가요.', 'think')));
}

function render() {
  leaveHooks.forEach(f => { try { f(); } catch { /* 무시 */ } });
  leaveHooks = [];
  stopSpeak();
  app.innerHTML = '';
  window.scrollTo(0, 0);
  const [path, query] = (location.hash.slice(1) || '/').split('?');
  const parts = path.split('/').filter(Boolean);
  const fromSession = /(^|&)s=1/.test(query || '');
  if (!parts.length) home();
  else if (parts[0] === 'today') todayScreen();
  else if (parts[0] === 'area') areaScreen(parts[1]);
  else if (parts[0] === 'act') activityScreen(parts[1], fromSession && !!session);
  else if (parts[0] === 'stars') starsScreen();
  else if (parts[0] === 'gallery') galleryScreen();
  else if (parts[0] === 'parent') renderParent(app, topbar);
  else notFound();
}

window.addEventListener('hashchange', render);
render();

export { today, fill };
