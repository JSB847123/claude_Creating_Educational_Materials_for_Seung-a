import { h, speak, speakBtn, fill, byeol, cheer, store } from './_shared.js';

// 핑퐁 대화: 상대가 말하면 내가 답을 골라 공을 넘깁니다.
export function dialog(root, act, ctx) {
  const lang = act.lang || 'ko';
  let i = 0, usedHint = false, balls = 0;
  const chat = h('div', { class: 'chat' });
  const ballEl = h('div', { class: 'ball-count', 'aria-label': '주고받은 횟수' });
  const area = h('div', {});
  root.append(ballEl, chat, area);

  const meFace = () => h('div', { class: 'who' }, byeol(46, 'happy'), h('small', {}, store.childName()));

  function addMsg(who, text, opts = {}) {
    const t = fill(text);
    const face = who === 'me' ? meFace() : who === 'narr' ? h('div', { class: 'who' }, '📣') : h('div', { class: 'who' }, opts.e || '🙂', h('small', {}, opts.name || ''));
    const m = h('div', { class: `msg pop ${who === 'me' ? 'me' : ''}` }, face,
      h('div', { class: 'txt', style: who === 'narr' ? { background: '#fffdf3', fontSize: '20px' } : null }, t),
      who !== 'me' ? speakBtn(t, who === 'narr' ? 'ko' : lang) : null);
    chat.append(m);
    m.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return t;
  }
  function addBall() {
    balls++;
    ballEl.append(h('span', { class: 'ball' }, '🏓'));
  }

  function step() {
    area.innerHTML = '';
    if (i >= act.turns.length) {
      area.append(h('div', { class: 'cheer' }, `공을 ${balls}번 주고받았어요! 🏓`));
      speak(`공을 ${balls}번 주고받았어요!`);
      area.append(h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => ctx.finish(usedHint ? 'hint' : 'self') }, '다 했어요 ⭐')));
      return;
    }
    const t = act.turns[i];
    if (t.who === 'friend' || t.who === 'narr') {
      const said = addMsg(t.who, t.text, t);
      speak(said, t.who === 'narr' ? 'ko' : lang);
      i++;
      setTimeout(step, Math.min(2600, 900 + said.length * 45));
    } else if (t.who === 'me' && t.text) {
      addMsg('me', t.text); addBall(); i++;
      setTimeout(step, 900);
    } else if (t.who === 'me' && t.say) {
      const s = fill(t.say);
      area.append(
        h('div', { class: 'hint-box show' }, byeol(48, 'wave'), h('span', {}, `소리 내어 말해 봐요: "${s}"`), speakBtn(s, lang)),
        h('div', { class: 'row-btns' },
          h('button', { class: 'btn primary', onclick: () => { addMsg('me', s); addBall(); i++; step(); } }, '말했어요! 🗣️'),
          h('button', { class: 'btn soft', onclick: () => { usedHint = true; speak(s, lang); } }, '같이 말해요')));
    } else if (t.who === 'me' && t.options) {
      const box = h('div', { class: 'options' });
      const hint = h('div', { class: 'hint-box' }, byeol(48, 'think'), h('span', {}));
      for (const o of t.options) {
        const b = h('button', { class: 'opt', style: { minHeight: '80px' } }, h('span', {}, fill(o.t)));
        b.onclick = () => {
          if (b.classList.contains('faded')) return;
          if (lang === 'en') speak(fill(o.t), 'en');
          if (o.ok) {
            addMsg('me', o.t.replace(/^"|"$/g, '')); addBall();
            if (lang !== 'en') speak(cheer());
            i++;
            setTimeout(step, 900);
            area.innerHTML = '';
          } else {
            usedHint = true;
            b.classList.add('wiggle');
            setTimeout(() => { b.classList.remove('wiggle'); b.classList.add('faded'); }, 400);
            hint.querySelector('span').textContent = o.why || '다른 말도 살펴볼까요?';
            hint.classList.add('show');
            speak(o.why || '다른 말도 살펴볼까요?');
          }
        };
        box.append(b);
      }
      area.append(h('div', { class: 'question', style: { fontSize: '22px' } }, '나는 이렇게 말할래요:'), box, hint);
    } else { i++; step(); }
  }
  step();
}
