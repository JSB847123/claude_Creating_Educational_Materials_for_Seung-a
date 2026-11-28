// Vercel 서버 함수: 보호자가 쓴 상황 글로 핑퐁 대화 초안을 만듭니다.
// 키(ANTHROPIC_API_KEY)는 Vercel 환경 변수에만 두며 브라우저로 보내지 않습니다.
// SITUATION_PASSCODE를 정해 두면 그 암호를 아는 사람만 쓸 수 있습니다(공개 주소라 꼭 정하길 권장).
import Anthropic from '@anthropic-ai/sdk';

const FRIEND_NAMES = ['하린', '토리', '엄마', '아빠', '선생님'];

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'guide', 'turns'],
  properties: {
    title: { type: 'string', description: '활동 제목, 20자 안팎' },
    guide: { type: 'string', description: '아이에게 하는 한 문장 안내' },
    turns: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['who', 'name', 'text', 'say', 'options'],
        properties: {
          who: { type: 'string', enum: ['friend', 'narr', 'me'] },
          name: { type: 'string', description: "who가 friend일 때 말하는 사람. 하린·토리·엄마·아빠·선생님 중 하나. 아니면 빈 문자열" },
          text: { type: 'string', description: 'friend 또는 narr의 말. me면 빈 문자열' },
          say: { type: 'string', description: 'me가 소리 내어 따라 말할 문장. 보기를 고르는 줄이면 빈 문자열' },
          options: {
            type: 'array',
            description: 'me가 고르는 보기. 따라 말하기 줄이거나 friend/narr면 빈 배열',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['t', 'ok', 'why'],
              properties: {
                t: { type: 'string', description: '아이가 할 말. 행동이면 괄호로, 예: (고개를 돌려요)' },
                ok: { type: 'boolean' },
                why: { type: 'string', description: 'ok가 false일 때 부드러운 힌트. ok가 true면 빈 문자열' },
              },
            },
          },
        },
      },
    },
  },
};

const SYSTEM = `당신은 사회성·화용 언어 연습이 필요한 초등 저학년 아이를 돕는 말하기 놀이 작가입니다.
보호자가 쓴 '오늘 있었던 상황'을 바탕으로, 아이가 태블릿에서 하는 짧은 '핑퐁 대화' 연습을 만듭니다.

규칙:
- 대화는 6~9줄. 첫 줄은 narr가 상황을 아이에게 들려주듯 한두 문장으로 다시 말합니다("이런 일이 있었어요." 같은 말투).
- 친구(friend) 말과 아이(me) 차례를 번갈아 둡니다. me 차례는 2~3번이며, 그중 하나 이상은 보기 고르기, 마지막 me는 따라 말하기(say)로 끝냅니다.
- 보기는 2~3개. 좋은 말(ok: true)이 1~2개, 덜 알맞은 말이 0~1개입니다. 덜 알맞은 보기의 why는 꾸짖지 않고 "~하면 친구가 ~해요. ~해 볼까요?"처럼 다정하게 씁니다.
- 끝에서 두 번째쯤 narr가 다음에 써먹을 수 있는 짧은 요령 하나를 말합니다.
- 문장은 짧고 쉬운 말(한 문장 20자 안팎), 존댓말 안내 + 친구는 반말. 점수·벌·무서운 표현, 진단명, 낙인찍는 말은 쓰지 않습니다.
- 아이 이름이 필요하면 {name}이라고 씁니다. 다른 실제 이름은 쓰지 않고, 친구 이름은 하린·토리(또래) 또는 엄마·아빠·선생님 중에서 고릅니다.
- 보호자 글에 아이가 잘못한 부분이 있어도 아이를 탓하지 말고, 다음에 할 수 있는 말을 연습하는 데 초점을 둡니다.`;

const KIND_LABEL = {
  wait: '차례 기다리기·부탁하기', join: '같이 놀자고 말하기', refused: '"싫어"를 들었을 때', help: '도와 달라고 말하기',
  sorry: '실수했을 때 사과하기', upset: '속상한 마음 말하기', comfort: '친구를 위로하기', thanks: '고마움·칭찬 말하기', other: '그 밖의 상황',
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    return res.status(200).json({ ready: !!process.env.ANTHROPIC_API_KEY, passcode: !!process.env.SITUATION_PASSCODE });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 받습니다' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI 키가 설정되지 않았습니다' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const need = process.env.SITUATION_PASSCODE;
  if (need && String(body.passcode || '') !== need) return res.status(401).json({ error: '암호가 맞지 않습니다' });

  const situation = String(body.situation || '').trim().slice(0, 600);
  if (situation.length < 5) return res.status(400).json({ error: '상황을 조금 더 자세히 써 주세요' });
  const kind = KIND_LABEL[body.kind] ? body.kind : 'other';
  const friend = FRIEND_NAMES.includes(body.friend) ? body.friend : '하린';
  const extra = [
    body.friendSays ? `친구가 실제로 한 말: ${String(body.friendSays).slice(0, 120)}` : '',
    body.goodLine ? `아이가 해 보면 좋겠는 말: ${String(body.goodLine).slice(0, 120)}` : '',
  ].filter(Boolean).join('\n');

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: `연습 종류: ${KIND_LABEL[kind]}\n주로 말하는 상대: ${friend}\n\n<보호자가 쓴 상황>\n${situation}\n</보호자가 쓴 상황>${extra ? `\n\n${extra}` : ''}`,
      }],
    });
    if (response.stop_reason === 'refusal') return res.status(422).json({ error: '이 상황으로는 만들지 못했습니다. 틀로 만들기를 써 주세요.' });
    const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
    let data;
    try { data = JSON.parse(text); } catch { return res.status(502).json({ error: 'AI 응답을 읽지 못했습니다' }); }
    // 빈 칸 필드를 정리해 앱 형식에 가깝게 돌려줍니다(최종 점검은 브라우저에서 한 번 더).
    data.turns = (data.turns || []).map(t => {
      if (t.who === 'friend') return { who: 'friend', name: t.name, text: t.text };
      if (t.who === 'narr') return { who: 'narr', text: t.text };
      if (t.options && t.options.length) return { who: 'me', options: t.options.map(o => (o.ok ? { t: o.t, ok: true } : { t: o.t, ok: false, why: o.why })) };
      return { who: 'me', say: t.say };
    });
    return res.status(200).json(data);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return res.status(500).json({ error: 'AI 키가 올바르지 않습니다' });
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: '잠시 뒤에 다시 해 주세요' });
    if (e instanceof Anthropic.APIError) return res.status(502).json({ error: `AI 요청 실패 (${e.status})` });
    return res.status(500).json({ error: 'AI 요청 중 문제가 생겼습니다' });
  }
}
