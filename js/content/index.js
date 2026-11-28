import conf from './conf.js';
import talk from './talk.js';
import read from './read.js';
import math from './math.js';
import hanja from './hanja.js';
import eng from './eng.js';
import hangul from './hangul.js';
import art from './art.js';

// 영역 정보. focus: 하루 20분 묶음에서 자주 나오는 영역(대화·독해·연산).
export const AREAS = [
  { id: 'conf', name: '자신감', e: '💪', color: '#ff8fbf', desc: '나를 알고 마음 말하기', data: conf },
  { id: 'talk', name: '핑퐁 대화', e: '🏓', color: '#4fc3f7', desc: '말 주고받기', data: talk, focus: true },
  { id: 'read', name: '독해', e: '📖', color: '#ffb74d', desc: '읽고 이해하기', data: read, focus: true },
  { id: 'math', name: '연산', e: '🔢', color: '#81c784', desc: '세고 더하고 빼기', data: math, focus: true },
  { id: 'hanja', name: '한자', e: '🀄', color: '#a1887f', desc: '그림에서 온 글자', data: hanja },
  { id: 'eng', name: '영어', e: '🔤', color: '#9575cd', desc: '듣고 따라 하기', data: eng },
  { id: 'hangul', name: '한글 쓰기', e: '✏️', color: '#4db6ac', desc: '획 순서대로 쓰기', data: hangul },
  { id: 'art', name: '미술', e: '🎨', color: '#f06292', desc: '마음껏 그리기', data: art },
];

export const STAGE_NAMES = { 1: '1단계 (1~4주)', 2: '2단계 (5~8주)', 3: '3단계 (9~12주)' };

export const areaById = id => AREAS.find(a => a.id === id);

// 어른이 만든 활동(예: 오늘 있었던 상황으로 만든 핑퐁 대화). 기기에만 저장되며 앱이 연결해 줍니다.
let customProvider = () => [];
export function setCustomProvider(fn) { customProvider = typeof fn === 'function' ? fn : () => []; }

export function activitiesOf(areaId, stage) {
  const a = areaById(areaId);
  const base = (a && a.data[stage]) ? a.data[stage].map(x => ({ ...x, area: areaId, stage })) : [];
  const mine = (customProvider() || []).filter(c => c.area === areaId && c.stage === stage).map(c => ({ ...c, custom: true }));
  return [...mine, ...base];
}

export function allActivities() {
  const out = [];
  for (const a of AREAS) for (const st of [1, 2, 3]) out.push(...activitiesOf(a.id, st));
  return out;
}

export function findActivity(id) {
  return allActivities().find(x => x.id === id);
}

// 하루 20분 = 네 칸. 각 칸에서 두 영역을 보여 주고 아이가 하나를 고릅니다.
// 1칸: 대화·자신감(마음 열기) / 2칸: 독해·한글 / 3칸: 연산·영어·한자 / 4칸: 미술(마무리, 좋아하는 활동)
export const SESSION_SLOTS = [
  ['talk', 'conf'],
  ['read', 'hangul'],
  ['math', 'eng', 'hanja'],
  ['art', 'conf', 'talk'],
];
