import { h, speak, speakBtn, cheer, retry, byeol, dots } from './_shared.js';
import { makeProblems } from '../content/mathgen.js';
import { mathVisual, eqHTML } from '../mathview.js';

export function math(root, act, ctx) {
  const probs = makeProblems(act);
  let i = 0, usedHint = false;
  const hidePics = act.stage >= 3;

  function show() {
    const p = probs[i];
    root.innerHTML = '';
    root.append(dots(probs.length, i));
    root.append(h('div', { class: 'question' }, h('span', {}, p.prompt), speakBtn(p.prompt)));
    const vis = h('div', { class: 'math-visual', html: mathVisual(p) });
    if (hidePics && p.kind === 'word') vis.style.display = 'none';
    root.append(vis);
    const eq = h('div', { class: 'eq', html: eqHTML(p) });
    if (p.eq) root.append(eq);
    const hint = h('div', { class: 'hint-box' }, byeol(48, 'think'), h('span', {}));
    const cheerEl = h('div', { class: 'cheer' });
    const opts = h('div', { class: 'num-opts' });
    for (const c of p.choices) {
      const b = h('button', { class: 'opt' }, String(c));
      b.onclick = () => {
        if (b.classList.contains('faded') || opts.dataset.done) return;
        if (c === p.answer) {
          opts.dataset.done = '1';
          b.classList.add('picked');
          const box = eq.querySelector('.box'); if (box) box.textContent = String(c);
          const msg = cheer(); cheerEl.textContent = msg; speak(msg);
          setTimeout(() => { i++; i < probs.length ? show() : ctx.finish(usedHint ? 'hint' : 'self'); }, 1400);
        } else {
          usedHint = true;
          b.classList.add('wiggle');
          setTimeout(() => { b.classList.remove('wiggle'); b.classList.add('faded'); }, 400);
          vis.style.display = '';
          const t = `${retry()} ${p.hint}`;
          hint.querySelector('span').textContent = t; hint.classList.add('show'); speak(t);
        }
      };
      opts.append(b);
    }
    root.append(opts);
    if (hidePics && p.kind === 'word') root.append(h('div', { class: 'row-btns' }, h('button', { class: 'btn soft', onclick: e => { vis.style.display = ''; usedHint = true; e.target.remove(); } }, '그림으로 보기 👀')));
    root.append(hint, cheerEl);
  }
  show();
}
