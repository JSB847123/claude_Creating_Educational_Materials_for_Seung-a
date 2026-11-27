import { store } from './store.js';

// ---------- DOM 도우미 ----------
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// 이름 넣기: {name} → 설정한 이름
export function fill(text) {
  return String(text).replaceAll('{name}', store.childName());
}

// ---------- 읽어 주기 (브라우저 음성 합성) ----------
let koVoice = null, enVoice = null;
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  koVoice = vs.find(v => /ko[-_]KR/i.test(v.lang)) || vs.find(v => /^ko/i.test(v.lang)) || null;
  enVoice = vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

export function speak(text, lang = 'ko') {
  if (!store.settings.tts || !('speechSynthesis' in window) || !text) return;
  try {
    speechSynthesis.cancel();
    const clean = fill(text).replace(/<[^>]+>/g, '').replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = lang === 'en' ? 'en-US' : 'ko-KR';
    const v = lang === 'en' ? enVoice : koVoice;
    if (v) u.voice = v;
    u.rate = lang === 'en' ? Math.min(store.settings.rate, 0.85) : store.settings.rate;
    speechSynthesis.speak(u);
  } catch { /* 음성 미지원 기기 */ }
}
export function stopSpeak() { try { speechSynthesis.cancel(); } catch { /* 무시 */ } }

export function speakBtn(text, lang = 'ko') {
  return h('button', { class: 'speak-btn', 'aria-label': '읽어 주기', onclick: e => { e.stopPropagation(); speak(text, lang); } }, '🔊');
}

// ---------- 별랑이 (독창 캐릭터: 둥근 분홍 몸 + 머리 위 노란 별 새싹) ----------
export function byeol(size = 90, mood = 'happy') {
  const eyes = {
    happy: '<path d="M37 55 q5 -7 10 0" stroke="#3a3340" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M57 55 q5 -7 10 0" stroke="#3a3340" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    think: '<ellipse cx="42" cy="54" rx="4" ry="6" fill="#3a3340"/><ellipse cx="62" cy="54" rx="4" ry="6" fill="#3a3340"/><circle cx="43.5" cy="51.5" r="1.6" fill="#fff"/><circle cx="63.5" cy="51.5" r="1.6" fill="#fff"/>',
    wave: '<ellipse cx="42" cy="54" rx="4.2" ry="6.5" fill="#3a3340"/><ellipse cx="62" cy="54" rx="4.2" ry="6.5" fill="#3a3340"/><circle cx="43.5" cy="51.5" r="1.8" fill="#fff"/><circle cx="63.5" cy="51.5" r="1.8" fill="#fff"/>',
    calm: '<path d="M37 56 h10" stroke="#3a3340" stroke-width="3.5" stroke-linecap="round"/><path d="M57 56 h10" stroke="#3a3340" stroke-width="3.5" stroke-linecap="round"/>',
  }[mood] || '';
  const mouth = mood === 'think'
    ? '<circle cx="52" cy="68" r="3.2" fill="#c2185b"/>'
    : mood === 'calm' ? '<path d="M47 67 q5 3 10 0" stroke="#c2185b" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : '<path d="M45 64 q7 9 14 0 z" fill="#c2185b"/>';
  const arm = mood === 'wave'
    ? '<ellipse cx="88" cy="40" rx="9" ry="13" transform="rotate(30 88 40)" fill="#ffa6c9"/>'
    : '<ellipse cx="88" cy="64" rx="9" ry="12" transform="rotate(-20 88 64)" fill="#ffa6c9"/>';
  const svg = `<svg class="byeol" width="${size}" height="${size}" viewBox="0 0 104 104" aria-hidden="true">
    <path d="M52 22 q-2 -7 0 -12" stroke="#7cb342" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M52 0 l3.6 7.3 8 1.2 -5.8 5.6 1.4 8 -7.2 -3.8 -7.2 3.8 1.4 -8 -5.8 -5.6 8 -1.2z" fill="#ffd54f" stroke="#f9a825" stroke-width="1.2" stroke-linejoin="round"/>
    <ellipse cx="34" cy="96" rx="15" ry="7" fill="#ef5f8f"/><ellipse cx="70" cy="96" rx="15" ry="7" fill="#ef5f8f"/>
    <ellipse cx="16" cy="64" rx="9" ry="12" transform="rotate(20 16 64)" fill="#ffa6c9"/>
    ${arm}
    <circle cx="52" cy="58" r="36" fill="#ffb8d4"/>
    <ellipse cx="44" cy="40" rx="12" ry="6" fill="#fff" opacity=".35"/>
    <ellipse cx="33" cy="66" rx="6.5" ry="4" fill="#ff80ab" opacity=".55"/><ellipse cx="71" cy="66" rx="6.5" ry="4" fill="#ff80ab" opacity=".55"/>
    ${eyes}${mouth}
  </svg>`;
  const wrap = document.createElement('span');
  wrap.innerHTML = svg;
  return wrap.firstElementChild;
}
export function byeolHTML(size = 90, mood = 'happy') { return byeol(size, mood).outerHTML; }

// ---------- 격려 ----------
const CHEERS = ['잘 찾았어요!', '좋아요!', '맞아요, 멋져요!', '천천히 잘했어요!', '그거예요!', '반짝반짝! ⭐'];
export const cheer = () => pick(CHEERS);
const RETRY = ['다시 볼까?', '한 번 더 살펴볼까요?', '괜찮아요, 힌트를 볼까요?'];
export const retry = () => pick(RETRY);

export function confetti() {
  const box = h('div', { class: 'confetti' });
  const items = ['⭐', '🌟', '💗', '✨', '🎈'];
  for (let i = 0; i < 26; i++) {
    const s = h('span', { style: { left: Math.random() * 100 + 'vw', animationDelay: Math.random() * .8 + 's' } }, pick(items));
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3400);
}

export function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2400);
}

// 별랑이 말풍선 안내
export function guide(text, mood = 'happy') {
  const line = fill(text);
  const g = h('div', { class: 'guide' }, byeol(70, mood), h('div', { class: 'bubble-say', html: line }), speakBtn(line));
  if (store.settings.autoRead) setTimeout(() => speak(line), 250);
  return g;
}

export function dots(n, now) {
  return h('div', { class: 'progress-dots', 'aria-label': `${n}개 중 ${now + 1}번째` },
    Array.from({ length: n }, (_, i) => h('span', { class: i < now ? 'ok' : i === now ? 'now' : '' })));
}

export function highlight(text, word) {
  const t = fill(text);
  if (!word) return t;
  return t.split(word).join(`<mark>${word}</mark>`);
}
