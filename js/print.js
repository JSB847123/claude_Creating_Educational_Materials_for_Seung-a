import { byeolHTML, fill, shuffle } from './ui.js';
import { areaById } from './content/index.js';
import { makeProblems, setSeed } from './content/mathgen.js';
import { mathVisual, eqHTML } from './mathview.js';
import { strokesFor } from './content/strokes.js';
import { glyphSVG, resolveChars } from './engines/trace.js';
import { templateSVG } from './templates.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const opt = o => `<div class="popt">○ ${o.big ? `<span class="e" style="font-family:'Noto Serif KR',serif">${o.big}</span>` : o.e ? `<span class="e">${o.e}</span>` : ''}${o.t ? `<span>${esc(fill(o.t))}</span>` : ''}</div>`;

function footer(withFriend = true) {
  return `<div class="pf">${withFriend ? '<div class="friend">내 친구 그리는 칸</div>' : '<div style="flex:1"></div>'}
  <div class="check">오늘은… ☐ 혼자 했어요 &nbsp;☐ 힌트를 보고 했어요<br>☐ 같이 했어요 &nbsp;☐ 다음에 할래요</div></div>`;
}

function page(area, act, inst, body, opts = {}) {
  const a = areaById(area);
  return `<section class="a4" style="--ac:${a.color}">
  <div class="ph">${byeolHTML(44, opts.mood || 'happy')}<span class="tag">${a.name} · ${act.stage}단계</span><h1>${esc(act.title)}</h1><span class="date">날짜: ____월 ____일</span></div>
  <div class="inst">${esc(fill(inst))}</div>
  <div class="body">${body}</div>
  ${footer(!opts.noFriend)}</section>`;
}

const R = {
  choice(act) {
    let b = '';
    if (act.story) b += `<div class="pstory"><div style="font-size:26pt">${act.scene || ''}</div><div>${esc(fill(act.story))}</div></div>`;
    act.items.forEach((it, k) => {
      b += `<div class="pq">${k + 1}. ${it.scene && !act.story ? `<span style="font-size:20pt">${it.scene}</span> ` : ''}${esc(fill(it.q))}</div><div class="popts">${it.options.map(opt).join('')}</div>`;
    });
    return page(act.area, act, act.lang === 'en' ? '어른이 낱말을 읽어 주면 맞는 그림에 동그라미 해요.' : act.story ? '이야기를 소리 내어 읽고, 답에 동그라미 해요.' : '알맞은 것에 동그라미 해요.', b);
  },
  dialog(act) {
    let b = '';
    for (const t of act.turns) {
      if (t.who === 'friend') b += `<div class="pbub"><span style="font-size:18pt">${t.e || '🙂'}</span><b style="white-space:nowrap">${esc(t.name || '')}</b> ${esc(fill(t.text))}</div>`;
      else if (t.who === 'narr') b += `<div style="font-size:12.5pt;color:#555">📣 ${esc(fill(t.text))}</div>`;
      else if (t.text) b += `<div class="pbub me">나: ${esc(fill(t.text))}</div>`;
      else if (t.say) b += `<div class="pbub me">나: <span class="ptrace">${esc(fill(t.say))}</span></div>`;
      else if (t.options) b += `<div class="popts" style="justify-content:flex-end">${t.options.map(o => opt({ t: o.t })).join('')}</div>`;
    }
    return page(act.area, act, '대화를 읽고, 내가 할 말에 동그라미 해요. 흐린 글자는 따라 써요. 다 하면 어른과 실제로 주고받아요.', b);
  },
  sequence(act) {
    let b = '';
    if (act.story) b += `<div class="pstory"><div>${esc(fill(act.story))}</div></div>`;
    if (act.intro) b += `<div class="pq">${esc(fill(act.intro))}</div>`;
    b += `<div class="popts">${shuffle(act.cards).map(c => `<div class="popt" style="flex-direction:column;min-width:40mm"><span class="e">${c.e}</span>${esc(c.t)}<span style="border:0.5mm solid #999;border-radius:2mm;width:12mm;height:12mm;display:inline-block"></span></div>`).join('')}</div>`;
    if (act.after) b += `<div class="pbox">${esc(fill(act.after))}</div>`;
    return page(act.area, act, '일어난 순서대로 네모에 1, 2, 3을 써요.', b);
  },
  math(act) {
    setSeed(act.id.length * 97 + act.stage * 13 + new Date().getDate());
    const ps = makeProblems(act, 6);
    const b = `<div class="mgrid">${ps.map((p, k) => `<div class="mcell"><div><b>${k + 1}.</b> ${esc(p.prompt)}</div><div class="math-visual">${mathVisual(p)}</div>${p.eq ? `<div class="eq">${eqHTML(p)}</div>` : '<div class="eq">답: <span class="box">&nbsp;?&nbsp;</span></div>'}</div>`).join('')}</div>`;
    return page(act.area, act, fill(act.guide), b);
  },
  trace(act) {
    const kind = act.kind === 'hanja' ? 'hanja' : act.kind === 'alpha' ? 'alpha' : 'hangul';
    const chars = resolveChars(act);
    const cellSVG = (st, mode) => `<div class="cell">${mode ? glyphSVG(st, { mode }) : ''}</div>`;
    const block = ch => {
      const st = strokesFor(ch, kind);
      const order = st.map((_, k) => glyphSVG(st, { mode: 'upto', upto: k + 1 })).join('');
      return `<div class="pbox"><div class="order-row"><div class="cell" style="width:30mm;height:30mm">${glyphSVG(st, { mode: 'solid', numbers: true })}</div>${order}</div>
      <div class="cells" style="margin-top:2mm">${cellSVG(st, 'faint')}${cellSVG(st, 'faint')}${cellSVG(st, 'dot')}${cellSVG(st, 'dot')}${cellSVG(st)}${cellSVG(st)}</div></div>`;
    };
    // 한 장에 세 글자씩 나눕니다.
    const pages = [];
    const per = Math.ceil(chars.length / Math.ceil(chars.length / 3));
    for (let k = 0; k < chars.length; k += per) pages.push(chars.slice(k, k + per));
    return pages.map((grp, n) => page(act.area, pages.length > 1 ? { ...act, title: `${act.title} (${n + 1}/${pages.length})` } : act,
      '빨간 번호 순서대로 손가락으로 먼저 따라가요. 그다음 흐린 글자 → 점선 → 빈칸 순서로 써요.', grp.map(block).join(''), { noFriend: grp.length === 3 })).join('');
  },
  draw(act) {
    return page(act.area, act, fill(act.guide), `<div class="drawbox">${act.template && act.template !== 'none' && act.template !== 'mirror' ? templateSVG(act.template) : ''}</div>`, { noFriend: true });
  },
  multi(act) {
    return page(act.area, act, fill(act.guide), `<div class="popts">${act.options.map(o => `<div class="popt">☐ <span class="e">${o.e}</span>${esc(o.t)}</div>`).join('')}</div>
    ${act.after ? `<div class="pbox">${esc(fill(act.after))}</div>` : ''}<div class="pq">그림으로 그려도 좋아요</div><div class="drawbox"></div>`);
  },
  starjar(act) {
    const days = ['월', '화', '수', '목', '금', '토', '일'];
    return page(act.area, act, '하루에 한 칸! 오늘 해낸 일을 그리거나 쓰고 별을 색칠해요.', `<table class="ptable"><tr><th style="width:18mm;height:auto">요일</th><th style="height:auto">해낸 일</th><th style="width:22mm;height:auto">별</th></tr>${days.map(d => `<tr><td style="text-align:center;font-family:Jua">${d}</td><td></td><td style="text-align:center;font-size:24pt;color:#ddd">☆</td></tr>`).join('')}</table>
    <div class="pbox" style="font-size:11.5pt">예시: ${act.options.slice(0, 6).map(o => o.e + ' ' + o.t).join(' · ')}</div>`, { noFriend: true });
  },
  breath(act) {
    return page(act.area, act, fill(act.guide), `<div style="display:flex;justify-content:space-around;align-items:center;flex:1;font-size:16pt;text-align:center">
    <div><div style="width:45mm;height:45mm;border-radius:50%;border:0.8mm dashed #ff8fbf;margin:0 auto 4mm"></div>🌸 코로 들이쉬기 (하나, 둘, 셋, 넷)</div>
    <div><div style="width:70mm;height:70mm;border-radius:50%;border:0.8mm solid #ff8fbf;margin:0 auto 4mm"></div>🕯️ 입으로 후~ 내쉬기</div></div>
    <div class="pbox">풍선을 ${act.rounds || 4}번 크게 불었다가 작게 해요. 한 번 할 때마다 풍선 하나를 색칠해요: ${'🎈'.repeat(act.rounds || 4)}</div>`);
  },
  live(act) {
    return page(act.area, act, fill(act.guide), `<div class="pq">오늘의 주제 (하나에 동그라미)</div><div class="popts">${act.topics.map(tp => opt(tp)).join('')}</div>
    <div class="pq" style="margin-top:4mm">한 번 말할 때마다 공 하나를 색칠해요</div>
    <div style="display:flex;flex-wrap:wrap;gap:5mm">${Array.from({ length: act.target || 6 }, (_, k) => `<div style="width:24mm;height:24mm;border-radius:50%;border:0.6mm solid #4fc3f7;display:flex;align-items:center;justify-content:center;font-family:Jua;font-size:14pt">${k % 2 ? '어른' : '나'}</div>`).join('')}</div>
    <div class="pbox">팁: 대답한 뒤 "너는?" 하고 물으면 공이 넘어가요.</div>`);
  },
};

export function renderPages(acts) {
  return acts.map(a => (R[a.type] ? R[a.type](a) : '')).join('');
}

export function printActivities(acts) {
  const root = document.getElementById('print-root');
  root.innerHTML = renderPages(acts);
  setTimeout(() => window.print(), 300);
}
