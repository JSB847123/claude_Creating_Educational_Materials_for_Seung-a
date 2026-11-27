import { h, speak, speakBtn, cheer, byeol, dots, store } from './_shared.js';
import { JAMO, HANJA, ALPHA, strokesFor, syllableStrokes } from '../content/strokes.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const JAMO_NAME = { 'ㄱ': '기역', 'ㄴ': '니은', 'ㄷ': '디귿', 'ㄹ': '리을', 'ㅁ': '미음', 'ㅂ': '비읍', 'ㅅ': '시옷', 'ㅇ': '이응', 'ㅈ': '지읒', 'ㅊ': '치읓', 'ㅋ': '키읔', 'ㅌ': '티읕', 'ㅍ': '피읖', 'ㅎ': '히읗', 'ㅏ': '아', 'ㅑ': '야', 'ㅓ': '어', 'ㅕ': '여', 'ㅗ': '오', 'ㅛ': '요', 'ㅜ': '우', 'ㅠ': '유', 'ㅡ': '으', 'ㅣ': '이' };

const tf = t => t ? `translate(${t[2]} ${t[3]}) scale(${t[0]} ${t[1]})` : '';

// 획 SVG 문자열 (인쇄에서도 사용). mode: 'faint' | 'dot' | 'order' | 'upto'
export function glyphSVG(strokes, { mode = 'faint', upto = 0, size = 100, numbers = false } = {}) {
  let body = '';
  strokes.forEach((s, k) => {
    let style;
    if (mode === 'faint') style = 'stroke:#d9d2dc;stroke-width:8';
    else if (mode === 'dot') style = 'stroke:#9e9e9e;stroke-width:2.2;stroke-dasharray:3 3';
    else if (mode === 'upto') style = k < upto - 1 ? 'stroke:#3a3340;stroke-width:7' : k === upto - 1 ? 'stroke:#ef5350;stroke-width:8' : 'stroke:#eee;stroke-width:7';
    else style = 'stroke:#3a3340;stroke-width:7';
    body += `<g transform="${tf(s.t)}"><path d="${s.d}" style="fill:none;${style};stroke-linecap:round;stroke-linejoin:round" vector-effect="non-scaling-stroke"/></g>`;
  });
  if (numbers) {
    strokes.forEach((s, k) => {
      const m = /M\s*([\d.]+)[ ,]+([\d.]+)/.exec(s.d);
      if (!m) return;
      const t = s.t || [1, 1, 0, 0];
      const x = +m[1] * t[0] + t[2], y = +m[2] * t[1] + t[3];
      body += `<circle cx="${x}" cy="${y}" r="6" fill="#ef5350"/><text x="${x}" y="${y + 3.6}" font-size="9" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">${k + 1}</text>`;
    });
  }
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="${SVGNS}">${body}</svg>`;
}

function samplePoints(svg, s, n = 36) {
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', s.d);
  svg.append(p);
  const L = p.getTotalLength();
  const t = s.t || [1, 1, 0, 0];
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const q = p.getPointAtLength((L * k) / n);
    pts.push([q.x * t[0] + t[2], q.y * t[1] + t[3]]);
  }
  p.remove();
  return pts;
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// 너그러운 판정: 시작점·끝점이 가깝고, 획의 대부분을 지나갔는지
export function strokeMatches(user, target) {
  if (user.length < 2) return false;
  const tol = 15;
  const startOk = dist(user[0], target[0]) < 22;
  const endOk = dist(user[user.length - 1], target[target.length - 1]) < 24;
  const covered = target.filter(tp => user.some(up => dist(up, tp) < tol)).length / target.length;
  return startOk && endOk && covered >= 0.65;
}

function infoFor(ch, kind) {
  if (kind === 'hanja') { const x = HANJA[ch]; return { big: ch, sub: `${x.e} ${x.m}`, say: `${x.hun}. ${x.m}을 나타내요.`, serif: true }; }
  if (kind === 'alpha') { const x = ALPHA[ch]; return { big: ch + ch.toLowerCase(), sub: `${x.e} ${x.w}`, say: `${ch}. ${x.w}`, lang: 'en' }; }
  if (JAMO[ch]) { const x = JAMO[ch]; return { big: ch, sub: `${x.e} ${x.w}`, say: `${JAMO_NAME[ch]}. ${x.w}의 ${JAMO_NAME[ch]}` }; }
  return { big: ch, sub: '', say: ch };
}

export function resolveChars(act) {
  if (act.chars === 'NAME') {
    const name = [...(store.settings.name || '')].filter(c => syllableStrokes(c));
    return name.length ? name : ['안', '녕'];
  }
  return act.chars;
}

export function trace(root, act, ctx) {
  const chars = resolveChars(act);
  const twoPass = chars.length <= 4;
  const steps = [];
  chars.forEach(ch => { steps.push({ ch, guided: true }); if (twoPass) steps.push({ ch, guided: false }); });
  let si = 0, usedHint = false;

  function show() {
    const { ch, guided } = steps[si];
    const kind = act.kind === 'hanja' ? 'hanja' : act.kind === 'alpha' ? 'alpha' : 'hangul';
    const strokes = strokesFor(ch, kind);
    const info = infoFor(ch, kind);
    root.innerHTML = '';
    root.append(dots(steps.length, si));

    const pad = h('div', { class: 'trace-pad' });
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.innerHTML = `<path d="M50 0 V100 M0 50 H100" stroke="#f3e6ee" stroke-width="0.6" stroke-dasharray="2 2"/>`;
    const canvas = h('canvas');
    pad.append(svg, canvas);

    const targets = strokes.map(s => samplePoints(svg, s));
    const layer = document.createElementNS(SVGNS, 'g');
    svg.append(layer);

    let cur = 0, fails = 0;
    const msg = h('div', { class: 'cheer', style: { color: '#7a6f80', fontSize: '22px' } });

    function drawGuides() {
      let s = '';
      // 흐린 전체 글자
      strokes.forEach(st => { s += `<g transform="${tf(st.t)}"><path d="${st.d}" fill="none" stroke="#eee6ee" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>`; });
      // 완성한 획
      strokes.slice(0, cur).forEach(st => { s += `<g transform="${tf(st.t)}"><path d="${st.d}" fill="none" stroke="#ec407a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>`; });
      if (cur < strokes.length && (guided || fails > 0)) {
        const st = strokes[cur], tp = targets[cur];
        s += `<g transform="${tf(st.t)}"><path class="flow" d="${st.d}" pathLength="1" fill="none" stroke="#ffb74d" stroke-width="6" stroke-dasharray="0.05 0.05" stroke-linecap="round" vector-effect="non-scaling-stroke"><animate attributeName="stroke-dashoffset" from="0" to="-0.1" dur="0.6s" repeatCount="indefinite"/></path></g>`;
        s += `<circle cx="${tp[0][0]}" cy="${tp[0][1]}" r="5.5" fill="#ef5350"><animate attributeName="r" values="5;7;5" dur="1.2s" repeatCount="indefinite"/></circle>`;
        s += `<text x="${tp[0][0]}" y="${tp[0][1] + 3.3}" font-size="8" text-anchor="middle" fill="#fff" font-weight="700" font-family="sans-serif">${cur + 1}</text>`;
      }
      layer.innerHTML = s;
    }

    function animateAll(done) {
      // 획 순서 보여 주기
      let k = 0;
      layer.innerHTML = strokes.map(st => `<g transform="${tf(st.t)}"><path d="${st.d}" fill="none" stroke="#eee6ee" stroke-width="10" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g>`).join('');
      const one = () => {
        if (k >= strokes.length) { setTimeout(done, 300); return; }
        const st = strokes[k];
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('transform', tf(st.t));
        g.innerHTML = `<path d="${st.d}" pathLength="1" fill="none" stroke="#ec407a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" stroke-dasharray="1 1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur="0.7s" fill="freeze"/></path>`;
        layer.append(g);
        k++;
        setTimeout(one, 800);
      };
      one();
    }

    // ----- 손가락/펜 입력 -----
    const ctx2 = canvas.getContext('2d');
    let pts = [], drawing = false;
    const fit = () => { const r = canvas.getBoundingClientRect(); canvas.width = r.width * devicePixelRatio; canvas.height = r.height * devicePixelRatio; };
    const toUnit = e => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]; };
    const paint = () => {
      ctx2.clearRect(0, 0, canvas.width, canvas.height);
      if (pts.length < 2) return;
      const sc = canvas.width / 100;
      ctx2.strokeStyle = '#7e57c2'; ctx2.lineWidth = 3.2 * sc; ctx2.lineCap = 'round'; ctx2.lineJoin = 'round';
      ctx2.beginPath(); ctx2.moveTo(pts[0][0] * sc, pts[0][1] * sc);
      for (const p of pts.slice(1)) ctx2.lineTo(p[0] * sc, p[1] * sc);
      ctx2.stroke();
    };
    canvas.addEventListener('pointerdown', e => { if (cur >= strokes.length) return; canvas.setPointerCapture(e.pointerId); drawing = true; pts = [toUnit(e)]; fit(); paint(); });
    canvas.addEventListener('pointermove', e => { if (!drawing) return; pts.push(toUnit(e)); paint(); });
    const end = () => {
      if (!drawing) return; drawing = false;
      const ok = strokeMatches(pts, targets[cur]);
      pts = []; paint();
      if (ok) {
        cur++; fails = 0; msg.textContent = cur < strokes.length ? `${cur}번 획 좋아요! 다음은 ${cur + 1}번` : '';
        drawGuides();
        if (cur >= strokes.length) finishChar();
      } else {
        fails++; usedHint = true;
        if (fails >= 3) {
          // 세 번째에는 그 획을 같이 그은 것으로 하고 넘어갑니다.
          msg.textContent = '같이 그었어요. 다음 획으로 가요!';
          cur++; fails = 0; drawGuides();
          if (cur >= strokes.length) finishChar();
        } else {
          msg.textContent = '빨간 점에서 시작해서 주황 길을 따라가 봐요.';
          speak('빨간 점에서 시작해서 길을 따라가 봐요');
          drawGuides();
        }
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    function finishChar() {
      const m = cheer(); msg.textContent = m; msg.style.color = '#2e7d32'; speak(m);
      setTimeout(() => { si++; si < steps.length ? show() : ctx.finish(usedHint ? 'hint' : 'self'); }, 1300);
    }

    const side = h('div', { class: 'trace-side' },
      h('div', { class: 'big-char', style: info.serif ? { fontFamily: "'Noto Serif KR', serif" } : null }, info.big),
      info.sub ? h('div', { class: 'word' }, info.sub) : null,
      speakBtn(info.say, info.lang || 'ko'),
      h('div', { class: 'mini-order', html: strokes.map((_, k) => glyphSVG(strokes, { mode: 'upto', upto: k + 1, size: 58 })).join('') }),
      h('div', { style: { fontSize: '16px', color: '#7a6f80' } }, `모두 ${strokes.length}획`),
      h('button', { class: 'btn soft', onclick: () => { usedHint = true; animateAll(drawGuides); } }, '다시 보여 줘요 👀'));

    root.append(h('div', { class: 'question', style: { justifyContent: 'center' } }, guided ? '빨간 점에서 시작해 주황 길을 따라 써요' : '이번엔 혼자 써 봐요! 어려우면 길이 나타나요'),
      h('div', { class: 'trace-wrap' }, pad, side), msg);
    requestAnimationFrame(fit);
    if (guided) { speak(info.say, info.lang || 'ko', { queue: true }); animateAll(drawGuides); } else drawGuides();
  }
  show();
}
