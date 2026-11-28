// 오늘 있었던 상황으로 핑퐁 대화 만들기
// 1) 틀(템플릿)로 바로 만들기: 인터넷이나 키 없이 기기 안에서 만듭니다.
// 2) AI로 초안 만들기(선택): Vercel 서버 함수(api/situation.js)가 있을 때만. 키는 서버에만 있습니다.
// 어느 쪽이든 어른이 고친 뒤 "핑퐁 대화에 넣기"를 눌러야 아이 화면에 나타납니다.

export const FRIENDS = {
  '하린': { e: '👧' },
  '토리': { e: '🐰' },
  '엄마': { e: '👩' },
  '아빠': { e: '👨' },
  '선생님': { e: '🧑‍🏫' },
};

export const KINDS = [
  { id: 'wait', label: '차례 기다리기·부탁하기', example: '놀이터에서 그네를 타고 싶었는데 친구가 계속 탔어요.' },
  { id: 'join', label: '같이 놀자고 말하기', example: '친구들이 블록 놀이를 하는데 끼고 싶었어요.' },
  { id: 'refused', label: '"싫어"를 들었을 때', example: '같이 놀자고 했는데 친구가 싫다고 했어요.' },
  { id: 'help', label: '도와 달라고 말하기', example: '신발 끈이 풀렸는데 혼자 못 묶었어요.' },
  { id: 'sorry', label: '실수했을 때 사과하기', example: '모르고 친구 그림에 물을 쏟았어요.' },
  { id: 'upset', label: '속상한 마음 말하기', example: '친구가 내 그림을 보고 이상하다고 했어요.' },
  { id: 'comfort', label: '친구를 위로하기', example: '친구가 넘어져서 울었어요.' },
  { id: 'thanks', label: '고마움·칭찬 말하기', example: '친구가 색연필을 빌려줬어요.' },
  { id: 'other', label: '그 밖의 상황', example: '' },
];

const q = t => `"${t}"`;
const tidy = t => String(t || '').trim().replace(/\s+/g, ' ').replace(/^["“”']+|["“”']+$/g, '');

// 상황별 기본 대사. friendSays·goodLine은 어른이 쓴 말이 있으면 그것으로 바꿉니다.
const T = {
  wait: {
    title: '차례를 기다리고 부탁하기',
    friendSays: '나 이거 조금만 더 할래.',
    good: ['그럼 다음에 나도 해도 돼?', '몇 번 더 하고 바꿔 줄래?'],
    bad: { t: '(말없이 뺏어요)', why: '뺏으면 친구가 깜짝 놀라고 속상해요. 말로 부탁해 볼까요?' },
    reply: '응! 열 번만 더 하고 바꿔 줄게.',
    after: ['고마워! 기다릴게.', '좋아, 같이 세어 줄게.'],
    tip: '기다리기 힘들 때는 숫자를 천천히 세거나, 숨을 크게 쉬어 봐요.',
  },
  join: {
    title: '같이 놀자고 말하기',
    friendSays: '우리 지금 블록으로 성 만들고 있어.',
    good: ['나도 같이 해도 돼?', '우와, 멋지다! 나도 같이 만들래.'],
    bad: { t: '(멀리서 쳐다보기만 해요)', why: '친구 옆으로 가서 말해 주면 친구가 알 수 있어요.' },
    reply: '좋아! 너는 지붕 만들어 줄래?',
    after: ['응! 내가 지붕 만들게.', '좋아, 무슨 색으로 할까?'],
    tip: '같이 놀고 싶을 때: 친구 옆으로 가기, 이름 부르기, "같이 하자!" 말하기.',
  },
  refused: {
    title: '"싫어"를 들었을 때',
    friendSays: '지금은 싫어. 나 혼자 할래.',
    good: ['알았어. 그럼 나중에 같이 하자.', '그래. 다 하면 같이 놀자.'],
    bad: { t: '"너랑 이제 안 놀아!"', why: '친구가 "지금은 싫어"라고 한 건 나를 싫어하는 게 아니에요. 나중에 다시 물어봐도 돼요.' },
    reply: '응, 이거 다 하고 같이 놀자.',
    after: ['좋아! 기다릴게.', '그동안 나는 그림 그릴게.'],
    tip: '"싫어"를 들어도 괜찮아요. 다른 놀이를 하거나, 조금 뒤에 다시 물어봐요.',
  },
  help: {
    title: '도와 달라고 말하기',
    friendSays: '{name}야, 무슨 일 있어?',
    good: ['이거 혼자 못 하겠어. 도와줄래?', '도와주세요.'],
    bad: { t: '(혼자 울기만 해요)', why: '"도와주세요" 하고 말하면 친구나 어른이 도와줄 수 있어요.' },
    reply: '그럼! 같이 해 보자.',
    after: ['고마워!', '고마워. 다음엔 내가 도와줄게.'],
    tip: '어려울 때는 "도와주세요"라고 말해요. 도움을 받는 것도 멋진 일이에요.',
  },
  sorry: {
    title: '실수했을 때 사과하기',
    friendSays: '앗, 내 거!',
    good: ['미안해. 일부러 그런 거 아니야.', '미안해. 내가 같이 치울게.'],
    bad: { t: '(못 본 척해요)', why: '실수는 누구나 해요. "미안해"라고 말하면 친구 마음이 풀려요.' },
    reply: '괜찮아. 같이 닦자.',
    after: ['고마워. 다음엔 조심할게.', '응, 같이 하자!'],
    tip: '실수했을 때: "미안해" 말하기, 그리고 "같이 치울게" 하고 도와주기.',
  },
  upset: {
    title: '속상한 마음 말하기',
    friendSays: '그거 이상해.',
    good: ['그렇게 말하면 속상해.', '나는 이게 좋아서 그렸어.'],
    bad: { t: '(친구를 밀어요)', why: '속상할 때는 몸 대신 말로 마음을 알려 줘요. "그 말 들으니 속상해."' },
    reply: '아, 미안해. 속상하게 하려던 건 아니었어.',
    after: ['괜찮아. 말해 줘서 고마워.', '응, 이제 괜찮아.'],
    tip: '속상할 때는 "나는 ○○해서 속상해"라고 말해요. 그래도 힘들면 어른에게 말해요.',
  },
  comfort: {
    title: '친구를 위로하기',
    friendSays: '으앙, 아파…',
    good: ['괜찮아? 많이 아파?', '선생님 불러 줄까?'],
    bad: { t: '(그냥 지나가요)', why: '친구가 아파 보일 때 "괜찮아?" 하고 물어 주면 친구가 힘이 나요.' },
    reply: '응… 조금 아파. 고마워.',
    after: ['내가 옆에 있을게.', '같이 선생님한테 가자.'],
    tip: '친구 얼굴이 슬퍼 보이면 "괜찮아?" 하고 물어봐요.',
  },
  thanks: {
    title: '고마움과 칭찬 말하기',
    friendSays: '이거 써도 돼.',
    good: ['고마워!', '고마워. 다 쓰면 돌려줄게.'],
    bad: { t: '(말없이 가져가요)', why: '"고마워"라고 말하면 친구도 기분이 좋아져요.' },
    reply: '천만에! 그림 멋지다.',
    after: ['고마워! 너 그림도 멋져.', '헤헤, 고마워!'],
    tip: '도움을 받으면 "고마워", 멋진 걸 보면 "멋지다!" 하고 말해요.',
  },
  other: {
    title: '오늘 있었던 일',
    friendSays: '안녕! 오늘 무슨 일 있었어?',
    good: ['응, 이런 일이 있었어.', '나 이야기해도 돼?'],
    bad: { t: '(대답하지 않아요)', why: '친구가 물어보면 짧게라도 대답해 줘요. 그러면 공이 다시 넘어가요.' },
    reply: '그랬구나. 이야기해 줘서 고마워.',
    after: ['응! 너는 오늘 뭐 했어?', '고마워!'],
    tip: '친구가 물어보면 대답하고, "너는?" 하고 다시 물어봐요.',
  },
};

// 템플릿으로 대화 만들기
// input: { situation, kind, friend, friendSays, goodLine }
export function makeDialog(input = {}) {
  const kind = T[input.kind] ? input.kind : 'other';
  const t = T[kind];
  const friend = FRIENDS[input.friend] ? input.friend : '하린';
  const f = { who: 'friend', name: friend, e: FRIENDS[friend].e };
  const situation = tidy(input.situation);
  const friendSays = tidy(input.friendSays) || t.friendSays;
  const goodLine = tidy(input.goodLine);
  const good = goodLine ? [goodLine, t.good[0] === goodLine ? t.good[1] : t.good[0]] : t.good;
  const turns = [];
  if (situation) turns.push({ who: 'narr', text: `이런 일이 있었어요. ${situation}` });
  turns.push({ ...f, text: friendSays });
  turns.push({ who: 'me', options: [{ t: q(good[0]), ok: true }, { t: q(good[1]), ok: true }, { t: t.bad.t, ok: false, why: t.bad.why }] });
  turns.push({ ...f, text: t.reply });
  turns.push({ who: 'me', options: t.after.map(x => ({ t: q(x), ok: true })) });
  turns.push({ who: 'narr', text: t.tip });
  turns.push({ who: 'me', say: good[0] });
  return {
    title: t.title,
    guide: situation ? '오늘 있었던 일을 친구와 다시 연습해 봐요. 🏓' : '친구와 말을 주고받아 봐요. 🏓',
    turns,
  };
}

// 대화 형식 점검. 아이 화면에서 멈추지 않도록 반드시 통과해야 넣을 수 있습니다.
export function validateDialog(d) {
  const errs = [];
  if (!d || typeof d !== 'object') return ['형식이 맞지 않습니다'];
  if (!tidy(d.title)) errs.push('제목이 비어 있습니다');
  if (!Array.isArray(d.turns) || !d.turns.length) errs.push('대화 줄이 없습니다');
  else {
    if (d.turns.length > 16) errs.push('대화 줄은 16개까지 넣을 수 있습니다');
    d.turns.forEach((t, i) => {
      const n = i + 1;
      if (t.who === 'friend') {
        if (!tidy(t.text)) errs.push(`${n}번째 줄: 친구가 할 말이 비어 있습니다`);
        if (!tidy(t.name)) errs.push(`${n}번째 줄: 친구 이름이 없습니다`);
      } else if (t.who === 'narr') {
        if (!tidy(t.text)) errs.push(`${n}번째 줄: 설명이 비어 있습니다`);
      } else if (t.who === 'me') {
        if (t.options) {
          if (!Array.isArray(t.options) || t.options.length < 2) errs.push(`${n}번째 줄: 고를 말이 2개 이상 있어야 합니다`);
          else {
            if (!t.options.some(o => o.ok)) errs.push(`${n}번째 줄: 좋은 말이 하나 이상 있어야 합니다`);
            t.options.forEach((o, k) => { if (!tidy(o.t)) errs.push(`${n}번째 줄 ${k + 1}번 보기가 비어 있습니다`); });
          }
        } else if (!tidy(t.say) && !tidy(t.text)) errs.push(`${n}번째 줄: 아이가 할 말이 비어 있습니다`);
      } else errs.push(`${n}번째 줄: 말하는 사람이 정해지지 않았습니다`);
    });
    if (d.turns.length && !d.turns.some(t => t.who === 'me')) errs.push('아이가 말하는 줄이 하나 이상 있어야 합니다');
  }
  return errs;
}

// AI가 준 결과를 앱 형식으로 정리합니다(모르는 필드는 버림).
export function normalizeDialog(d) {
  const turns = (Array.isArray(d?.turns) ? d.turns : []).slice(0, 16).map(t => {
    if (t.who === 'friend') {
      const name = FRIENDS[t.name] ? t.name : '하린';
      return { who: 'friend', name, e: FRIENDS[name].e, text: tidy(t.text) };
    }
    if (t.who === 'narr') return { who: 'narr', text: tidy(t.text) };
    if (t.who === 'me' && Array.isArray(t.options) && t.options.length) {
      return { who: 'me', options: t.options.slice(0, 4).map(o => {
        const ok = !!o.ok;
        const text = tidy(o.t);
        const shown = /^\(.*\)$/.test(text) ? text : q(text);
        return ok ? { t: shown, ok } : { t: shown, ok, why: tidy(o.why) || '다른 말도 살펴볼까요?' };
      }) };
    }
    if (t.who === 'me') return { who: 'me', say: tidy(t.say || t.text) };
    return null;
  }).filter(t => t && (t.options ? t.options.length : (t.text || t.say)));
  return { title: tidy(d?.title).slice(0, 40), guide: tidy(d?.guide).slice(0, 80) || '오늘 있었던 일을 친구와 다시 연습해 봐요. 🏓', turns };
}

// 어른이 쓴 상황 글에서 아이 이름을 {name}으로 바꿉니다(바깥으로 보낼 때 이름이 나가지 않게).
export function maskName(text, name) {
  const n = String(name || '').trim();
  if (!n) return String(text || '');
  return String(text || '').split(n).join('{name}');
}
