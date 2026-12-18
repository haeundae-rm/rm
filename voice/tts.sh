#!/bin/bash
# 🔊 퇴실 음성 샘플 만들기 (12/18, 소장님 「켜봐요」) — Cloud Shell(소장님 로그인)에서 실행. 구글 Text-to-Speech 로 mp3 몇 개 → ~/tts/
set -u
P=haeundae-rm
gcloud services enable texttospeech.googleapis.com --project $P
T=$(gcloud auth print-access-token)
mkdir -p ~/tts && cd ~/tts && rm -f *.mp3 *.b64 list.txt
A='16층 13호 퇴실했습니다. 입실 전 벨, 노크 해 주세요.'
B='1613호 퇴실했습니다. 입실 전 벨, 노크 해 주세요.'
say() { # 파일이름 문장 목소리 [모델]
  local body
  if [ -n "${4:-}" ]; then
    body=$(printf '{"input":{"prompt":"차분하고 친절한 안내 방송처럼 또박또박 말해 주세요","text":"%s"},"voice":{"languageCode":"ko-KR","name":"%s","modelName":"%s"},"audioConfig":{"audioEncoding":"MP3"}}' "$2" "$3" "$4")
  else
    body=$(printf '{"input":{"text":"%s"},"voice":{"languageCode":"ko-KR","name":"%s"},"audioConfig":{"audioEncoding":"MP3"}}' "$2" "$3")
  fi
  curl -s -X POST -H "Authorization: Bearer $T" -H "x-goog-user-project: $P" -H "Content-Type: application/json; charset=utf-8" \
    -d "$body" https://texttospeech.googleapis.com/v1beta1/text:synthesize > r.json
  if python3 -c "import json,sys;d=json.load(open('r.json'));open('$1.b64','w').write(d['audioContent'])" 2>/dev/null; then echo "OK $1" | tee -a list.txt; else echo "NG $1 $(head -c 300 r.json)"; fi
}
say a_chirp_kore   "$A" ko-KR-Chirp3-HD-Kore
say a_chirp_aoede  "$A" ko-KR-Chirp3-HD-Aoede
say a_chirp_leda   "$A" ko-KR-Chirp3-HD-Leda
say a_chirp_charon "$A" ko-KR-Chirp3-HD-Charon
say a_neural2_a    "$A" ko-KR-Neural2-A
say a_gemini_kore  "$A" Kore gemini-2.5-flash-tts
say b_chirp_kore   "$B" ko-KR-Chirp3-HD-Kore
say b_gemini_kore  "$B" Kore gemini-2.5-flash-tts
rm -f r.json
pkill -f "http.server 8080" 2>/dev/null; (python3 -m http.server 8080 >/dev/null 2>&1 &)
echo DONE; ls -la
