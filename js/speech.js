// 읽어 주기
// 1순위: audio/manifest.json에 등록된 녹음 파일(있을 때만)
// 2순위: 기기 음성 합성. 자연스러운 음성(신경망·온라인·프리미엄)을 먼저 고르고, 문장 단위로 나눠 읽습니다.
import { store } from './store.js';

const ok = typeof window !== 'undefined' && 'speechSynthesis' in window;
let voices = [];

// 음성 이름으로 자연스러움을 어림합니다. 높을수록 먼저 고릅니다.
export function voiceScore(v) {
  const n = `${v.name} ${v.voiceURI || ''}`;
  let s = 0;
  if (/natural|neural/i.test(n)) s += 60;          // Edge: Microsoft SunHi Online (Natural)
  if (/premium|프리미엄/i.test(n)) s += 55;         // iPad/Mac: 유나(프리미엄)
  if (/enhanced|향상/i.test(n)) s += 45;            // iPad/Mac: 유나(향상된 음질)
  if (/google/i.test(n)) s += 35;                    // Chrome·안드로이드 Google 음성
  if (/samsung|삼성/i.test(n)) s += 30;
  if (/online/i.test(n)) s += 10;
  if (/sunhi|yuna|유나|seoyeon|jimin|sora/i.test(n)) s += 5;
  if (/compact|eloquence|espeak/i.test(n)) s -= 40;  // 기계음이 강한 음성
  if (v.localService === false) s += 3;
  return s;
}

function langVoices(lang) {
  const re = lang === 'en' ? /^en/i : /^ko/i;
  return voices.filter(v => re.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a));
}

export function voiceList(lang = 'ko') { return langVoices(lang); }

function pickVoice(lang) {
  const list = langVoices(lang);
  const want = lang === 'en' ? store.settings.voiceEn : store.settings.voiceKo;
  return list.find(v => v.name === want) || list[0] || null;
}

// ---------- 등장인물 목소리 ----------
// 설명(별랑이·안내) 목소리와 친구 목소리를 구별합니다.
// 1) 아이 목소리가 설치되어 있으면 그것을 씁니다(예: Microsoft SeoHyeon, Ana).
// 2) 없으면 설명과 다른 여성 목소리를 고르고, 높낮이를 올려 어린아이처럼 들리게 합니다.
const CHILD = /seohyeon|서현|\bana\b|child|kid|girl|아이|어린이/i;
const MALE = /injoon|인준|hyunsu|현수|bongjin|봉진|gookmin|국민|\bmale\b|남성|guy|david|mark|james|daniel|fred|alex\b|tom\b/i;
const FEMALE = /sunhi|선희|yuna|유나|jimin|지민|seoyeon|서연|heami|해미|sora|소라|yujin|유진|soonbok|google 한국|female|여성|samantha|zira|aria|jenny|ava|allison|susan|karen|moira|tessa|google us english/i;

export function friendScore(v, narrator) {
  const n = `${v.name} ${v.voiceURI || ''}`;
  let s = voiceScore(v) * 0.3;
  if (CHILD.test(n)) s += 100;
  if (FEMALE.test(n)) s += 30;
  if (MALE.test(n)) s -= 80;
  if (narrator && v.name === narrator.name) s -= 25; // 같은 목소리면 높낮이로만 구별되므로 뒤로
  return s;
}

export function childVoiceAvailable(lang = 'ko') {
  return langVoices(lang).some(v => CHILD.test(`${v.name} ${v.voiceURI || ''}`));
}

function pickFriendVoice(lang) {
  const list = langVoices(lang);
  const narrator = pickVoice(lang);
  const want = lang === 'en' ? store.settings.voiceFriendEn : store.settings.voiceFriend;
  const chosen = list.find(v => v.name === want);
  if (chosen) return chosen;
  return list.slice().sort((a, b) => friendScore(b, narrator) - friendScore(a, narrator))[0] || narrator;
}

export function friendVoiceList(lang = 'ko') {
  const narrator = pickVoice(lang);
  return langVoices(lang).slice().sort((a, b) => friendScore(b, narrator) - friendScore(a, narrator));
}

// 친구마다 높낮이를 조금씩 달리해 서로도 구별되게 합니다.
const CHAR_PITCH = { '하린': 1, 'Harin': 1, '토리': 0.93, 'Tori': 0.93 };
const ADULTS = /엄마|아빠|선생님|teacher|mom|dad/i;

export function roleFor(who, name = '') {
  if (who === 'friend') return ADULTS.test(name) ? 'adult' : 'friend';
  return 'narrator';
}

function voiceSetup(lang, role, name) {
  const base = store.settings.rate || 1;
  if (role === 'friend') {
    const v = pickFriendVoice(lang);
    const isChild = v && CHILD.test(`${v.name} ${v.voiceURI || ''}`);
    // 아이 목소리가 아니면 높낮이를 올리고 조금 빠르게 해 어린아이 말투에 가깝게 합니다.
    const p = isChild ? 1.05 : (store.settings.friendPitch || 1.5);
    return { v, pitch: Math.min(2, p * (CHAR_PITCH[name] || 1)), rate: Math.min(1.4, base * (isChild ? 1 : 1.06)) };
  }
  if (role === 'adult') {
    const v = pickFriendVoice(lang);
    return { v, pitch: 1.05, rate: base * 0.97 };
  }
  return { v: pickVoice(lang), pitch: store.settings.pitch || 1, rate: base };
}

function loadVoices() { voices = ok ? speechSynthesis.getVoices() : []; }
if (ok) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}
export function onVoicesReady(fn) {
  let done = false;
  const run = () => { if (done) return; done = true; loadVoices(); fn(); };
  if (!ok || speechSynthesis.getVoices().length) return run();
  speechSynthesis.addEventListener?.('voiceschanged', run, { once: true });
  setTimeout(run, 1500); // 음성 목록 알림이 오지 않는 기기 대비
}

// 소리 내어 읽기 좋게 다듬기: 그림 문자, 기호, 따옴표를 빼고 쉼을 넣습니다.
export function cleanForSpeech(text) {
  return String(text)
    .replace(/<[^>]+>/g, '')
    .replace(/\p{Extended_Pictographic}|️|‍/gu, '')
    .replace(/[①②③④⑤]/g, m => ' ' + '첫째,둘째,셋째,넷째,다섯째'.split(',')['①②③④⑤'.indexOf(m)] + ', ')
    .replace(/\s*→\s*/g, ', ')
    .replace(/·/g, ', ')
    .replace(/["“”'‘’「」]/g, '')
    .replace(/~/g, '')
    .replace(/\(([^)]*)\)/g, ', $1, ')
    .replace(/___+/g, '무엇')
    .replace(/\s*,\s*(,\s*)+/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,]+|[\s,]+$/g, '')
    .trim();
}

// 문장 단위로 나눕니다. 긴 문장 하나를 한 번에 읽으면 일부 브라우저에서 중간에 끊기거나 억양이 단조로워집니다.
export function splitSentences(text) {
  return text.split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(Boolean);
}

// ---------- 녹음 파일 (선택) ----------
// audio/manifest.json: { "역할|이름|문장": "파일.mp3" }. 역할은 narrator·friend·adult.
// 예전 형식("문장": "파일.mp3")도 설명 목소리로 받아 줍니다.
let manifest = null;
const manifestReady = (typeof fetch !== 'undefined' && typeof window !== 'undefined')
  ? Promise.race([
    fetch('audio/manifest.json').then(r => (r.ok ? r.json() : null)).then(m => { manifest = m; }).catch(() => {}),
    new Promise(r => setTimeout(r, 1500)),
  ])
  : Promise.resolve();
export function recordingKey(role, name, clean) { return `${role}|${name || ''}|${clean}`; }
function recordedFile(role, name, clean) {
  if (!manifest) return null;
  return manifest[recordingKey(role, name, clean)] || manifest[recordingKey(role, '', clean)] || (role === 'narrator' ? manifest[clean] : null) || null;
}

function utter(text, lang, role = 'narrator', name = '') {
  const { v, pitch, rate } = voiceSetup(lang, role, name);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = v?.lang || (lang === 'en' ? 'en-US' : 'ko-KR');
  try { if (v) u.voice = v; } catch { /* 일부 브라우저에서 목소리 지정 실패 시 기본 목소리 */ }
  u.rate = lang === 'en' ? Math.min(rate, 0.95) : rate;
  u.pitch = pitch;
  return u;
}

// ---------- 차례대로 읽기 ----------
// 녹음 파일과 기기 음성이 섞여도 순서가 지켜지도록 하나의 줄로 재생합니다.
let token = 0;
let queueItems = [];
let busy = false;
let audioEl = null;
let current = null;        // 크롬에서 utterance가 정리되어 onend가 사라지는 것을 막기 위해 붙잡아 둠
let watchdog = null;
let justStopped = false;

function next(my) {
  if (my !== token) return;
  clearTimeout(watchdog);
  busy = false; current = null;
  pump();
}

function pump() {
  if (busy || !queueItems.length) return;
  busy = true;
  const my = token;
  const item = queueItems.shift();
  if (item.file) {
    try {
      audioEl = new Audio(`audio/${item.file}`);
      audioEl.onended = () => next(my);
      audioEl.onerror = () => { queueItems.unshift(...item.fallback); next(my); };
      audioEl.play().catch(() => { queueItems.unshift(...item.fallback); next(my); });
    } catch { queueItems.unshift(...item.fallback); next(my); }
    return;
  }
  if (!ok) { next(my); return; }
  const start = () => {
    if (my !== token) return;
    const u = utter(item.text, item.lang, item.role, item.name);
    current = u;
    u.onend = () => next(my);
    u.onerror = () => next(my);
    // onend가 오지 않는 브라우저 대비: 글자 수로 어림한 시간이 지나면 다음으로 넘어갑니다.
    watchdog = setTimeout(() => next(my), 2500 + item.text.length * 320);
    speechSynthesis.speak(u);
  };
  // 크롬은 cancel 직후 바로 speak하면 첫 문장을 건너뛰는 일이 있어 잠깐 기다립니다.
  if (justStopped) { justStopped = false; setTimeout(start, 80); } else start();
}

// queue: true면 앞 문장을 끊지 않고 이어서 읽습니다(대화처럼 차례로 말할 때).
export function speak(text, lang = 'ko', fillFn = t => t, { queue = false, role = 'narrator', name = '' } = {}) {
  if (!store.settings.tts || !text) return;
  const clean = cleanForSpeech(fillFn(text));
  if (!clean) return;
  if (!queue) stopSpeak();
  const my = token;
  const enqueue = () => {
    if (my !== token) return;
    const tts = splitSentences(clean).map(t => ({ text: t, lang, role, name }));
    const file = store.settings.useRecordings === false ? null : recordedFile(role, name, clean);
    if (file) queueItems.push({ file, fallback: tts });
    else queueItems.push(...tts);
    pump();
  };
  // 녹음 목록을 처음 불러오는 동안에는 기다렸다가 순서대로 넣습니다.
  if (manifest) enqueue(); else manifestReady.then(enqueue);
}

export function stopSpeak() {
  token++;
  queueItems = [];
  busy = false; current = null;
  clearTimeout(watchdog);
  justStopped = true;
  try { audioEl?.pause(); } catch { /* 무시 */ }
  try { if (ok) speechSynthesis.cancel(); } catch { /* 무시 */ }
}
