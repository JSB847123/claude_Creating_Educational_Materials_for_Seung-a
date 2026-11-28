import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, FRIENDS, makeDialog, validateDialog, normalizeDialog, maskName } from '../js/situation.js';
import { activitiesOf, setCustomProvider, allActivities } from '../js/content/index.js';
import handler from '../api/situation.js';

test('모든 상황 종류·상대로 만든 대화가 형식 점검을 통과', () => {
  for (const k of KINDS) for (const f of Object.keys(FRIENDS)) {
    const d = makeDialog({ situation: '놀이터에서 그네를 기다렸어요.', kind: k.id, friend: f });
    assert.deepEqual(validateDialog(d), [], `${k.id}/${f}`);
    assert.equal(d.turns[0].who, 'narr');
    assert.ok(d.turns.some(t => t.options?.some(o => !o.ok && o.why)), '덜 알맞은 보기에 힌트');
    assert.equal(d.turns.at(-1).who, 'me');
  }
});

test('어른이 쓴 말이 대화에 들어감', () => {
  const d = makeDialog({ kind: 'wait', friend: '토리', friendSays: '"나 더 탈 거야"', goodLine: '다음에 나도 타도 돼?' });
  assert.equal(d.turns[0].text, '나 더 탈 거야');
  assert.equal(d.turns[0].name, '토리');
  assert.equal(d.turns[1].options[0].t, '"다음에 나도 타도 돼?"');
  assert.equal(d.turns.at(-1).say, '다음에 나도 타도 돼?');
});

test('형식 점검이 잘못된 대화를 막음', () => {
  assert.ok(validateDialog({ title: '', turns: [] }).length);
  assert.ok(validateDialog({ title: 'a', turns: [{ who: 'friend', name: '하린', text: '안녕' }] }).length, '아이 차례 없음');
  assert.ok(validateDialog({ title: 'a', turns: [{ who: 'me', options: [{ t: 'x', ok: false }, { t: 'y', ok: false }] }] }).length, '좋은 말 없음');
});

test('AI 결과 정리: 모르는 이름은 하린, 따옴표·괄호 처리', () => {
  const d = normalizeDialog({ title: '제목', guide: '', turns: [
    { who: 'friend', name: '민수', text: '안녕' },
    { who: 'me', options: [{ t: '안녕!', ok: true }, { t: '(도망가요)', ok: false, why: '' }] },
    { who: 'me', say: '안녕!' }, { who: 'x', hack: 1 }] });
  assert.equal(d.turns[0].name, '하린');
  assert.equal(d.turns[1].options[0].t, '"안녕!"');
  assert.equal(d.turns[1].options[1].t, '(도망가요)');
  assert.ok(d.turns[1].options[1].why);
  assert.deepEqual(validateDialog(d), []);
});

test('이름 가리기', () => {
  assert.equal(maskName('승아가 울었어요. 승아야', '승아'), '{name}가 울었어요. {name}야');
  assert.equal(maskName('그대로', ''), '그대로');
});

test('어른이 만든 대화가 해당 단계 목록 맨 앞에 들어감', () => {
  const mine = { id: 'my-1', area: 'talk', stage: 2, type: 'dialog', title: 't', turns: makeDialog({ kind: 'help' }).turns };
  setCustomProvider(() => [mine]);
  assert.equal(activitiesOf('talk', 2)[0].id, 'my-1');
  assert.equal(activitiesOf('talk', 2)[0].custom, true);
  assert.ok(!activitiesOf('talk', 1).some(a => a.id === 'my-1'));
  assert.ok(allActivities().some(a => a.id === 'my-1'));
  setCustomProvider(null);
  assert.ok(!allActivities().some(a => a.id === 'my-1'));
});

function fakeRes() {
  const r = { code: 0, body: null, headers: {} };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.status = c => { r.code = c; return r; };
  r.json = b => { r.body = b; return r; };
  return r;
}

test('서버 함수: 키가 없으면 준비 안 됨, 암호 확인', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  let res = fakeRes(); await handler({ method: 'GET' }, res);
  assert.deepEqual([res.code, res.body.ready], [200, false]);
  res = fakeRes(); await handler({ method: 'POST', body: { situation: '그네를 기다렸어요' } }, res);
  assert.equal(res.code, 503);
  process.env.ANTHROPIC_API_KEY = 'test'; process.env.SITUATION_PASSCODE = 'abc';
  res = fakeRes(); await handler({ method: 'POST', body: { situation: '그네를 기다렸어요', passcode: 'x' } }, res);
  assert.equal(res.code, 401);
  res = fakeRes(); await handler({ method: 'POST', body: JSON.stringify({ situation: '짧', passcode: 'abc' }) }, res);
  assert.equal(res.code, 400);
  delete process.env.ANTHROPIC_API_KEY; delete process.env.SITUATION_PASSCODE;
});
