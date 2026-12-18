#!/bin/bash
# 🔊 퇴실 음성 샘플 2차 (12/18) — 제미나이 프로 음성(gemini-2.5-pro-tts) + 말투 지시. Cloud Shell 에서 실행 → ~/tts/p_*.b64
set -u
P=haeundae-rm
T=$(gcloud auth print-access-token)
mkdir -p ~/tts && cd ~/tts && rm -f p_*.b64
A='16층 13호 퇴실했습니다. 입실 전 벨, 노크 해 주세요.'
S1='옆에서 일하는 친한 동료가 무전으로 알려 주듯, 자연스럽고 편안한 말투로 말해 주세요'
S2='밝고 상냥한 호텔 직원이 동료에게 안내하듯, 또렷하지만 부드럽게 말해 주세요'
say() { # 파일 목소리 말투
  body=$(printf '{"input":{"prompt":"%s","text":"%s"},"voice":{"languageCode":"ko-KR","name":"%s","modelName":"gemini-2.5-pro-tts"},"audioConfig":{"audioEncoding":"MP3"}}' "$3" "$A" "$2")
  curl -s -X POST -H "Authorization: Bearer $T" -H "x-goog-user-project: $P" -H "Content-Type: application/json; charset=utf-8" \
    -d "$body" https://texttospeech.googleapis.com/v1beta1/text:synthesize > r.json
  if python3 -c "import json;d=json.load(open('r.json'));open('$1.b64','w').write(d['audioContent'])" 2>/dev/null; then echo "OK $1"; else echo "NG $1 $(head -c 300 r.json)"; fi
}
say p_kore_1    Kore    "$S1"
say p_kore_2    Kore    "$S2"
say p_aoede_1   Aoede   "$S1"
say p_sulafat_1 Sulafat "$S1"
say p_achird_2  Achird  "$S2"
say p_zephyr_2  Zephyr  "$S2"
say p_charon_1  Charon  "$S1"
rm -f r.json
pgrep -f "http.server 8080" >/dev/null || (python3 -m http.server 8080 >/dev/null 2>&1 &)
echo DONE2
