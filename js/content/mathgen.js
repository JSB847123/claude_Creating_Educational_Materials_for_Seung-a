// 연산 문제 만들기 (화면·인쇄 공통, DOM 없음)
const ITEMS = ['🍎', '⭐', '🐟', '🍓', '🎈', '🌸', '🐥', '🍪', '🚗', '🐞'];
const NAMES = ['별랑이', '토리', '하린'];
const THINGS = [
  { e: '🍎', n: '사과', u: '개' }, { e: '🍪', n: '쿠키', u: '개' }, { e: '🎈', n: '풍선', u: '개' },
  { e: '🐟', n: '물고기', u: '마리' }, { e: '🌸', n: '꽃', u: '송이' }, { e: '🖍️', n: '크레파스', u: '개' },
  { e: '🐥', n: '병아리', u: '마리' }, { e: '⭐', n: '별 스티커', u: '장' },
];

let seed = Date.now() % 100000;
export function setSeed(s) { seed = s; }
function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pickR = arr => arr[Math.floor(rnd() * arr.length)];

function choicesFor(ans, lo = 0, hi = 20) {
  const set = new Set([ans]);
  const near = [ans - 1, ans + 1, ans - 2, ans + 2, ans + 3].filter(n => n >= lo && n <= hi);
  while (set.size < 3 && near.length) set.add(near.splice(Math.floor(rnd() * near.length), 1)[0]);
  while (set.size < 3) set.add(ri(lo, hi));
  return [...set].sort((a, b) => a - b);
}

const GEN = {
  // 10칸 틀 세기
  count(o) {
    const n = ri(o.min ?? 3, o.max ?? 10);
    return { kind: 'count', prompt: '동그라미는 모두 몇 개일까요?', visual: { type: 'tenframe', a: n, b: 0 }, eq: '□ 개', answer: n, choices: choicesFor(n, 1, 10), hint: '위 줄은 5개예요. 5에서 이어서 세어 봐요.' };
  },
  // 그림 덧셈
  add(o) {
    const max = o.max ?? 10;
    const a = ri(1, max - 1), b = ri(1, Math.min(max - a, o.maxB ?? 9));
    const e = pickR(ITEMS);
    const vis = max > 10 ? { type: 'tenframe2', a, b } : { type: 'groups', e, a, b, op: '+' };
    return { kind: 'add', prompt: '모두 몇 개일까요?', visual: vis, eq: `${a} + ${b} = □`, answer: a + b, choices: choicesFor(a + b, 0, max), hint: `${a}에서 ${b}만큼 이어서 세어 봐요.` };
  },
  // 그림 뺄셈 (지우며 빼기)
  sub(o) {
    const max = o.max ?? 10;
    const a = ri(2, max), b = ri(1, Math.min(a - 1, o.maxB ?? 9));
    const e = pickR(ITEMS);
    return { kind: 'sub', prompt: `${b}개가 없어졌어요. 몇 개 남았을까요?`, visual: { type: 'remove', e, a, b }, eq: `${a} - ${b} = □`, answer: a - b, choices: choicesFor(a - b, 0, max), hint: '흐려진 것은 빼고, 남은 것만 세어 봐요.' };
  },
  // 10 만들기
  make10() {
    const a = ri(1, 9);
    return { kind: 'make10', prompt: '10이 되려면 몇 개 더 있어야 할까요?', visual: { type: 'tenframe', a, b: 0 }, eq: `${a} + □ = 10`, answer: 10 - a, choices: choicesFor(10 - a, 1, 9), hint: '빈칸을 세어 봐요.' };
  },
  // 가르기
  split(o) {
    const n = ri(o.min ?? 3, o.max ?? 10), a = ri(1, n - 1);
    const e = pickR(ITEMS);
    return { kind: 'split', prompt: `${n}개를 두 접시에 나누었어요. 한 접시에 ${a}개면, 다른 접시에는 몇 개일까요?`, visual: { type: 'split', e, n, a }, eq: `${n} → ${a} 와 □`, answer: n - a, choices: choicesFor(n - a, 0, n), hint: `${n}개 중에서 ${a}개를 빼고 남은 것을 세어요.` };
  },
  // 빈칸 덧셈
  missing(o) {
    const max = o.max ?? 10;
    const c = ri(3, max), a = ri(1, c - 1);
    return { kind: 'missing', prompt: '□에 들어갈 수는?', visual: { type: 'groups', e: pickR(ITEMS), a, b: 0, ghost: c - a, op: '+' }, eq: `${a} + □ = ${c}`, answer: c - a, choices: choicesFor(c - a, 0, max), hint: `${a}에서 ${c}까지 몇 번 더 세야 할까요?` };
  },
  // 크기 비교
  compare(o) {
    const max = o.max ?? 10;
    let a = ri(1, max), b = ri(1, max);
    while (a === b) b = ri(1, max);
    const big = rnd() < 0.5;
    const ans = big ? Math.max(a, b) : Math.min(a, b);
    return { kind: 'compare', prompt: big ? '어느 쪽이 더 많을까요?' : '어느 쪽이 더 적을까요?', visual: { type: 'compare', e: pickR(ITEMS), a, b }, eq: '', answer: ans, choices: [a, b], hint: '하나씩 짝을 지어 보면 남는 쪽이 더 많아요.' };
  },
  // 바로 앞의 수 / 바로 뒤의 수 (전·후 문법 연습)
  order(o) {
    const max = o.max ?? 20;
    const n = ri(2, max - 1);
    const after = rnd() < 0.5;
    const ans = after ? n + 1 : n - 1;
    return { kind: 'order', prompt: after ? `${n} 바로 다음(뒤)에 오는 수는?` : `${n} 바로 전(앞)에 오는 수는?`, visual: { type: 'line', from: Math.max(0, n - 3), to: Math.min(max, n + 3), mark: n }, eq: after ? `${n}, □` : `□, ${n}`, answer: ans, choices: choicesFor(ans, 0, max + 1), hint: after ? '수직선에서 오른쪽으로 한 칸 가요.' : '수직선에서 왼쪽으로 한 칸 가요.' };
  },
  // 이야기 문제
  word(o) {
    const max = o.max ?? 10;
    const t = pickR(THINGS), p = pickR(NAMES), q = pickR(NAMES.filter(x => x !== p));
    const type = pickR(o.types || ['join', 'leave']);
    let a, b, text, ans, eq;
    if (type === 'join') {
      a = ri(1, max - 1); b = ri(1, Math.min(max - a, 9));
      text = `${p}는 ${t.n} ${a}${t.u}를 가지고 있어요. ${q}가 ${b}${t.u}를 더 주었어요. ${t.n}는 모두 몇 ${t.u}일까요?`;
      ans = a + b; eq = `${a} + ${b} = □`;
    } else if (type === 'leave') {
      a = ri(2, max); b = ri(1, Math.min(a - 1, 9));
      text = `${p}에게 ${t.n} ${a}${t.u}가 있었어요. ${q}에게 ${b}${t.u}를 주었어요. 남은 ${t.n}는 몇 ${t.u}일까요?`;
      ans = a - b; eq = `${a} - ${b} = □`;
    } else if (type === 'before') {
      a = ri(1, max - 1); b = ri(1, Math.min(max - a, 9));
      text = `${p}는 점심을 먹기 전에 ${t.n} ${a}${t.u}를, 먹은 후에 ${b}${t.u}를 그렸어요. 모두 몇 ${t.u}를 그렸을까요?`;
      ans = a + b; eq = `${a} + ${b} = □`;
    } else { // compare-diff
      a = ri(3, max); b = ri(1, a - 1);
      text = `${p}는 ${t.n} ${a}${t.u}, ${q}는 ${b}${t.u}를 가지고 있어요. ${p}가 몇 ${t.u} 더 많을까요?`;
      ans = a - b; eq = `${a} - ${b} = □`;
    }
    return { kind: 'word', prompt: text, visual: { type: 'word', e: t.e, a, b, wtype: type }, eq, answer: ans, choices: choicesFor(ans, 0, max), hint: '그림을 보며 다시 읽어 봐요. 더해요? 빼요?' };
  },
};

export function makeProblems(spec, count) {
  const kinds = spec.kinds;
  const out = [];
  for (let i = 0; i < (count ?? spec.count ?? 5); i++) {
    const k = kinds[i % kinds.length];
    // 첫 문제는 쉽게: 범위를 줄입니다.
    const opts = i === 0 ? { ...spec, max: Math.min(spec.max ?? 10, 5), min: 2, maxB: 2 } : spec;
    out.push(GEN[k](opts));
  }
  return out;
}

export const MATH_KINDS = Object.keys(GEN);
