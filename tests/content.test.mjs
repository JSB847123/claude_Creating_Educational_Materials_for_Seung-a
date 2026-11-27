// node --test tests/  (Node 18 이상)
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, allActivities, SESSION_SLOTS } from '../js/content/index.js';
import { strokesFor, syllableStrokes, decompose } from '../js/content/strokes.js';
import { makeProblems, MATH_KINDS, setSeed } from '../js/content/mathgen.js';

const TYPES = new Set(['choice', 'dialog', 'sequence', 'multi', 'starjar', 'breath', 'live', 'math', 'trace', 'draw']);

test('8개 영역, 각 영역 3단계', () => {
  assert.equal(AREAS.length, 8);
  for (const a of AREAS) for (const st of [1, 2, 3]) assert.ok(a.data[st]?.length >= 4, `${a.id} ${st}단계 활동 수`);
});

test('활동 id는 겹치지 않고 종류가 올바르다', () => {
  const ids = new Set();
  for (const act of allActivities()) {
    assert.ok(!ids.has(act.id), `중복 id ${act.id}`);
    ids.add(act.id);
    assert.ok(TYPES.has(act.type), `${act.id}: ${act.type}`);
    assert.ok(act.title && act.guide, `${act.id} 제목·안내`);
  }
});

test('고르기 정답 번호가 보기 범위 안에 있다', () => {
  for (const act of allActivities().filter(a => a.type === 'choice')) {
    for (const it of act.items) {
      assert.ok(it.options.length >= 2, act.id);
      if (it.answer !== 'any') assert.ok(Number.isInteger(it.answer) && it.answer >= 0 && it.answer < it.options.length, `${act.id}: ${it.q}`);
    }
  }
});

test('대화에는 맞는 답이 하나 이상 있다', () => {
  for (const act of allActivities().filter(a => a.type === 'dialog')) {
    for (const t of act.turns.filter(t => t.options)) assert.ok(t.options.some(o => o.ok), `${act.id}`);
  }
});

test('쓰기 활동의 모든 글자에 획 데이터가 있다', () => {
  for (const act of allActivities().filter(a => a.type === 'trace')) {
    const kind = act.kind === 'hanja' ? 'hanja' : act.kind === 'alpha' ? 'alpha' : 'hangul';
    if (act.chars === 'NAME') continue;
    for (const ch of act.chars) assert.ok(strokesFor(ch, kind)?.length, `${act.id}: ${ch}`);
  }
});

test('음절 분해와 획 조합', () => {
  assert.deepEqual(decompose('별'), { cho: 'ㅂ', jung: 'ㅕ', jong: 'ㄹ' });
  assert.equal(syllableStrokes('나').length, 1 + 2);
  assert.equal(syllableStrokes('별').length, 4 + 3 + 3);
  assert.equal(syllableStrokes('꽃'), null); // 쌍자음·겹모음은 아직 지원하지 않음
});

test('연산 문제: 정답이 보기에 있고 범위 안', () => {
  setSeed(42);
  for (const act of allActivities().filter(a => a.type === 'math')) {
    for (let r = 0; r < 20; r++) {
      for (const p of makeProblems(act)) {
        assert.ok(p.choices.includes(p.answer), `${act.id} ${p.kind}`);
        assert.ok(p.answer >= 0, `${act.id} 음수 없음`);
        assert.equal(new Set(p.choices).size, p.choices.length, '보기 중복 없음');
      }
    }
  }
  assert.ok(MATH_KINDS.includes('order'));
});

test('20분 묶음 칸은 존재하는 영역만 가리킨다', () => {
  const ids = new Set(AREAS.map(a => a.id));
  for (const slot of SESSION_SLOTS) for (const id of slot) assert.ok(ids.has(id));
});
