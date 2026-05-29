#!/bin/bash
# NAS·새 사진을 추가했을 때 다시 실행:
#   bash scan_images.sh
#
# images.json 을 그룹 스키마로 재생성합니다.
#   - lounge_meetings: 슬라이드 2(모각코) 캐러셀 사진
#   - tracks[]: 슬라이드 3 이후 카테고리별 갤러리 (key/label/tag/caption/photos)
# 폴더만 스캔해 photos 배열을 갱신하며, 라벨·태그·캡션 등 메타데이터는 보존합니다.
cd "$(dirname "$0")"

node << 'NODEEOF'
const fs = require('fs');
const path = require('path');
const base = process.cwd();

const EXCLUDE_FILES = new Set([
  '캠프포스터.png', 'qrcode.png', '명함.png',
  // 덱에서 제외한 사진 (봉사 — 위에서부터 2,3,4,5,7,8,9,10,12,13,15번)
  'KakaoTalk_Photo_2026-05-25-14-50-42 001.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 002.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 003.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 004.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 006.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 007.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 008.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 009.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 011.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-43 012.jpeg',
  'KakaoTalk_Photo_2026-05-25-14-50-44 014.jpeg',
]);
const VALID_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

function listImgs(relDir) {
  const full = relDir ? path.join(base, relDir) : base;
  if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) return [];
  return fs.readdirSync(full)
    .filter((f) => !f.startsWith('.') && !EXCLUDE_FILES.has(f))
    .filter((f) => VALID_EXT.includes(path.extname(f).toLowerCase()))
    .sort()
    .map((f) => (relDir ? `${relDir}/${f}` : f));
}

// 슬라이드 2 — 모각코 (라운지 이전 모임 사진)
const lounge = listImgs('라운지 이전 모임들');

// 슬라이드 3 이후 — 카테고리별 갤러리.
// dir = 실제 폴더명, 나머지는 화면 표기용 메타데이터.
const TRACK_DEFS = [
  { key: 'seminar',   dir: '세미나',        label: '세미나',          tag: 'SEMINAR',    caption: '발표하고, 배우고, 나누고' },
  { key: 'algorithm', dir: '알고리즘스터디', label: '알고리즘 스터디',  tag: 'ALGORITHM',  caption: '매주 함께 푸는 문제들' },
  { key: 'events',    dir: '각종행사',      label: '네트워킹 · 행사',  tag: 'NETWORKING', caption: '모이면 생기는 일들' },
  { key: 'monthly',   dir: '월례회',        label: '월례회',          tag: 'MONTHLY',    caption: '한 달에 한 번, 다 같이' },
  { key: 'volunteer', dir: '봉사',          label: '봉사',            tag: 'VOLUNTEER',  caption: '코드 밖에서도, 함께' },
  { key: 'yearend',   dir: '25년 연말행사', label: '연말 행사',        tag: 'YEAR-END',   caption: '한 해를 마무리하며' },
];

const tracks = TRACK_DEFS
  .map((t) => ({ key: t.key, label: t.label, tag: t.tag, caption: t.caption, photos: listImgs(t.dir) }))
  .filter((t) => t.photos.length > 0);

const result = { lounge_meetings: lounge, tracks };
fs.writeFileSync(path.join(base, 'images.json'), JSON.stringify(result, null, 2) + '\n', 'utf-8');

console.log(`lounge_meetings: ${lounge.length}`);
let total = 0;
for (const t of tracks) { total += t.photos.length; console.log(`  - ${t.label} (${t.key}): ${t.photos.length}`); }
console.log(`tracks total:    ${total}`);
NODEEOF
