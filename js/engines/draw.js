import { h, speak, byeol, confetti, store, toast } from './_shared.js';
import { templateSVG } from '../templates.js';

const COLORS = ['#3a3340', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#ff80ab', '#8d6e63', '#ffffff'];

export function draw(root, act, ctx) {
  let color = COLORS[1], size = 10, erasing = false, mirror = !!act.mirror;
  const history = [];
  const pad = h('div', { class: 'draw-pad' });
  const canvas = h('canvas');
  const tpl = h('div', { html: templateSVG(act.template), style: { position: 'absolute', inset: '0', pointerEvents: 'none' } });
  pad.append(tpl, canvas);
  const c = canvas.getContext('2d');
  const W = 1600, H = 1200;
  canvas.width = W; canvas.height = H;
  
  const tools = h('div', { class: 'draw-tools' });
  const swatches = COLORS.map(col => {
    const s = h('button', { class: 'swatch' + (col === color ? ' on' : ''), style: { background: col }, 'aria-label': '색' });
    s.onclick = () => { color = col; erasing = false; swatches.forEach(x => x.classList.remove('on')); s.classList.add('on'); eraser.classList.remove('on'); };
    return s;
  });
  const sizes = [[5, '•'], [10, '●'], [22, '⬤']].map(([n, l]) => {
    const b = h('button', { class: 'tool' + (n === size ? ' on' : '') }, l);
    b.onclick = () => { size = n; sizes.forEach(x => x.classList.remove('on')); b.classList.add('on'); };
    return b;
  });
  const eraser = h('button', { class: 'tool', 'aria-label': '지우개' }, '🧽');
  eraser.onclick = () => { erasing = !erasing; eraser.classList.toggle('on', erasing); };
  const undo = h('button', { class: 'tool', 'aria-label': '되돌리기' }, '↩️');
  undo.onclick = () => { const last = history.pop(); if (last) c.putImageData(last, 0, 0); };
  const clear = h('button', { class: 'tool', 'aria-label': '모두 지우기' }, '🗑️');
  let clearArmed = false;
  clear.onclick = () => {
    if (!clearArmed) { clearArmed = true; clear.textContent = '정말?'; setTimeout(() => { clearArmed = false; clear.textContent = '🗑️'; }, 2000); return; }
    history.push(c.getImageData(0, 0, W, H)); c.clearRect(0, 0, W, H); clear.textContent = '🗑️'; clearArmed = false;
  };
  const mir = h('button', { class: 'tool' + (mirror ? ' on' : '') }, '🪞');
  mir.onclick = () => { mirror = !mirror; mir.classList.toggle('on', mirror); };
  tools.append(...swatches, h('span', { style: { width: '8px' } }), ...sizes, eraser, undo, clear, mir);

  let last = null;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const line = (a, b, pressure) => {
    const w = size * 2 * (pressure && pressure > 0 && pressure !== 0.5 ? 0.6 + pressure : 1);
    c.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    c.strokeStyle = color; c.lineWidth = erasing ? w * 2.2 : w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    if (mirror) { c.beginPath(); c.moveTo(W - a[0], a[1]); c.lineTo(W - b[0], b[1]); c.stroke(); }
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    history.push(c.getImageData(0, 0, W, H)); if (history.length > 20) history.shift();
    last = pos(e); line(last, [last[0] + 0.1, last[1] + 0.1], e.pressure);
  });
  canvas.addEventListener('pointermove', e => { if (!last) return; const p = pos(e); line(last, p, e.pressure); last = p; });
  const up = () => { last = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  const finishBtn = h('button', { class: 'btn primary' }, '다 그렸어요 🎨');
  finishBtn.onclick = () => {
    // 밑그림과 합쳐서 작은 그림으로 저장합니다.
    const out = document.createElement('canvas');
    out.width = 640; out.height = 480;
    const o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, 640, 480);
    const img = new Image();
    const done = () => {
      const img = out.toDataURL('image/jpeg', 0.72);
      let ts = store.addDrawing(act.title, img);
      if (!ts) toast('저장 공간이 가득 차서 그림을 저장하지 못했어요.');
      confetti(); speak('멋진 그림이에요! 그림에 대해 이야기해 줄래요?');
      root.innerHTML = '';
      const note = h('p', {}, '무엇을 그렸는지 엄마·아빠에게 이야기해 줄래요?');
      const picture = h('img', { src: img, style: { maxWidth: '100%', width: '480px', borderRadius: '18px', boxShadow: '0 4px 16px rgba(0,0,0,.1)' }, alt: '내 그림' });
      const delRow = h('div', { class: 'row-btns' });
      // 마음에 들지 않으면 아이가 지울 수 있습니다. 한 번 더 묻고, 지운 뒤에도 되살릴 수 있습니다.
      const showDel = () => {
        delRow.innerHTML = '';
        if (!ts) return;
        delRow.append(h('button', { class: 'btn soft', onclick: () => {
          speak('이 그림을 지울까요?');
          delRow.innerHTML = '';
          delRow.append(h('span', { class: 'ask' }, '이 그림을 지울까요?'),
            h('button', { class: 'btn primary', onclick: () => {
              const removed = store.removeDrawing(ts); ts = 0;
              picture.style.opacity = '.25';
              note.textContent = '그림을 지웠어요. 또 그리고 싶을 때 언제든 그려요.';
              speak(note.textContent);
              delRow.innerHTML = '';
              delRow.append(h('button', { class: 'btn soft', onclick: () => { store.restoreDrawing(removed); ts = removed.ts; picture.style.opacity = '1'; note.textContent = '그림이 다시 돌아왔어요!'; speak(note.textContent); showDel(); } }, '↩️ 다시 살리기'));
            } }, '응, 지울래'),
            h('button', { class: 'btn', onclick: showDel }, '아니, 둘래'));
        } }, '🗑️ 이 그림 지울래요'));
      };
      showDel();
      root.append(h('div', { class: 'finish' }, byeol(100, 'happy'), h('h2', {}, '멋진 그림이에요!'), picture, note, delRow,
        h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => ctx.finish('self') }, '다음으로 ⭐'))));
    };
    img.onload = () => { o.drawImage(img, 0, 0, 640, 480); o.drawImage(canvas, 0, 0, 640, 480); done(); };
    img.onerror = () => { o.drawImage(canvas, 0, 0, 640, 480); done(); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(templateSVG(act.template));
  };
  root.append(tools, pad, h('div', { class: 'row-btns' }, finishBtn));
}
