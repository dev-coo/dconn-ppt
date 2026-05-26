#!/bin/bash
# NAS·새 사진을 추가했을 때 다시 실행:
#   bash scan_images.sh
cd "$(dirname "$0")"

python3 << 'PYEOF'
import json, os
base = os.getcwd()

EXCLUDE_FILES = {"캠프포스터.png", "qrcode.png", "명함.png"}
VALID_EXT = (".jpg", ".jpeg", ".png", ".webp")

def list_imgs(rel_dir):
    full = os.path.join(base, rel_dir) if rel_dir else base
    if not os.path.isdir(full):
        return []
    files = []
    for f in sorted(os.listdir(full)):
        if f.startswith(".") or f in EXCLUDE_FILES:
            continue
        if not f.lower().endswith(VALID_EXT):
            continue
        files.append(os.path.join(rel_dir, f) if rel_dir else f)
    return files

# 슬라이드 2 — 모각코 (라운지 이전 모임 사진)
lounge = list_imgs("라운지 이전 모임들")

# 슬라이드 3 — 활동·행사 (여러 폴더 합침)
activity_dirs = ["세미나", "봉사", "각종행사", "월례회", "25년 연말행사", "알고리즘스터디", "무비나잇"]
activities = []
for d in activity_dirs:
    activities.extend(list_imgs(d))

result = {
    "lounge_meetings": lounge,
    "activities": activities,
}

with open(os.path.join(base, "images.json"), "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

print(f"lounge_meetings: {len(lounge)}")
print(f"activities:      {len(activities)}")
for d in activity_dirs:
    c = len(list_imgs(d))
    print(f"  - {d}: {c}")
PYEOF
