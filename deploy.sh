#!/usr/bin/env bash
# 빌드한 dist/ 를 S3 버킷으로 올린다. EC2(또는 aws 로그인된 터미널)에서 실행한다.
# 사용: BUCKET=내-버킷-이름 ./deploy.sh
# EC2에는 access key를 넣지 말고, S3 쓰기 권한이 있는 IAM 역할을 인스턴스에 붙여 쓴다.
set -euo pipefail
: "${BUCKET:?BUCKET에 S3 버킷 이름을 넣으세요. 예: BUCKET=naeil-demo ./deploy.sh}"
cd "$(dirname "$0")"

bash ./build.sh

# 화면 파일: 항상 최신을 받게 한다. dist에 없는 옛 파일은 버킷에서도 지운다(--delete).
aws s3 sync dist/ "s3://${BUCKET}" --delete --exclude "fonts/*" --cache-control "no-cache"
# 글꼴: 바뀌지 않으므로 오래 캐시한다.
aws s3 sync dist/fonts "s3://${BUCKET}/fonts" --delete --cache-control "public,max-age=31536000"

REGION="$(aws configure get region || true)"
echo "올리기 완료. 주소: http://${BUCKET}.s3-website-${REGION:-us-east-1}.amazonaws.com"
