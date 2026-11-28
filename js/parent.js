import { h, toast, speak } from './ui.js';
import { voiceList, friendVoiceList, childVoiceAvailable, onVoicesReady } from './speech.js';
import { store, today } from './store.js';
import { AREAS, areaById, activitiesOf, STAGE_NAMES } from './content/index.js';
import { situationPanel } from './parent-situation.js';
import { renderPages, printActivities } from './print.js';

const HELP = { self: '혼자', hint: '힌트', together: '같이', skip: '건너뜀' };

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function renderParent(app, topbar) {
  app.append(topbar('👪 어른 메뉴'));
  const s = store.settings;

  // 1. 기본 설정
  const nameIn = h('input', { type: 'text', value: s.name, placeholder: '예: 승아', maxlength: 10 });
  nameIn.onchange = () => { store.setSetting('name', nameIn.value.trim()); toast('저장했어요'); };
  const chk = (key, label) => { const c = h('input', { type: 'checkbox' }); c.checked = !!s[key]; c.onchange = () => store.setSetting(key, c.checked); return h('label', {}, c, label); };
  const rate = h('select', {}, [['0.85', '천천히'], ['0.95', '조금 천천히'], ['1', '보통 (권장)'], ['1.1', '조금 빠르게']].map(([v, l]) => h('option', { value: v, selected: String(s.rate) === v }, l)));
  rate.onchange = () => store.setSetting('rate', Number(rate.value));
  const pitch = h('select', {}, [['0.95', '조금 낮게'], ['1', '보통 (권장)'], ['1.08', '조금 높게']].map(([v, l]) => h('option', { value: v, selected: String(s.pitch) === v }, l)));
  pitch.onchange = () => store.setSetting('pitch', Number(pitch.value));
  const koSel = h('select', { style: { maxWidth: '100%' } });
  const enSel = h('select', { style: { maxWidth: '100%' } });
  const fillVoices = (sel, lang, key) => {
    const list = voiceList(lang);
    sel.innerHTML = '';
    if (!list.length) { sel.append(h('option', { value: '' }, '이 기기에서 음성을 찾지 못했어요')); return; }
    list.forEach((v, k) => sel.append(h('option', { value: v.name, selected: (store.settings[key] || list[0].name) === v.name }, `${v.name}${k === 0 ? ' ★ 자동 추천' : ''}`)));
    sel.onchange = () => store.setSetting(key, sel.value);
  };
  const chkRec = () => { const c = h('input', { type: 'checkbox' }); c.checked = store.settings.useRecordings !== false; c.onchange = () => store.setSetting('useRecordings', c.checked); return h('label', {}, c, '녹음 파일이 있으면 녹음으로 읽기 (Azure로 만든 친구 목소리 등)'); };
  const frSel = h('select', { style: { maxWidth: '100%' } });
  const childNote = h('p', { class: 'note' });
  const fillFriend = () => {
    const list = friendVoiceList('ko');
    frSel.innerHTML = '';
    if (!list.length) { frSel.append(h('option', { value: '' }, '이 기기에서 음성을 찾지 못했어요')); return; }
    list.forEach((v, k) => frSel.append(h('option', { value: v.name, selected: (store.settings.voiceFriend || list[0].name) === v.name }, `${v.name}${k === 0 ? ' ★ 자동 추천' : ''}`)));
    frSel.onchange = () => store.setSetting('voiceFriend', frSel.value);
    childNote.textContent = childVoiceAvailable('ko')
      ? '이 기기에 어린이 목소리가 있어 친구 목소리로 씁니다.'
      : '이 기기에는 어린이 목소리가 없어서, 설명과 다른 여성 목소리를 골라 높낮이를 올려 어린아이처럼 들리게 합니다. Windows의 Edge 브라우저에는 어린이 목소리(SeoHyeon)가 있을 수 있습니다.';
  };
  onVoicesReady(() => { fillVoices(koSel, 'ko', 'voiceKo'); fillVoices(enSel, 'en', 'voiceEn'); fillFriend(); });
  koSel.addEventListener('change', fillFriend);
  const frPitch = h('select', {}, [['1.3', '조금 높게'], ['1.5', '높게 (권장)'], ['1.7', '아주 높게']].map(([v, l]) => h('option', { value: v, selected: String(store.settings.friendPitch) === v }, l)));
  frPitch.onchange = () => store.setSetting('friendPitch', Number(frPitch.value));
  const testFr = h('button', { class: 'btn soft', style: { fontSize: '17px', minHeight: '48px' }, onclick: () => speak('안녕! 나는 하린이야. 같이 놀자!', 'ko', { role: 'friend', name: '하린' }) }, '친구 목소리 들어 보기 🔊');
  const test = h('button', { class: 'btn soft', style: { fontSize: '17px', minHeight: '48px' }, onclick: () => speak('안녕! 나는 별랑이야. 오늘도 천천히 같이 해 보자.') }, '한국어 들어 보기 🔊');
  const testEn = h('button', { class: 'btn soft', style: { fontSize: '17px', minHeight: '48px' }, onclick: () => speak('Hello! Nice to meet you.', 'en') }, '영어 들어 보기 🔊');
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, '기본 설정'),
    h('label', {}, '아이 이름', nameIn),
    chk('tts', '읽어 주기(음성) 사용'), chk('autoRead', '안내 문장 자동으로 읽기'),
    h('p', { class: 'note' }, '이름과 기록은 이 기기의 브라우저에만 저장되고 어디에도 전송되지 않습니다.')));
  app.append(situationPanel());
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, '목소리 고르기'),
    h('label', {}, '설명 목소리 (별랑이·안내)', koSel), h('label', {}, '영어 목소리', enSel),
    chkRec(),
    h('label', {}, '친구 목소리 (핑퐁 대화)', frSel), h('label', {}, '친구 목소리 높이', frPitch), childNote,
    h('label', {}, '빠르기', rate, '높낮이', pitch),
    h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } }, test, testFr, testEn),
    h('p', { class: 'note' }, '목소리는 기기와 브라우저에 설치된 것만 쓸 수 있습니다. 이름에 Natural, 프리미엄, 향상된 음질, Google이 들어간 목소리가 대체로 더 자연스럽습니다. ★ 표시는 프로그램이 자동으로 고른 목소리입니다.'),
    h('details', {}, h('summary', {}, '더 자연스러운 목소리를 설치하는 방법'),
      h('ul', {},
        h('li', {}, 'iPad: 설정 → 손쉬운 사용 → 읽기 및 말하기 → 음성 → 한국어 → 유나(또는 다른 목소리)에서 "프리미엄" 또는 "향상된 음질"을 내려받은 뒤, 이 화면을 새로 고치고 그 목소리를 고르세요.'),
        h('li', {}, '갤럭시 탭: 설정 → 일반 → 글자를 음성으로 변환(TTS)에서 "Google 음성 인식 및 합성"을 선택하고 한국어 음성 데이터를 설치하세요. 크롬 브라우저로 여는 것을 권합니다.'),
        h('li', {}, 'Windows PC: Microsoft Edge로 열면 "Microsoft SunHi Online (Natural)" 같은 신경망 목소리를 쓸 수 있습니다(인터넷 연결 필요).'),
        h('li', {}, 'Mac: 시스템 설정 → 손쉬운 사용 → 읽기 및 말하기 → 시스템 목소리 → 목소리 관리에서 한국어 프리미엄 목소리를 내려받으세요.')))));

  // 2. 단계와 진행
  const stageRows = AREAS.map(a => {
    const sel = h('select', {}, [1, 2, 3].map(n => h('option', { value: n, selected: store.stageOf(a.id) === n }, STAGE_NAMES[n])));
    sel.onchange = () => { store.setStage(a.id, Number(sel.value)); render2(); toast(`${a.name}: ${sel.value}단계`); };
    const prog = h('td', {});
    const inSession = h('input', { type: 'checkbox' });
    inSession.checked = s.sessionAreas.includes(a.id);
    inSession.onchange = () => {
      const set = new Set(store.settings.sessionAreas);
      inSession.checked ? set.add(a.id) : set.delete(a.id);
      store.setSetting('sessionAreas', [...set]);
    };
    const render2 = () => {
      const acts = activitiesOf(a.id, store.stageOf(a.id));
      const done = acts.filter(x => store.timesDone(x.id) > 0).length;
      prog.textContent = `${done} / ${acts.length}개 해 봄` + (done === acts.length && store.stageOf(a.id) < 3 ? ' · 다음 단계를 고려해 보세요' : '');
    };
    render2();
    return h('tr', {}, h('td', {}, `${a.e} ${a.name}`), h('td', {}, sel), prog, h('td', { style: { textAlign: 'center' } }, inSession));
  });
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, '단계와 진행'),
    h('table', {}, h('tr', {}, h('th', {}, '영역'), h('th', {}, '단계'), h('th', {}, '현재 단계 진행'), h('th', {}, '20분 묶음에 포함')), stageRows),
    h('p', { class: 'note' }, '단계 올리기 기준(제안): 같은 단계 활동을 대부분 해 보았고, 최근 기록이 "혼자" 또는 "힌트"이며 아이가 편안해할 때. 분량이나 난이도 중 하나만 올립니다.')));

  // 3. 기록
  const recPanel = h('div', { class: 'parent-panel' });
  const drawRecords = () => {
    recPanel.innerHTML = '';
    recPanel.append(h('h3', {}, '활동 기록'));
    const since = Date.now() - 14 * 864e5;
    const recent = store.records.filter(r => r.ts >= since);
    const sum = AREAS.map(a => {
      const rs = recent.filter(r => r.area === a.id);
      const c = k => rs.filter(r => r.help === k).length;
      return h('tr', {}, h('td', {}, `${a.e} ${a.name}`), h('td', {}, String(rs.length)), h('td', {}, String(c('self'))), h('td', {}, String(c('hint'))), h('td', {}, String(c('together'))), h('td', {}, String(c('skip'))));
    });
    recPanel.append(h('p', { class: 'note' }, '최근 14일 요약 (프로그램이 힌트 사용 여부로 자동 기록, 아래에서 고칠 수 있음)'),
      h('table', {}, h('tr', {}, ['영역', '횟수', '혼자', '힌트', '같이', '건너뜀'].map(t => h('th', {}, t))), sum));
    const rows = store.records.slice(-40).reverse().map(r => {
      const pick = h('div', { class: 'help-pick' }, Object.entries(HELP).map(([k, l]) => h('button', { class: r.help === k ? 'on' : '', onclick: () => { store.updateRecord(r.id, { help: k }); drawRecords(); } }, l)));
      const note = h('input', { type: 'text', value: r.note || '', placeholder: '관찰 메모', style: { width: '100%' } });
      note.onchange = () => store.updateRecord(r.id, { note: note.value });
      return h('tr', {}, h('td', {}, r.date), h('td', {}, `${areaById(r.area)?.name || ''} ${r.stage}단계`), h('td', {}, r.title), h('td', {}, pick), h('td', {}, note));
    });
    recPanel.append(h('p', { class: 'note', style: { marginTop: '14px' } }, '최근 40개'),
      rows.length ? h('table', {}, h('tr', {}, ['날짜', '영역', '활동', '도움 정도', '메모'].map(t => h('th', {}, t))), rows) : h('p', {}, '아직 기록이 없습니다.'),
      h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } },
        h('button', { class: 'btn', style: { fontSize: '18px' }, onclick: () => {
          const head = '날짜,영역,단계,활동,도움 정도,메모\n';
          const body = store.records.map(r => [r.date, areaById(r.area)?.name, r.stage, r.title, HELP[r.help], (r.note || '').replace(/[\n,]/g, ' ')].join(',')).join('\n');
          download(`활동기록_${today()}.csv`, '﻿' + head + body, 'text/csv');
        } }, '기록 CSV 저장')));
  };
  drawRecords();
  app.append(recPanel);

  // 4. A4 학습지 인쇄
  const areaSel = h('select', {}, AREAS.map(a => h('option', { value: a.id }, `${a.e} ${a.name}`)));
  const stSel = h('select', {}, [1, 2, 3].map(n => h('option', { value: n }, STAGE_NAMES[n])));
  const list = h('div', {});
  const preview = h('div', { class: 'print-preview' });
  const refresh = () => {
    list.innerHTML = ''; preview.innerHTML = '';
    for (const act of activitiesOf(areaSel.value, Number(stSel.value))) {
      const c = h('input', { type: 'checkbox', value: act.id }); c.checked = true;
      list.append(h('label', {}, c, act.title));
    }
  };
  areaSel.onchange = () => { stSel.value = store.stageOf(areaSel.value); refresh(); };
  stSel.onchange = refresh;
  stSel.value = store.stageOf(areaSel.value);
  refresh();
  const chosen = () => { const ids = [...list.querySelectorAll('input:checked')].map(i => i.value); return activitiesOf(areaSel.value, Number(stSel.value)).filter(a => ids.includes(a.id)); };
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, 'A4 학습지 인쇄'),
    h('label', {}, '영역', areaSel, '단계', stSel), list,
    h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } },
      h('button', { class: 'btn', style: { fontSize: '18px' }, onclick: () => {
        preview.innerHTML = renderPages(chosen());
        const w = preview.clientWidth || 600;
        preview.querySelectorAll('.a4').forEach(p => { const sc = Math.min(1, w / 794); p.style.transform = `scale(${sc})`; p.style.marginBottom = `${-1123 * (1 - sc)}px`; });
      } }, '미리 보기'),
      h('button', { class: 'btn primary', style: { fontSize: '18px' }, onclick: () => { const c = chosen(); c.length ? printActivities(c) : toast('인쇄할 활동을 골라 주세요'); } }, '인쇄하기 🖨️')),
    h('p', { class: 'note' }, '인쇄 창에서 용지 A4, 배율 100%(또는 "실제 크기"), 머리글·바닥글 끄기를 선택하세요. PDF로 저장도 같은 창에서 할 수 있습니다.'),
    preview));

  // 5. 그림 관리
  const gal = h('div', { class: 'gallery' });
  const drawGal = () => {
    gal.innerHTML = '';
    store.gallery.slice().reverse().forEach(g => gal.append(h('figure', {}, h('img', { src: g.img, alt: g.title }), h('figcaption', {}, g.title),
      h('div', { class: 'help-pick', style: { justifyContent: 'center' } },
        h('button', { onclick: () => download(`${g.title}.jpg`, dataURItoBlob(g.img), 'image/jpeg') }, '저장'),
        h('button', { onclick: () => { store.removeDrawing(g.ts); drawGal(); } }, '삭제')))));
    if (!store.gallery.length) gal.append(h('p', {}, '아직 그림이 없습니다.'));
  };
  drawGal();
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, '아이 그림 (최근 24장 보관)'), gal));

  // 6. 백업
  const file = h('input', { type: 'file', accept: 'application/json' });
  file.onchange = async () => {
    try { store.importJSON(await file.files[0].text()); toast('불러왔어요'); location.reload(); } catch (e) { toast('불러오지 못했어요: ' + e.message); }
  };
  let armed = false;
  const reset = h('button', { class: 'btn', style: { fontSize: '18px' } }, '모든 기록 지우기');
  reset.onclick = () => {
    if (!armed) { armed = true; reset.textContent = '한 번 더 누르면 지워집니다'; setTimeout(() => { armed = false; reset.textContent = '모든 기록 지우기'; }, 3000); return; }
    store.resetAll(); toast('지웠어요'); location.hash = '#/';
  };
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, '백업과 다른 기기로 옮기기'),
    h('div', { class: 'row-btns', style: { justifyContent: 'flex-start' } },
      h('button', { class: 'btn', style: { fontSize: '18px' }, onclick: () => download(`별랑이_백업_${today()}.json`, store.exportJSON(), 'application/json') }, '백업 파일 저장'),
      h('label', { class: 'btn', style: { fontSize: '18px' } }, '백업 불러오기', h('span', { style: { display: 'none' } }, file)), reset),
    h('p', { class: 'note' }, '브라우저 기록을 지우면 저장 내용도 사라질 수 있으니 가끔 백업 파일을 저장해 두세요.')));

  // 7. 진행 원칙
  app.append(h('div', { class: 'parent-panel' }, h('h3', {}, '진행 원칙과 근거'),
    h('ul', {},
      h('li', {}, '하루 20분, 활동 4개(각 5분 안팎). 다음 활동은 두 가지 중 아이가 고릅니다. 선택권은 참여와 불안 완화에 도움이 된다고 보고됩니다.'),
      h('li', {}, '점수·시간 제한·빨간 X가 없습니다. 틀리면 그 보기가 흐려지고 힌트가 나옵니다(오류 없는 학습에 가까운 방식).'),
      h('li', {}, '도움 단계: 기다리기 → 단서 가리키기 → 한 번 보여 주기 → 같이 하기. 기록의 "혼자/힌트/같이"로 다음 단계를 정합니다.'),
      h('li', {}, '핑퐁 대화는 화면 활동 뒤 어른이 친구 역할을 맡아 실제로 한 번 주고받을 때 효과가 큽니다.'),
      h('li', {}, '힘들어하거나 그만하고 싶다고 하면 "쉬고 싶어요" 버튼으로 바로 마칩니다.')),
    h('p', { class: 'note' }, '근거 자료와 신뢰도는 저장소의 docs/근거와-설계.md에 정리되어 있습니다.')));
}

function dataURItoBlob(uri) {
  const bin = atob(uri.split(',')[1]);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}
