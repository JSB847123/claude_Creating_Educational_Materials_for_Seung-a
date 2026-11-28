// 어른 메뉴: 오늘 있었던 상황으로 핑퐁 대화 만들기
import { h, toast, fill } from './ui.js';
import { store, today } from './store.js';
import { STAGE_NAMES } from './content/index.js';
import { KINDS, FRIENDS, makeDialog, validateDialog, normalizeDialog, maskName } from './situation.js';

const WHO = { friend: '친구', narr: '설명', me: '아이' };

export function situationPanel() {
  const panel = h('div', { class: 'parent-panel', id: 'situation' });
  const s = store.settings;

  // ---------- 입력 ----------
  const kindSel = h('select', {}, KINDS.map(k => h('option', { value: k.id }, k.label)));
  const friendSel = h('select', {}, Object.keys(FRIENDS).map(n => h('option', { value: n }, `${FRIENDS[n].e} ${n}`)));
  const stageSel = h('select', {}, [1, 2, 3].map(n => h('option', { value: n, selected: store.stageOf('talk') === n }, STAGE_NAMES[n])));
  const sitIn = h('textarea', { rows: 3, maxlength: 600 });
  const saysIn = h('input', { type: 'text', maxlength: 120, placeholder: '예: 나 이거 더 탈 거야', style: { flex: '1', minWidth: 'min(200px, 100%)' } });
  const goodIn = h('input', { type: 'text', maxlength: 120, placeholder: '예: 다음에 나도 타도 돼?', style: { flex: '1', minWidth: 'min(200px, 100%)' } });
  const setPlaceholder = () => {
    const k = KINDS.find(x => x.id === kindSel.value);
    sitIn.placeholder = k?.example ? `예: ${k.example}` : '예: 쉬는 시간에 친구가 말을 걸었는데 대답을 못 했어요.';
  };
  kindSel.onchange = setPlaceholder; setPlaceholder();

  const passIn = h('input', { type: 'password', value: s.aiPass || '', placeholder: 'Vercel에 정한 암호', style: { width: '220px' } });
  passIn.onchange = () => store.setSetting('aiPass', passIn.value);
  const passRow = h('label', { style: { display: 'none' } }, 'AI 암호', passIn);
  const aiBtn = h('button', { class: 'btn soft', style: { fontSize: '18px', display: 'none' } }, 'AI로 만들기 ✨');
  const aiNote = h('p', { class: 'note' }, 'AI로 만들기는 Vercel 주소에서 AI 키를 설정했을 때만 나타납니다. 지금은 틀로 만들 수 있습니다.');

  const input = () => {
    const name = store.settings.name;
    return {
      situation: maskName(sitIn.value, name), kind: kindSel.value, friend: friendSel.value,
      friendSays: maskName(saysIn.value, name), goodLine: maskName(goodIn.value, name),
    };
  };

  const tplBtn = h('button', { class: 'btn primary', style: { fontSize: '18px' } }, '틀로 만들기');
  tplBtn.onclick = () => {
    const inp = input();
    if (!inp.situation.trim() && inp.kind === 'other') { toast('상황을 먼저 써 주세요'); return; }
    openDraft({ ...makeDialog(inp), situation: inp.situation, kind: inp.kind, friend: inp.friend });
  };

  aiBtn.onclick = async () => {
    const inp = input();
    if (inp.situation.trim().length < 5) { toast('상황을 조금 더 자세히 써 주세요'); return; }
    aiBtn.disabled = true; aiBtn.textContent = '만드는 중… (1분 안팎)';
    try {
      const r = await fetch('api/situation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...inp, passcode: store.settings.aiPass || '' }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      const d = normalizeDialog(data);
      const errs = validateDialog(d);
      if (errs.length) throw new Error('AI 결과 형식이 맞지 않아 틀로 만들었어요');
      openDraft({ ...d, situation: inp.situation, kind: inp.kind, friend: inp.friend, by: 'ai' });
      toast('AI 초안을 만들었어요. 읽어 보고 고쳐 주세요');
    } catch (e) {
      toast(`${e.message}. 틀로 만든 초안을 보여 드려요`);
      openDraft({ ...makeDialog(inp), situation: inp.situation, kind: inp.kind, friend: inp.friend });
    } finally {
      aiBtn.disabled = false; aiBtn.textContent = 'AI로 만들기 ✨';
    }
  };

  // AI 서버 함수가 있는지 확인(GitHub Pages나 내 컴퓨터에서는 없음)
  fetch('api/situation', { method: 'GET' }).then(r => (r.ok ? r.json() : null)).then(info => {
    if (!info || !info.ready) return;
    aiBtn.style.display = '';
    if (info.passcode) passRow.style.display = '';
    aiNote.textContent = 'AI로 만들기: 상황 글을 AI(Anthropic Claude)에 보내 초안을 만듭니다. 아이 이름은 보내기 전에 {name}으로 바꿉니다. 다른 사람 이름이나 학교 이름 같은 정보는 쓰지 않는 것을 권합니다.';
  }).catch(() => {});

  // ---------- 고치기(초안) ----------
  const editor = h('div', { class: 'sit-editor' });
  let draft = null;

  function openDraft(d) {
    draft = { stage: Number(stageSel.value), ...d, turns: d.turns.map(t => JSON.parse(JSON.stringify(t))) };
    drawEditor();
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const field = (value, onInput, attrs = {}) => {
    const el = h('input', { type: 'text', value: value || '', ...attrs, style: { flex: '1', minWidth: 'min(180px, 100%)', ...(attrs.style || {}) } });
    el.oninput = () => onInput(el.value);
    return el;
  };

  function drawEditor() {
    editor.innerHTML = '';
    if (!draft) return;
    const rows = draft.turns.map((t, i) => {
      const del = h('button', { class: 'mini', 'aria-label': '이 줄 지우기', onclick: () => { draft.turns.splice(i, 1); drawEditor(); } }, '🗑️');
      const head = h('b', { class: `who-tag ${t.who}` }, t.who === 'friend' ? `${t.e || ''} ${t.name}` : WHO[t.who]);
      if (t.who === 'friend' || t.who === 'narr') {
        return h('div', { class: 'sit-row' }, head, field(t.text, v => { t.text = v; }), del);
      }
      if (t.options) {
        return h('div', { class: 'sit-row col' }, h('div', { class: 'sit-row' }, head, h('span', { class: 'note' }, '아이가 고르는 말'), del),
          t.options.map((o, k) => {
            const ok = h('input', { type: 'checkbox' }); ok.checked = !!o.ok;
            const why = field(o.why, v => { o.why = v; }, { placeholder: '이 말을 고르면 보여 줄 힌트', style: { display: o.ok ? 'none' : '' } });
            ok.onchange = () => { o.ok = ok.checked; if (o.ok) delete o.why; else o.why = o.why || '다른 말도 살펴볼까요?'; why.style.display = o.ok ? 'none' : ''; why.value = o.why || ''; };
            const rm = h('button', { class: 'mini', 'aria-label': '보기 지우기', onclick: () => { t.options.splice(k, 1); drawEditor(); } }, '✕');
            return h('div', { class: 'sit-opt' }, field(o.t, v => { o.t = v; }), h('label', { class: 'okchk' }, ok, '좋은 말'), rm, why);
          }),
          t.options.length < 4 ? h('button', { class: 'mini', onclick: () => { t.options.push({ t: '', ok: true }); drawEditor(); } }, '+ 보기 추가') : null);
      }
      return h('div', { class: 'sit-row' }, head, h('span', { class: 'note' }, '따라 말하기'), field(t.say ?? t.text, v => { t.say = v; delete t.text; }), del);
    });
    const add = (label, t) => h('button', { class: 'mini', onclick: () => { draft.turns.push(t()); drawEditor(); } }, label);
    const fr = () => ({ who: 'friend', name: draft.friend || '하린', e: (FRIENDS[draft.friend] || FRIENDS['하린']).e, text: '' });
    const errBox = h('div', { class: 'note', style: { color: '#c62828' } });
    const stSel = h('select', {}, [1, 2, 3].map(n => h('option', { value: n, selected: draft.stage === n }, STAGE_NAMES[n])));
    stSel.onchange = () => { draft.stage = Number(stSel.value); };
    const apply = h('button', { class: 'btn primary', style: { fontSize: '18px' } }, draft.id ? '고친 내용 저장' : '핑퐁 대화에 넣기 🏓');
    apply.onclick = () => {
      const act = {
        id: draft.id || `my-${Date.now().toString(36)}`, area: 'talk', stage: draft.stage, type: 'dialog', min: 5,
        title: (draft.title || '').trim(), guide: (draft.guide || '').trim(), turns: draft.turns,
        situation: draft.situation || '', kind: draft.kind || 'other', friend: draft.friend || '하린',
        created: draft.created || today(), by: draft.by || 'template',
      };
      const errs = validateDialog(act);
      if (errs.length) { errBox.textContent = errs.join(' · '); return; }
      if (!store.saveCustom(act)) { errBox.textContent = '저장 공간이 부족합니다. 오래된 그림을 지워 주세요.'; return; }
      toast(draft.id ? '고친 내용을 저장했어요' : '핑퐁 대화에 넣었어요');
      draft = null; drawEditor(); drawList();
    };
    editor.append(
      h('h4', {}, draft.id ? '대화 고치기' : '만든 대화 살펴보고 고치기'),
      h('label', {}, '제목', field(draft.title, v => { draft.title = v; }, { maxlength: 40 })),
      h('label', {}, '안내', field(draft.guide, v => { draft.guide = v; }, { maxlength: 80 })),
      h('div', { class: 'sit-turns' }, rows),
      h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } }, add('+ 친구 말', fr), add('+ 설명', () => ({ who: 'narr', text: '' })),
        add('+ 아이가 고르는 말', () => ({ who: 'me', options: [{ t: '', ok: true }, { t: '', ok: true }] })), add('+ 따라 말하기', () => ({ who: 'me', say: '' }))),
      h('p', { class: 'note' }, '{name}은 아이 이름으로 바뀌어 읽힙니다. 행동은 괄호로 쓰면 그대로 보입니다(예: (고개를 돌려요)). "좋은 말"이 아닌 보기를 고르면 그 보기가 흐려지고 힌트가 나옵니다.'),
      h('label', {}, '넣을 단계', stSel),
      errBox,
      h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } }, apply,
        h('button', { class: 'btn', style: { fontSize: '18px' }, onclick: () => { draft = null; drawEditor(); } }, '취소')));
  }

  // ---------- 내가 만든 대화 ----------
  const list = h('div', {});
  function drawList() {
    list.innerHTML = '';
    const mine = store.custom.filter(c => c.area === 'talk').slice().reverse();
    if (!mine.length) { list.append(h('p', { class: 'note' }, '아직 만든 대화가 없습니다.')); return; }
    list.append(h('table', {}, h('tr', {}, ['만든 날', '제목', '단계', ''].map(t => h('th', {}, t))),
      mine.map(c => {
        let armed = false;
        const del = h('button', { class: 'mini' }, '지우기');
        del.onclick = () => {
          if (!armed) { armed = true; del.textContent = '한 번 더 누르면 지워져요'; setTimeout(() => { armed = false; del.textContent = '지우기'; }, 3000); return; }
          store.removeCustom(c.id); drawList(); toast('지웠어요');
        };
        return h('tr', {}, h('td', {}, c.created), h('td', {}, fill(c.title), c.situation ? h('div', { class: 'note' }, fill(c.situation)) : null), h('td', {}, `${c.stage}단계`),
          h('td', { style: { whiteSpace: 'nowrap' } }, h('a', { class: 'mini', href: `#/act/${c.id}` }, '해 보기'), ' ',
            h('button', { class: 'mini', onclick: () => openDraft(c) }, '고치기'), ' ', del));
      })));
  }
  drawList();

  panel.append(h('h3', {}, '📝 오늘 있었던 일로 핑퐁 대화 만들기'),
    h('p', { class: 'note' }, '아이에게 있었던 일을 쓰고 만들기를 누르면 연습 대화가 만들어집니다. 살펴보고 고친 뒤 "핑퐁 대화에 넣기"를 누르면, 핑퐁 대화 목록 맨 위와 다음 "오늘의 20분"에 나옵니다.'),
    h('label', {}, '어떤 일이었나요?', sitIn),
    h('label', {}, '연습할 것', kindSel, '상대', friendSel, '단계', stageSel),
    h('label', {}, '상대가 한 말 (선택)', saysIn),
    h('label', {}, '아이가 해 보면 좋은 말 (선택)', goodIn),
    passRow,
    h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } }, tplBtn, aiBtn),
    aiNote,
    editor,
    h('h4', {}, '내가 만든 대화'),
    list,
    h('p', { class: 'note' }, '만든 대화는 이 기기에만 저장되고 백업 파일에 함께 들어갑니다. 저장소(GitHub)에는 올라가지 않습니다. 녹음 파일이 없어 기기 목소리로 읽습니다.'));
  return panel;
}
