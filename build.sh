#!/usr/bin/env bash
# src/ 를 검사하고 dist/ 로 묶는다. dist/ 가 S3에 올라가는 전부다.
# 사용: ./build.sh
set -euo pipefail
cd "$(dirname "$0")"

# 1) 자바스크립트 문법 검사(node가 있을 때만)
if command -v node >/dev/null 2>&1; then
  for f in src/*.js; do
    node --check "$f"
  done
  echo "문법 검사 통과"
fi

# 2) dist/ 새로 만들기
rm -rf dist
mkdir -p dist
cp -r src/. dist/

# 3) 브라우저가 옛 파일을 쓰지 않도록 파일 이름 뒤에 빌드 시각을 붙인다
STAMP="$(date +%Y%m%d%H%M%S)"
sed -i -E "s#(style\.css|store\.js|core\.js|app\.js|deck\.js|prefs\.js|coach\.js|resume\.js|extras\.js)\"#\1?v=${STAMP}\"#g" dist/index.html

echo "빌드 완료: dist/ (버전 ${STAMP})"
