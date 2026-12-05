// node test/lost_test.mjs — 🧳 말한 글 → 객실 번호 · AI 결과 정리
import assert from 'assert';
import { roomFromSpeech, placeOf } from '../app/lost.js';
import { clean } from '../app/lostai.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('✓', n); };
const cases = { '1305호': '1305', '천삼백오호': '1305', '천삼백오': '1305', '일삼공오': '1305', '일삼영오호': '1305', '이천팔백사호': '2804', '팔백십칠호': '817', '칠백구호': '709',
  '13층 5호': '1305', '십삼층 오호': '', '1305 호 입니다': '1305', '천백십일호': '1111', '삼천일호': '3001', '오늘 날씨': '', '': '' };
Object.keys(cases).forEach(k => t('"' + k + '" → ' + (cases[k] || '(없음)'), () => assert.strictEqual(roomFromSpeech(k), cases[k])));
t('보관 장소', () => { assert.strictEqual(placeOf('귀중품'), '귀중품 보관함'); assert.strictEqual(placeOf('음식'), '습득물 냉장고'); assert.strictEqual(placeOf('파손주의'), '파손주의 보관함'); assert.strictEqual(placeOf('의류'), '습득물 보관'); });
t('AI 정리: 모르는 분류 → 기타, 귀중품은 경찰 인계', () => { assert.deepStrictEqual(clean({ item: '지갑.', cat: '귀중품', police: false }), { item: '지갑', cat: '귀중품', police: true, call: false, room: '', conf: 0 }); assert.strictEqual(clean({ cat: '가전' }).cat, '기타'); });
console.log(ok + '개 통과');
// 12/5 🏷 소장님 분류 기준
import { grade } from '../app/lostgrade.js';
t('AI 정리: 사전 연락(call) — 경찰 인계면 call 아님', () => { assert.strictEqual(clean({ item: '검정 패딩', cat: '의류', call: true }).call, true); assert.strictEqual(clean({ cat: '귀중품', call: true }).call, false); });
const G = { '여권': 'police', '신용카드': 'police', '아이패드': 'police', '닌텐도 스위치': 'police', '샤넬 가방': 'police', '검정 패딩': 'call', '구찌 티셔츠': 'call', '몽클레어 패딩': 'call', '유모차': 'call', '우산': '', '카드키': '', '노트북 충전기': '', '캔맥주 2개': '' };
Object.keys(G).forEach(k => t('기준 「' + k + '」 → ' + (G[k] || '없음'), () => assert.strictEqual(grade(k).g, G[k])));
console.log(ok + '개 통과 (기준 포함)');
