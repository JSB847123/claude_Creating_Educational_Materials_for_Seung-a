import { byeolHTML } from './ui.js';

// 그리기 밑그림 (viewBox 800×600). 화면 캔버스와 A4 인쇄가 함께 씁니다.
const L = 'fill="none" stroke="#c9bccf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const D = 'fill="none" stroke="#c9bccf" stroke-width="4" stroke-dasharray="14 10" stroke-linecap="round"';

function star(cx, cy, R, r) {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rad = k % 2 ? r : R;
    d += `${k ? 'L' : 'M'}${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)} `;
  }
  return d + 'Z';
}

export function templateSVG(name) {
  let body = '';
  switch (name) {
    case 'star': body = `<path d="${star(400, 320, 280, 125)}" ${L}/>`; break;
    case 'faces4': {
      const labels = ['기뻐요', '슬퍼요', '화나요', '놀라요'];
      [[200, 160], [600, 160], [200, 440], [600, 440]].forEach(([x, y], k) => {
        body += `<circle cx="${x}" cy="${y - 10}" r="105" ${L}/><text x="${x}" y="${y + 130}" font-size="30" text-anchor="middle" fill="#a99bb0" font-family="Jua, sans-serif">${labels[k]}</text>`;
      });
      break;
    }
    case 'panels2':
      body = `<rect x="20" y="20" width="370" height="560" rx="20" ${L}/><rect x="410" y="20" width="370" height="560" rx="20" ${L}/>
      <text x="40" y="62" font-size="32" fill="#a99bb0" font-family="Jua">①</text><text x="430" y="62" font-size="32" fill="#a99bb0" font-family="Jua">②</text>`;
      break;
    case 'panels4':
      [[20, 20], [410, 20], [20, 310], [410, 310]].forEach(([x, y], k) => {
        body += `<rect x="${x}" y="${y}" width="370" height="270" rx="18" ${L}/><text x="${x + 16}" y="${y + 40}" font-size="30" fill="#a99bb0" font-family="Jua">${'①②③④'[k]}</text>
        <rect x="${x + 190}" y="${y + 14}" width="164" height="60" rx="28" ${D}/>`;
      });
      break;
    case 'sea':
      body = `<rect x="0" y="0" width="800" height="600" fill="#e3f4fd"/><path d="M0 60 Q100 30 200 60 T400 60 T600 60 T800 60" ${L} stroke="#90caf9"/>
      <path d="M0 560 Q200 520 400 560 T800 560 V600 H0Z" fill="#fff3d6"/>`;
      break;
    case 'butterfly':
      body = `<line x1="400" y1="40" x2="400" y2="560" ${D}/><ellipse cx="400" cy="300" rx="16" ry="150" ${L}/>
      <path d="M392 230 C300 60 120 80 150 230 C170 320 330 300 392 290" ${L}/><path d="M392 320 C320 330 180 380 230 490 C280 560 370 450 392 380" ${L}/>
      <path d="M396 160 C380 110 360 90 340 80 M404 160 C420 110 440 90 460 80" ${L}/>`;
      break;
    case 'card':
      body = `<rect x="40" y="20" width="720" height="400" rx="20" ${L}/><rect x="40" y="440" width="720" height="140" rx="20" ${D}/>
      <text x="60" y="490" font-size="28" fill="#a99bb0" font-family="Jua">한마디:</text>`;
      break;
    case 'frame':
      body = `<rect x="150" y="20" width="500" height="560" rx="30" fill="none" stroke="#e8c48a" stroke-width="22"/><rect x="180" y="50" width="440" height="500" rx="14" ${L}/>`;
      break;
    case 'mirror':
      body = `<line x1="400" y1="0" x2="400" y2="600" stroke="#b39ddb" stroke-width="3" stroke-dasharray="10 8"/>`;
      break;
    case 'byeol':
      return `<svg viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg"><g transform="translate(250 130) scale(3)" opacity="0.55">${byeolHTML(104, 'wave').replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
    default: body = '';
  }
  return `<svg viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
