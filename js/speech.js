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
let manifest = null;
if (typeof fetch !== 'undefined' && typeof window !== 'undefined') {
  fetch('audio/manifest.json').then(r => (r.ok ? r.json() : null)).then(m => { manifest = m; }).catch(() => {});
}
let audioEl = null;
function playRecorded(clean) {
  const file = manifest && manifest[clean];
  if (!file) return false;
  try {
    audioEl?.pause();
    audioEl = new Audio(`audio/${file}`);
    audioEl.play().catch(() => {});
    return true;
  } catch { return false; }
}

let token = 0;
let pending = [];   // cancel 직후 잠깐 모아 두는 문장
let flushTimer = null;

function utter(text, lang) {
  const v = pickVoice(lang);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = v?.lang || (lang === 'en' ? 'en-US' : 'ko-KR');
  if (v) u.voice = v;
  u.rate = lang === 'en' ? Math.min(store.settings.rate, 0.9) : store.settings.rate;
  u.pitch = store.settings.pitch || 1;
  return u;
}

// queue: true면 앞 문장을 끊지 않고 이어서 읽습니다(대화처럼 차례로 말할 때).
export function speak(text, lang = 'ko', fillFn = t => t, { queue = false } = {}) {
  if (!store.settings.tts || !text) return;
  const clean = cleanForSpeech(fillFn(text));
  if (!clean) return;
  if (!queue) {
    stopSpeak();
    if (playRecorded(clean)) return;
  } else if (audioEl && !audioEl.paused && !manifest?.[clean]) {
    // 녹음 재생 중이면 끝난 뒤 읽습니다.
    audioEl.addEventListener('ended', () => speak(text, lang, fillFn), { once: true });
    return;
  } else if (!(ok && speechSynthesis.speaking) && !pending.length && playRecorded(clean)) return;
  if (!ok) return;
  for (const p of splitSentences(clean)) pending.push([p, lang]);
  // 크롬은 cancel 직후 바로 speak하면 첫 문장을 건너뛰는 일이 있어 잠깐 모았다가 읽습니다.
  if (!flushTimer) {
    const my = token;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      if (my !== token) return;
      for (const [p, l] of pending.splice(0)) speechSynthesis.speak(utter(p, l));
    }, 60);
  }
}

export function stopSpeak() {
  token++;
  pending = [];
  clearTimeout(flushTimer); flushTimer = null;
  try { audioEl?.pause(); } catch { /* 무시 */ }
  try { if (ok) speechSynthesis.cancel(); } catch { /* 무시 */ }
}
