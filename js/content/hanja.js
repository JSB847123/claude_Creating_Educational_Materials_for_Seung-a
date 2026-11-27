// 5. 한자 (보조 영역: 모양에서 뜻 찾기)
const T = (id, title, chars) => ({ id, title, type: 'trace', kind: 'hanja', chars, min: 5, guide: '그림이 글자가 됐어요! 순서를 보고 손가락으로 따라 써요.' });
const Q = (id, title, items) => ({ id, title, type: 'choice', min: 4, items, guide: '그림을 보고 어떤 한자인지 찾아요.' });
const opt = ch => ({ big: ch });

export default {
  1: [
    T('hanja-1-1', '日 해, 月 달', ['日', '月']),
    T('hanja-1-2', '山 산, 水 물', ['山', '水']),
    Q('hanja-1-3', '그림과 한자 짝짓기 ①', [
      { q: '해를 보고 만든 글자는?', scene: '☀️', options: [opt('日'), opt('山')], answer: 0, hint: '네모 안에 해가 들어 있어요.' },
      { q: '달을 보고 만든 글자는?', scene: '🌙', options: [opt('水'), opt('月')], answer: 1, hint: '초승달처럼 길쭉해요.' },
      { q: '뾰족뾰족 산을 보고 만든 글자는?', scene: '⛰️', options: [opt('山'), opt('日')], answer: 0, hint: '봉우리가 세 개예요.' },
      { q: '흐르는 물을 보고 만든 글자는?', scene: '💧', options: [opt('月'), opt('水')], answer: 1, hint: '물줄기가 갈라져 흘러요.' },
    ]),
    T('hanja-1-4', '火 불, 木 나무', ['火', '木']),
    T('hanja-1-5', '人 사람, 口 입', ['人', '口']),
    Q('hanja-1-6', '그림과 한자 짝짓기 ②', [
      { q: '활활 타는 불을 보고 만든 글자는?', scene: '🔥', options: [opt('火'), opt('木')], answer: 0, hint: '양쪽에 불똥이 튀어요.' },
      { q: '나무를 보고 만든 글자는?', scene: '🌳', options: [opt('人'), opt('木')], answer: 1, hint: '가지와 뿌리가 있어요.' },
      { q: '걸어가는 사람을 옆에서 본 글자는?', scene: '🚶', options: [opt('人'), opt('口')], answer: 0, hint: '다리 두 개처럼 생겼어요.' },
      { q: '벌린 입을 보고 만든 글자는?', scene: '👄', options: [opt('日'), opt('口')], answer: 1, hint: '가운데가 비어 있는 네모예요.' },
    ]),
    { id: 'hanja-1-7', title: '나만의 그림 글자', type: 'draw', min: 6, template: 'none', guide: '좋아하는 물건 모양으로 나만의 그림 글자를 만들어요. 옛날 사람들도 이렇게 한자를 만들었어요.' },
  ],
  2: [
    T('hanja-2-1', '一 하나, 二 둘, 三 셋', ['一', '二', '三']),
    T('hanja-2-2', '上 위, 下 아래', ['上', '下']),
    T('hanja-2-3', '大 크다, 小 작다', ['大', '小']),
    T('hanja-2-4', '中 가운데', ['中']),
    Q('hanja-2-5', '뜻 찾기', [
      { q: '숫자 3을 나타내는 한자는?', scene: '🍎🍎🍎', options: [opt('二'), opt('三')], answer: 1, hint: '선이 세 개예요.' },
      { q: '"위"를 나타내는 한자는?', scene: '⬆️', options: [opt('上'), opt('下')], answer: 0, hint: '선 위로 막대가 올라가 있어요.' },
      { q: '"크다"를 나타내는 한자는?', scene: '🐘', options: [opt('小'), opt('大')], answer: 1, hint: '사람이 팔을 크게 벌린 모양이에요.' },
      { q: '"가운데"를 나타내는 한자는?', scene: '🎯', options: [opt('中'), opt('口')], answer: 0, hint: '네모 가운데를 막대가 지나가요.' },
    ]),
  ],
  3: [
    Q('hanja-3-1', '두 글자가 만나면', [
      { q: '火(불) + 山(산) = ?', scene: '🌋', options: [{ e: '🌋', t: '화산' }, { e: '🏔️', t: '눈산' }], answer: 0, hint: '불을 뿜는 산이에요.' },
      { q: '大(크다) + 人(사람) = ?', scene: '🧑', options: [{ e: '🧑', t: '어른(대인)' }, { e: '👶', t: '아기' }], answer: 0, hint: '큰 사람은 누구일까요?' },
      { q: '山(산) + 水(물) = ?', scene: '🏞️', options: [{ e: '🏞️', t: '산과 물(산수)' }, { e: '🔥', t: '불' }], answer: 0, hint: '산과 물이 같이 있는 경치예요.' },
      { q: '日(해) + 月(달)을 합치면 밝을 명(明)! 무엇이 밝을까요?', scene: '☀️🌙', options: [{ e: '💡', t: '해와 달처럼 환해요' }, { e: '🌑', t: '깜깜해요' }], answer: 0 },
    ]),
    Q('hanja-3-2', '한자 복습 퀴즈', [
      { q: '"나무"를 나타내는 한자는?', scene: '🌳', options: [opt('木'), opt('水'), opt('火')], answer: 0, hint: '가지와 뿌리가 있어요.' },
      { q: '"작다"를 나타내는 한자는?', scene: '🐜', options: [opt('大'), opt('小'), opt('中')], answer: 1, hint: '작은 점 두 개가 양쪽에 있어요.' },
      { q: '"아래"를 나타내는 한자는?', scene: '⬇️', options: [opt('上'), opt('下'), opt('一')], answer: 1, hint: '선 아래로 막대가 내려가요.' },
      { q: '"입"을 나타내는 한자는?', scene: '👄', options: [opt('日'), opt('口'), opt('中')], answer: 1, hint: '가운데에 선이 없어요.' },
    ]),
    T('hanja-3-3', '다시 써 봐요: 日 月 山', ['日', '月', '山']),
    T('hanja-3-4', '다시 써 봐요: 火 木 水', ['火', '木', '水']),
    { id: 'hanja-3-5', title: '한자 그림 카드', type: 'draw', min: 6, template: 'card', guide: '좋아하는 한자 하나를 크게 쓰고, 그 뜻을 그림으로 그려 카드를 만들어요.' },
  ],
};
