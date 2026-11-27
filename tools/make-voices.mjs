#!/usr/bin/env node
// Azure Speech(신경망 음성)로 대사 녹음 파일을 미리 만듭니다.
//
//   키 없이 미리 보기:  node tools/make-voices.mjs --dry-run
//   만들기:            AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=koreacentral node tools/make-voices.mjs
//
// 환경변수
//   AZURE_SPEECH_KEY     Speech 리소스 키 (채팅·코드·저장소에 쓰지 마세요)
//   AZURE_SPEECH_REGION  리소스 지역 (예: koreacentral)
//   ROLES                만들 역할, 쉼표로 구분. 기본 friend,adult  (narrator를 넣으면 안내 문장도 만듭니다)
//   CHILD_NAME           {name}이 들어간 대사를 만들 때 쓸 이름. 비우면 그런 대사는 기기 음성으로 읽습니다.
//
// 결과: audio/v/*.mp3 와 audio/manifest.json. 이미 만든 파일은 다시 만들지 않습니다.
// 근거 문서: https://learn.microsoft.com/azure/ai-services/speech-service/rest-text-to-speech

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allActivities } from '../js/content/index.js';
import { cleanForSpeech, roleFor, recordingKey } from '../js/speech.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO = join(ROOT, 'audio');
const DRY = process.argv.includes('--dry-run');
const ROLES = new Set((process.env.ROLES || 'friend,adult').split(',').map(s => s.trim()).filter(Boolean));
const CHILD_NAME = (process.env.CHILD_NAME || '').trim();

// 역할별 목소리. 지역에 없는 목소리면 실행할 때 대신 쓸 수 있는 목록을 보여 줍니다.
export const VOICES = {
  ko: {
    narrator: { voice: 'ko-KR-SunHiNeural' },
    friend: { voice: 'ko-KR-SeoHyeonNeural' },          // 어린이 목소리
    adult: { voice: 'ko-KR-JiMinNeural' },
  },
  en: {
    narrator: { voice: 'en-US-JennyNeural' },
    friend: { voice: 'en-US-AnaNeural' },               // 어린이 목소리
    adult: { voice: 'en-US-JennyNeural' },
  },
};
// 같은 어린이 목소리라도 친구마다 높낮이를 조금 달리합니다.
const CHAR_PROSODY = { '토리': { pitch: '+6%' }, 'Tori': { pitch: '+6%' }, '선생님': { voice: 'ko-KR-YuJinNeural' } };

const fill = t => String(t).replaceAll('{name}', CHILD_NAME);

// ---------- 읽을 문장 모으기 ----------
export function collectLines(roles = ROLES) {
  const out = new Map();
  const add = (text, lang, role, name = '') => {
    if (!roles.has(role) || !text) return;
    if (String(text).includes('{name}') && !CHILD_NAME) return;
    const clean = cleanForSpeech(fill(text));
    if (!clean) return;
    const key = recordingKey(role, name, clean);
    if (!out.has(key)) out.set(key, { key, clean, lang, role, name });
  };
  for (const act of allActivities()) {
    const lang = act.lang || 'ko';
    if (act.type === 'dialog') {
      for (const t of act.turns) {
        if (t.who === 'friend') add(t.text, lang, roleFor('friend', t.name), t.name || '');
        if (t.who === 'narr') add(t.text, 'ko', 'narrator');
      }
    }
    if (roles.has('narrator')) {
      add(act.guide, 'ko', 'narrator');
      if (act.story) add(act.story, 'ko', 'narrator');
      for (const it of act.items || []) {
        if (!it.listen) add(it.q, 'ko', 'narrator');
        if (it.after) add(it.after, 'ko', 'narrator');
      }
      if (act.after) add(act.after, 'ko', 'narrator');
    }
  }
  return [...out.values()];
}

// ---------- Azure 호출 ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function ssml(line) {
  const base = VOICES[line.lang][line.role];
  const extra = CHAR_PROSODY[line.name] || {};
  const voice = extra.voice || base.voice;
  const xmlLang = voice.slice(0, 5);
  const body = extra.pitch ? `<prosody pitch="${extra.pitch}">${esc(line.clean)}</prosody>` : esc(line.clean);
  return { voice, xml: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${xmlLang}"><voice name="${voice}">${body}</voice></speak>` };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function listVoices(region, key) {
  const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`, { headers: { 'Ocp-Apim-Subscription-Key': key } });
  if (!r.ok) throw new Error(`목소리 목록을 가져오지 못했습니다 (HTTP ${r.status}). 키와 지역을 확인하세요.`);
  return r.json();
}

async function synth(region, key, xml) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'byeollang-learning-voices',
      },
      body: xml,
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status === 429 || r.status >= 500) { await sleep(5000 * (attempt + 1)); continue; }
    throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  }
  throw new Error('여러 번 다시 시도했지만 실패했습니다 (요청 한도 초과일 수 있음).');
}

const exists = p => access(p).then(() => true, () => false);

async function main() {
  const lines = collectLines();
  const chars = lines.reduce((n, l) => n + l.clean.length, 0);
  console.log(`문장 ${lines.length}개, 약 ${chars.toLocaleString()}자 (역할: ${[...ROLES].join(', ')})`);
  if (!CHILD_NAME) console.log('CHILD_NAME이 없어 {name}이 들어간 대사는 건너뜁니다(기기 음성으로 읽음).');
  if (DRY) {
    for (const l of lines) console.log(`- [${l.role}${l.name ? '/' + l.name : ''}] ${l.clean}`);
    return;
  }
  const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) { console.error('AZURE_SPEECH_KEY와 AZURE_SPEECH_REGION 환경변수가 필요합니다.'); process.exit(1); }

  // 쓰려는 목소리가 이 지역에 있는지 먼저 확인합니다.
  const available = await listVoices(region, key);
  const byName = new Map(available.map(v => [v.ShortName, v]));
  const needed = new Set(lines.map(l => ssml(l).voice));
  for (const v of needed) {
    const info = byName.get(v);
    if (!info) {
      const loc = v.slice(0, 5);
      console.error(`목소리 ${v}가 ${region} 지역에 없습니다. 쓸 수 있는 ${loc} 목소리: ${available.filter(x => x.Locale === loc).map(x => x.ShortName).join(', ')}`);
      process.exit(1);
    }
    console.log(`확인: ${v} (${info.Gender}${info.VoiceTag ? ', ' + JSON.stringify(info.VoiceTag) : ''})`);
  }

  await mkdir(join(AUDIO, 'v'), { recursive: true });
  const manifest = {};
  let made = 0, reused = 0;
  for (const l of lines) {
    const { voice, xml } = ssml(l);
    const file = `v/${createHash('sha1').update(voice + '\n' + xml).digest('hex').slice(0, 14)}.mp3`;
    manifest[l.key] = file;
    if (await exists(join(AUDIO, file))) { reused++; continue; }
    const mp3 = await synth(region, key, xml);
    await writeFile(join(AUDIO, file), mp3);
    made++;
    process.stdout.write(`\r만든 파일 ${made}개`);
    await sleep(3200); // 무료(F0) 등급 한도: 60초에 20건
  }
  // 앞서 만든 다른 역할의 항목은 유지합니다.
  let old = {};
  try { old = JSON.parse(await readFile(join(AUDIO, 'manifest.json'), 'utf8')); } catch { /* 처음 */ }
  const merged = { ...Object.fromEntries(Object.entries(old).filter(([k]) => !ROLES.has(k.split('|')[0]))), ...manifest };
  await writeFile(join(AUDIO, 'manifest.json'), JSON.stringify(merged, null, 1) + '\n');
  console.log(`\n완료: 새로 만든 파일 ${made}개, 다시 쓴 파일 ${reused}개.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(e => { console.error(e.message); process.exit(1); });
}
