import { h, shuffle, speak, speakBtn, fill, byeol, cheer, retry, confetti, store, toast } from './_shared.js';

// ---------- 순서 맞추기 ----------
export function sequence(root, act, ctx) {
  let usedHint = false, nextIdx = 0;
  if (act.story) root.append(h('div', { class: 'story' }, h('div', { class: 'scene' }, byeol(60, 'happy')), h('div', { html: fill(act.story) }), speakBtn(act.story)));
  if (act.intro) root.append(h('div', { class: 'question' }, fill(act.intro)));
  const slots = h('div', { class: 'seq-slots' }, act.cards.map((_, k) => h('div', { class: 'slot' }, h('div', { class: 'num' }, ['첫째', '둘째', '셋째', '넷째', '다섯째'][k] || `${k + 1}`))));
  const hint = h('div', { class: 'hint-box' }, byeol(48, 'think'), h('span', {}));
  const pool = h('div', { class: 'options' });
  root.append(h('div', { class: 'question', style: { fontSize: '22px' } }, '카드를 순서대로 눌러요. 처음은 무엇일까요?'), slots, pool, hint);
  let order = shuffle(act.cards.map((_, k) => k));
  if (order.every((v, k) => v === k) && order.length > 1) order = order.reverse();
  for (const k of order) {
    const c = act.cards[k];
    const b = h('button', { class: 'opt' }, h('span', { class: 'e' }, c.e), h('span', {}, c.t));
    b.onclick = () => {
      if (b.disabled) return;
      if (k === nextIdx) {
        const s = slots.children[nextIdx];
        s.classList.add('filled');
        s.append(h('div', { class: 'e' }, c.e), h('div', {}, c.t));
        b.disabled = true; b.style.visibility = 'hidden';
        speak(c.t);
        nextIdx++;
        hint.classList.remove('show');
        if (nextIdx === act.cards.length) {
          setTimeout(() => {
            const msg = act.after ? fill(act.after) : '순서대로 잘 놓았어요!';
            root.append(h('div', { class: 'cheer' }, cheer()), h('div', { class: 'hint-box show' }, byeol(48, 'happy'), h('span', {}, msg)),
              h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => ctx.finish(usedHint ? 'hint' : 'self') }, '다 했어요 ⭐')));
            speak(msg);
          }, 500);
        }
      } else {
        usedHint = true;
        b.classList.add('wiggle'); setTimeout(() => b.classList.remove('wiggle'), 400);
        const words = ['처음', '그다음', '그다음', '마지막'];
        const txt = `${retry()} ${nextIdx === 0 ? '가장 먼저 하는 일' : words[Math.min(nextIdx, 3)] + '에 하는 일'}을 찾아봐요.`;
        hint.querySelector('span').textContent = txt; hint.classList.add('show'); speak(txt);
      }
    };
    pool.append(b);
  }
}

// ---------- 여러 개 고르기 (잘하는 것, 걱정 상자) ----------
export function multi(root, act, ctx) {
  const sel = new Set();
  const opts = h('div', { class: 'options' });
  act.options.forEach((o, k) => {
    const b = h('button', { class: 'opt' }, h('span', { class: 'e' }, o.e), h('span', {}, o.t));
    b.onclick = () => { if (sel.has(k)) { sel.delete(k); b.classList.remove('sel'); } else { sel.add(k); b.classList.add('sel'); speak(o.t); } done.disabled = sel.size === 0; };
    opts.append(b);
  });
  const done = h('button', { class: 'btn primary', disabled: true }, '다 골랐어요');
  done.onclick = () => {
    const names = [...sel].map(k => act.options[k].t);
    root.innerHTML = '';
    if (act.box) {
      const box = h('div', { style: { textAlign: 'center', fontSize: '90px', margin: '10px 0' } }, '📦');
      root.append(box, h('div', { class: 'cheer' }, `${names.join(', ')}… 상자에 쏙!`));
      speak('걱정을 상자에 넣었어요.');
    } else {
      root.append(h('div', { style: { textAlign: 'center' } }, byeol(110, 'wave')),
        h('div', { class: 'cheer', style: { fontSize: '30px' } }, `${store.childName()}는 ${names.join(', ')}을(를) 잘해요!`));
      speak(`${store.childName()}는 ${names.join(', ')}을 잘해요!`);
      confetti();
    }
    if (act.after) root.append(h('div', { class: 'hint-box show' }, byeol(48, 'happy'), h('span', {}, fill(act.after)), speakBtn(act.after)));
    root.append(h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => ctx.finish('self') }, '다 했어요 ⭐')));
  };
  root.append(opts, h('div', { class: 'row-btns' }, done));
}

// ---------- 해낸 일 별 모으기 ----------
export function starjar(root, act, ctx) {
  const jar = h('div', { class: 'jar', 'aria-label': '별 모음' });
  const render = () => {
    jar.innerHTML = '';
    const list = store.stars.slice(-30);
    if (!list.length) jar.append(h('div', { style: { gridColumn: '1/-1', color: '#7a6f80' } }, '아직 별이 없어요. 첫 별을 넣어 볼까요?'));
    for (const s of list) jar.append(h('div', {}, h('b', {}, '⭐'), s.e + ' ' + s.t));
  };
  render();
  const opts = h('div', { class: 'options' });
  for (const o of act.options) {
    opts.append(h('button', { class: 'opt', onclick: () => {
      store.addStar({ e: o.e, t: o.t });
      render(); confetti();
      speak(`${o.t}! 해냈어요!`);
      opts.querySelectorAll('button').forEach(x => (x.disabled = true));
      root.append(h('div', { class: 'cheer' }, `별 ${store.stars.length}개 모았어요!`),
        h('div', { class: 'row-btns' },
          h('button', { class: 'btn soft', onclick: () => opts.querySelectorAll('button').forEach(x => (x.disabled = false)) }, '하나 더 넣기'),
          h('button', { class: 'btn primary', onclick: () => ctx.finish('self') }, '다 했어요 ⭐')));
    } }, h('span', { class: 'e' }, o.e), h('span', {}, o.t)));
  }
  root.append(h('div', { class: 'question' }, '⭐ 나의 별 병'), jar, h('div', { class: 'question', style: { fontSize: '22px' } }, '오늘 해낸 일은?'), opts);
}

// ---------- 풍선 숨쉬기 ----------
export function breath(root, act, ctx) {
  const rounds = act.rounds || 4;
  const balloon = h('div', { class: 'balloon' });
  const label = h('div', { class: 'label' }, '준비됐나요?');
  const count = h('div', { style: { fontSize: '26px' } }, '');
  const start = h('button', { class: 'btn primary' }, '시작하기');
  root.append(h('div', { class: 'breath' }, balloon, label, count, start));
  let r = 0, timer = null;
  const cycle = () => {
    if (r >= rounds) {
      label.textContent = '마음이 조금 편해졌나요?';
      speak('잘했어요. 마음이 조금 편해졌나요?');
      root.append(h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => ctx.finish('self') }, '다 했어요 ⭐')));
      return;
    }
    r++;
    count.textContent = '🎈'.repeat(r);
    label.textContent = '코로 천천히 들이마셔요… 🌸';
    speak('코로 천천히 들이마셔요');
    balloon.classList.add('big');
    timer = setTimeout(() => {
      label.textContent = '입으로 후~ 내쉬어요… 🕯️';
      speak('입으로 후 내쉬어요');
      balloon.classList.remove('big');
      timer = setTimeout(cycle, 4500);
    }, 4200);
  };
  start.onclick = () => { start.remove(); cycle(); };
  ctx.onLeave(() => clearTimeout(timer));
}

// ---------- 보호자와 실제로 주고받기 ----------
export function live(root, act, ctx) {
  const target = act.target || 6;
  let topic = null, turns = 0;
  const pickArea = h('div', { class: 'options' }, act.topics.map(tp => h('button', { class: 'opt', onclick: () => begin(tp) }, h('span', { class: 'e' }, tp.e), h('span', {}, tp.t))));
  root.append(h('div', { class: 'question' }, '오늘의 주제를 골라요'), pickArea);
  function begin(tp) {
    topic = tp;
    root.innerHTML = '';
    const balls = h('div', { class: 'ball-count', style: { fontSize: '40px', minHeight: '56px' } });
    const who = h('div', { class: 'question', style: { justifyContent: 'center' } });
    const btn = h('button', { class: 'btn primary', style: { fontSize: '28px', minHeight: '90px' } });
    const setWho = () => {
      const child = turns % 2 === 0;
      who.textContent = child ? `${store.childName()} 차례! ${topic.t} 이야기를 해요` : '엄마·아빠 차례! 같은 주제로 대답해요';
      btn.textContent = child ? `${store.childName()}가 말했어요 🗣️` : '엄마·아빠가 말했어요 🗣️';
    };
    btn.onclick = () => {
      turns++;
      balls.append(h('span', { class: 'ball' }, '🏓'));
      if (turns >= target) {
        btn.remove(); who.textContent = `${turns}번 주고받았어요! 대성공! 🎉`;
        speak(`${turns}번 주고받았어요! 대성공!`);
        confetti();
        root.append(h('div', { class: 'row-btns' },
          h('button', { class: 'btn soft', onclick: () => { btn.textContent = ''; root.querySelector('.row-btns').remove(); root.append(h('div', { class: 'row-btns' }, btn)); setWho(); } }, '더 하기'),
          h('button', { class: 'btn primary', onclick: () => ctx.finish('together', `${topic.t}: ${turns}번`) }, '다 했어요 ⭐')));
      } else setWho();
    };
    setWho();
    root.append(h('div', { style: { textAlign: 'center', fontSize: '70px' } }, topic.e), who, balls,
      h('div', { class: 'hint-box show' }, byeol(48, 'think'), h('span', {}, '팁: 대답한 뒤 "너는?" 하고 물으면 공이 넘어가요. 그림으로 보여 줘도 괜찮아요.')),
      h('div', { class: 'row-btns' }, btn),
      h('div', { class: 'row-btns' }, h('button', { class: 'btn', onclick: () => ctx.finish('together', `${topic.t}: ${turns}번`) }, '오늘은 여기까지')));
  }
}

export { toast };
