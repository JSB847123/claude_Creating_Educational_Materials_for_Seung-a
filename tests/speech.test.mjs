import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanForSpeech, splitSentences, voiceScore } from '../js/speech.js';

test('읽기 전 다듬기: 그림 문자·따옴표·기호 제거', () => {
  assert.equal(cleanForSpeech('친구가 인사했어요. 공을 받아서 다시 던져 줘요! 🏓'), '친구가 인사했어요. 공을 받아서 다시 던져 줘요!');
  assert.equal(cleanForSpeech('"같이 놀자!" 말해요'), '같이 놀자! 말해요');
  assert.equal(cleanForSpeech('아침 → 낮 → 밤'), '아침, 낮, 밤');
  assert.equal(cleanForSpeech('엄마·아빠'), '엄마, 아빠');
  assert.equal(cleanForSpeech('반짝반짝! ⭐'), '반짝반짝!');
  assert.equal(cleanForSpeech('① 몸을 돌려요 ② 얼굴 보기'), '첫째, 몸을 돌려요 둘째, 얼굴 보기');
});

test('문장 단위 나누기', () => {
  assert.deepEqual(splitSentences('비가 와요. 우산을 썼어요! 개구리가 울었어요?'), ['비가 와요.', '우산을 썼어요!', '개구리가 울었어요?']);
});

test('자연스러운 음성을 먼저 고른다', () => {
  const vs = [
    { name: 'Yuna (Compact)', lang: 'ko-KR', localService: true },
    { name: 'Microsoft SunHi Online (Natural) - Korean (Korea)', lang: 'ko-KR', localService: false },
    { name: 'Google 한국의', lang: 'ko-KR', localService: false },
    { name: '유나(프리미엄)', lang: 'ko-KR', localService: true },
  ].sort((a, b) => voiceScore(b) - voiceScore(a));
  assert.match(vs[0].name, /Natural/);
  assert.match(vs[1].name, /프리미엄/);
  assert.match(vs[3].name, /Compact/);
});
