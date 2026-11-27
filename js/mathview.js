// 연산 그림 (화면·인쇄 공통 HTML 문자열)
const rep = (e, n, cls = '') => Array.from({ length: n }, () => `<span class="${cls}">${e}</span>`).join('');

function frame(a, b, total = 10) {
  let cells = '';
  for (let k = 0; k < total; k++) cells += `<span>${k < a ? '<i></i>' : k < a + b ? '<i class="b"></i>' : ''}</span>`;
  return `<div class="tenframe">${cells}</div>`;
}

export function mathVisual(p) {
  const v = p.visual;
  switch (v.type) {
    case 'tenframe': return frame(v.a, v.b);
    case 'tenframe2': {
      // 10을 먼저 채우는 모습: a(주황) + b(파랑)를 두 틀에 이어서 채웁니다.
      const first = Math.min(10, v.a), firstB = Math.min(10 - first, v.b);
      const restA = v.a - first, restB = v.b - firstB;
      return frame(first, firstB) + frame(restA, restB);
    }
    case 'groups':
      return `<div class="grp">${rep(v.e, v.a)}</div><span class="op">${v.op || '+'}</span>` +
        (v.ghost ? `<div class="grp" style="border:3px dashed #ccc">${rep('❔', v.ghost)}</div>` : `<div class="grp">${rep(v.e, v.b)}</div>`);
    case 'remove':
      return `<div class="grp" style="max-width:340px">${rep(v.e, v.a - v.b)}${rep(v.e, v.b, 'gone')}</div>`;
    case 'split':
      return `<div class="grp">${rep(v.e, v.n)}</div><span class="op">→</span><div class="grp">🍽️ ${rep(v.e, v.a)}</div><div class="grp" style="border:3px dashed #ccc">🍽️ ?</div>`;
    case 'compare':
      return `<div class="grp">${rep(v.e, v.a)}</div><div class="grp">${rep(v.e, v.b)}</div>`;
    case 'line': {
      let s = '<div style="display:flex;gap:6px;align-items:center;font-family:Jua;font-size:30px">';
      for (let n = v.from; n <= v.to; n++) {
        const on = n === v.mark;
        s += `<span style="min-width:48px;text-align:center;padding:6px 4px;border-radius:12px;${on ? 'background:#ffe1ee;color:#e91e63' : 'background:#f6f1f8'}">${n === v.mark ? n : (Math.abs(n - v.mark) === 1 ? '?' : n)}</span>`;
      }
      return s + '</div>';
    }
    case 'word': {
      const minus = v.wtype === 'leave' || v.wtype === 'diff';
      if (v.wtype === 'diff') return `<div class="grp">${rep(v.e, v.a)}</div><div class="grp">${rep(v.e, v.b)}</div>`;
      if (minus) return `<div class="grp" style="max-width:340px">${rep(v.e, v.a - v.b)}${rep(v.e, v.b, 'gone')}</div>`;
      return `<div class="grp">${rep(v.e, v.a)}</div><span class="op">+</span><div class="grp">${rep(v.e, v.b)}</div>`;
    }
    default: return '';
  }
}

export function eqHTML(p) {
  return p.eq ? p.eq.replace('□', '<span class="box">&nbsp;?&nbsp;</span>') : '';
}
