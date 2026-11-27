// 6. 영어 (노출·친숙함 중심)
const T = (id, title, chars) => ({ id, title, type: 'trace', kind: 'alpha', chars, min: 5, guide: '알파벳을 듣고, 순서대로 손가락으로 따라 써요.' });
const L = (id, title, items, guide = '잘 듣고 맞는 그림을 눌러요. 🔊를 누르면 다시 들을 수 있어요.') => ({ id, title, type: 'choice', min: 5, lang: 'en', items, guide });
const it = (word, e, others) => ({ listen: word, q: `"${word}"는 어느 그림일까요?`, options: [{ e, t: word }, ...others.map(([w, x]) => ({ e: x, t: w }))], answer: 0, hint: '첫소리를 잘 들어 봐요.' });

export default {
  1: [
    T('eng-1-1', 'A B C D', ['A', 'B', 'C', 'D']),
    L('eng-1-2', '듣고 찾기 A~D', [it('apple', '🍎', [['ball', '⚽']]), it('ball', '⚽', [['dog', '🐶']]), it('cat', '🐱', [['apple', '🍎']]), it('dog', '🐶', [['cat', '🐱']])]),
    T('eng-1-3', 'E F G H', ['E', 'F', 'G', 'H']),
    T('eng-1-4', 'I J K L M', ['I', 'J', 'K', 'L', 'M']),
    L('eng-1-5', '듣고 찾기 E~M', [it('egg', '🥚', [['fish', '🐟']]), it('fish', '🐟', [['hat', '👒']]), it('kite', '🪁', [['lion', '🦁']]), it('moon', '🌙', [['egg', '🥚']])]),
    T('eng-1-6', 'N O P Q R S', ['N', 'O', 'P', 'Q', 'R', 'S']),
    T('eng-1-7', 'T U V W X Y Z', ['T', 'U', 'V', 'W', 'X', 'Y', 'Z']),
    L('eng-1-8', '듣고 찾기 N~Z', [it('octopus', '🐙', [['pig', '🐷']]), it('rabbit', '🐰', [['star', '⭐']]), it('tree', '🌳', [['whale', '🐳']]), it('zebra', '🦓', [['rabbit', '🐰']])]),
  ],
  2: [
    L('eng-2-1', '동물 친구들', [it('cat', '🐱', [['dog', '🐶'], ['fish', '🐟']]), it('bird', '🐦', [['cat', '🐱'], ['pig', '🐷']]), it('rabbit', '🐰', [['bear', '🐻'], ['bird', '🐦']]), it('bear', '🐻', [['dog', '🐶'], ['rabbit', '🐰']])]),
    L('eng-2-2', '색깔', [it('red', '🔴', [['blue', '🔵'], ['yellow', '🟡']]), it('blue', '🔵', [['green', '🟢'], ['red', '🔴']]), it('yellow', '🟡', [['pink', '🩷'], ['blue', '🔵']]), it('pink', '🩷', [['green', '🟢'], ['yellow', '🟡']])]),
    L('eng-2-3', '숫자 1~5', [it('one', '1️⃣', [['two', '2️⃣'], ['three', '3️⃣']]), it('three', '3️⃣', [['five', '5️⃣'], ['one', '1️⃣']]), it('five', '5️⃣', [['four', '4️⃣'], ['two', '2️⃣']]), it('four', '4️⃣', [['three', '3️⃣'], ['five', '5️⃣']])]),
    L('eng-2-4', '먹을 것', [it('apple', '🍎', [['banana', '🍌'], ['milk', '🥛']]), it('banana', '🍌', [['cookie', '🍪'], ['apple', '🍎']]), it('milk', '🥛', [['juice', '🧃'], ['banana', '🍌']]), it('cookie', '🍪', [['milk', '🥛'], ['apple', '🍎']])]),
    L('eng-2-5', '내 몸', [it('eye', '👁️', [['nose', '👃'], ['hand', '✋']]), it('nose', '👃', [['ear', '👂'], ['eye', '👁️']]), it('hand', '✋', [['foot', '🦶'], ['nose', '👃']]), it('ear', '👂', [['hand', '✋'], ['eye', '👁️']])]),
    { id: 'eng-2-6', title: '좋아하는 것 그리기', type: 'draw', min: 5, template: 'none', guide: 'I like ___! 좋아하는 것을 그리고, 엄마·아빠에게 영어 이름을 물어봐요.' },
  ],
  3: [
    {
      id: 'eng-3-1', title: 'Hello! 인사하기', type: 'dialog', min: 5, lang: 'en',
      guide: '영어로 인사해요. 🔊를 눌러 듣고 따라 말해요.',
      turns: [
        { who: 'friend', name: 'Tori', e: '🐰', text: 'Hello! I am Tori.' },
        { who: 'me', options: [{ t: 'Hello! I am {name}.', ok: true }, { t: 'Bye!', ok: false, why: '처음 만나면 "Hello!"라고 해요.' }] },
        { who: 'friend', name: 'Tori', e: '🐰', text: 'Nice to meet you!' },
        { who: 'me', options: [{ t: 'Nice to meet you, too!', ok: true }] },
        { who: 'me', say: 'Hello!' },
      ],
    },
    {
      id: 'eng-3-2', title: 'How are you?', type: 'dialog', min: 5, lang: 'en',
      guide: '기분을 영어로 말해요.',
      turns: [
        { who: 'friend', name: 'Harin', e: '👧', text: 'How are you?' },
        { who: 'me', options: [{ t: "I'm happy! 😊", ok: true }, { t: "I'm sad. 😢", ok: true }, { t: "I'm tired. 😴", ok: true }] },
        { who: 'friend', name: 'Harin', e: '👧', text: 'Me too! And you?' },
        { who: 'narr', text: '"And you?"는 "너는?"이라는 뜻이에요. 핑퐁!' },
        { who: 'me', say: 'How are you?' },
      ],
    },
    {
      id: 'eng-3-3', title: 'Thank you! / Sorry!', type: 'choice', min: 4, lang: 'en',
      guide: '이럴 때는 영어로 뭐라고 할까요?',
      items: [
        { q: '친구가 선물을 줬어요.', scene: '🎁', listen: 'Thank you!', options: [{ e: '🙏', t: 'Thank you!' }, { e: '👋', t: 'Bye!' }], answer: 0, hint: '고마울 때 하는 말이에요.' },
        { q: '친구 발을 밟았어요.', scene: '🦶💥', listen: "I'm sorry!", options: [{ e: '😆', t: 'Yay!' }, { e: '🙇', t: "I'm sorry!" }], answer: 1, hint: '미안할 때 하는 말이에요.' },
        { q: '집에 갈 시간이에요.', scene: '🏠', listen: 'Bye!', options: [{ e: '👋', t: 'Bye!' }, { e: '🌞', t: 'Hello!' }], answer: 0, hint: '헤어질 때 하는 말이에요.' },
      ],
    },
    {
      id: 'eng-3-4', title: 'Can I play?', type: 'dialog', min: 5, lang: 'en',
      guide: '"같이 놀아도 돼?"를 영어로 해 봐요.',
      turns: [
        { who: 'narr', text: '친구들이 공놀이를 하고 있어요. ⚽' },
        { who: 'me', options: [{ t: 'Can I play?', ok: true }] },
        { who: 'friend', name: 'Tori', e: '🐰', text: 'Sure! Let\'s play!' },
        { who: 'me', options: [{ t: 'Yay! Thank you!', ok: true }] },
        { who: 'me', say: 'Can I play?' },
      ],
    },
    L('eng-3-5', '복습: 무엇일까요?', [it('star', '⭐', [['moon', '🌙'], ['tree', '🌳']]), it('whale', '🐳', [['fish', '🐟'], ['octopus', '🐙']]), it('umbrella', '☂️', [['hat', '👒'], ['kite', '🪁']]), it('lion', '🦁', [['zebra', '🦓'], ['cat', '🐱']])]),
  ],
};
