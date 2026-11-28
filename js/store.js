// 기기(브라우저) 안에만 저장합니다. 서버로 보내지 않습니다.
const KEY = 'byeollang-v1';

const DEFAULTS = {
  settings: {
    name: '',
    stages: { conf: 1, talk: 1, read: 1, math: 1, hanja: 1, eng: 1, hangul: 1, art: 1 },
    tts: true,
    autoRead: true,
    rate: 1,
    pitch: 1,
    voiceKo: '',
    voiceEn: '',
    voiceFriend: '',
    voiceFriendEn: '',
    friendPitch: 1.5,
    useRecordings: true,
    speechV: 2,
    aiPass: '',
    sessionAreas: ['talk', 'read', 'math', 'hangul', 'eng', 'hanja', 'art', 'conf'],
  },
  records: [],   // {id, ts, date, actId, area, stage, title, help, note}
  done: {},      // actId -> 완료 횟수
  stars: [],     // 별 모으기: {ts, e, t}
  gallery: [],   // {ts, title, img}
  custom: [],    // 어른이 만든 활동: {id, area, stage, type, title, guide, turns, situation, kind, created}
};

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const s = JSON.parse(raw);
    if (s.settings && s.settings.speechV !== 2) { s.settings.rate = 1; s.settings.speechV = 2; }
    return {
      ...structuredClone(DEFAULTS),
      ...s,
      settings: { ...DEFAULTS.settings, ...(s.settings || {}), stages: { ...DEFAULTS.settings.stages, ...((s.settings || {}).stages || {}) } },
    };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    // 저장 공간이 부족하면 오래된 그림부터 줄입니다.
    if (state.gallery.length > 4) {
      state.gallery = state.gallery.slice(-4);
      try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { /* 무시 */ }
    }
    return false;
  }
}

export const store = {
  get settings() { return state.settings; },
  get records() { return state.records; },
  get stars() { return state.stars; },
  get gallery() { return state.gallery; },
  childName() { return state.settings.name.trim() || '친구'; },
  setSetting(k, v) { state.settings[k] = v; save(); },
  setStage(area, n) { state.settings.stages[area] = n; save(); },
  stageOf(area) { return state.settings.stages[area] || 1; },
  timesDone(actId) { return state.done[actId] || 0; },
  addRecord(r) {
    const rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), date: today(), note: '', ...r };
    state.records.push(rec);
    if (r.help !== 'skip') state.done[r.actId] = (state.done[r.actId] || 0) + 1;
    if (state.records.length > 2000) state.records = state.records.slice(-2000);
    save();
    return rec;
  },
  updateRecord(id, patch) {
    const r = state.records.find(x => x.id === id);
    if (r) { Object.assign(r, patch); save(); }
  },
  addStar(s) { state.stars.push({ ts: Date.now(), ...s }); save(); },
  clearStars() { state.stars = []; save(); },
  // 저장되면 그림의 ts를, 실패하면 0을 돌려줍니다.
  addDrawing(title, img) {
    const ts = Date.now();
    state.gallery.push({ ts, title, img });
    if (state.gallery.length > 24) state.gallery = state.gallery.slice(-24);
    return save() ? ts : 0;
  },
  removeDrawing(ts) {
    const g = state.gallery.find(x => x.ts === ts);
    state.gallery = state.gallery.filter(x => x.ts !== ts); save();
    return g || null;
  },
  restoreDrawing(g) {
    if (!g || state.gallery.some(x => x.ts === g.ts)) return;
    state.gallery.push(g); state.gallery.sort((a, b) => a.ts - b.ts); save();
  },
  get custom() { return state.custom || []; },
  saveCustom(act) {
    state.custom = (state.custom || []).filter(c => c.id !== act.id);
    state.custom.push(act);
    return save();
  },
  removeCustom(id) { state.custom = (state.custom || []).filter(c => c.id !== id); save(); },
  exportJSON() { return JSON.stringify(state, null, 2); },
  importJSON(text) {
    const s = JSON.parse(text);
    if (!s || typeof s !== 'object' || !s.settings) throw new Error('형식이 맞지 않습니다');
    localStorage.setItem(KEY, JSON.stringify(s));
    state = load();
  },
  resetAll() { state = structuredClone(DEFAULTS); save(); },
};

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
