import { h, shuffle, speak, speakBtn, cheer, retry, fill, highlight, dots, byeol } from '../ui.js';

// 고르기 활동: 독해 질문, 마음 이름, 듣고 찾기, 한자 짝짓기
export function choice(root, act, ctx) {
  let i = 0, usedHint = false;
  const lang = act.lang || 'ko';
  const storyEl = act.story ? h('div', { class: 'story' },
    h('div', { class: 'scene' }, byeol(64, 'happy'), h('div', {}, act.scene || '')),
    h('div', { class: 'story-text', html: fill(act.story) }),
    speakBtn(act.story)) : null;

  function show() {
    const it = act.items[i];
    root.innerHTML = '';
    root.append(dots(act.items.length, i));
    if (storyEl) {
      storyEl.querySelector('.story-text').innerHTML = fill(act.story);
      root.append(storyEl);
    }
    const qText = fill(it.q);
    const q = h('div', { class: 'question' }, it.scene && !act.story ? h('span', { style: { fontSize: '44px' } }, it.scene) : null, h('span', {}, qText),
      it.listen ? speakBtn(it.listen, 'en') : speakBtn(qText));
    root.append(q);
    if (it.listen) setTimeout(() => speak(it.listen, 'en'), 400);

    const order = it.answer === 'any' || it.keep ? it.options.map((_, k) => k) : shuffle(it.options.map((_, k) => k));
    const hint = h('div', { class: 'hint-box' }, byeol(48, 'think'), h('span', {}));
    const cheerEl = h('div', { class: 'cheer' });
    let wrong = 0;
    const opts = h('div', { class: 'options' });
    for (const k of order) {
      const o = it.options[k];
      const b = h('button', { class: 'opt' },
        o.big ? h('span', { class: 'e', style: { fontFamily: "'Noto Serif KR', serif", fontSize: '64px' } }, o.big) : o.e ? h('span', { class: 'e' }, o.e) : null,
        o.t ? h('span', {}, fill(o.t)) : null);
      b.onclick = () => {
        if (b.classList.contains('faded') || opts.dataset.done) return;
        if (o.t && lang === 'en' && /[a-z]/i.test(o.t)) speak(o.t, 'en');
        if (it.answer === 'any' || it.answer === k) {
          opts.dataset.done = '1';
          b.classList.add('picked');
          const msg = it.answer === 'any' ? '좋아요! 말해 줘서 고마워요.' : cheer();
          cheerEl.textContent = msg;
          if (!(lang === 'en' && o.t)) speak(msg);
          if (storyEl && it.highlight) storyEl.querySelector('.story-text').innerHTML = highlight(act.story, it.highlight);
          setTimeout(next, it.after ? 600 : 1300);
          if (it.after) {
            hint.classList.add('show');
            hint.querySelector('span').textContent = fill(it.after);
            speak(it.after);
          }
        } else {
          wrong++; usedHint = true;
          b.classList.add('wiggle');
          setTimeout(() => { b.classList.remove('wiggle'); b.classList.add('faded'); }, 400);
          const txt = it.hint ? `${retry()} ${it.hint}` : retry();
          hint.querySelector('span').textContent = txt;
          hint.classList.add('show');
          speak(txt);
          if (storyEl && it.highlight && wrong >= 1) storyEl.querySelector('.story-text').innerHTML = highlight(act.story, it.highlight);
        }
      };
      opts.append(b);
    }
    root.append(opts, hint, cheerEl);
  }

  function next() {
    const it = act.items[i];
    if (it.after) {
      // 마음 나누기 같은 후속 안내는 아이가 읽고 넘어가도록 버튼으로.
      root.append(h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: advance }, '다음 ▶')));
    } else advance();
  }
  function advance() {
    i++;
    if (i < act.items.length) show();
    else ctx.finish(usedHint ? 'hint' : 'self');
  }
  show();
}
