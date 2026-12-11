#!/usr/bin/env bash
# S3 버킷을 정적 웹사이트로 만든다. 처음 한 번만 실행한다.
# 사용: BUCKET=내-버킷-이름 REGION=us-east-1 ./setup-bucket.sh
# 주의: 이 버킷은 누구나 읽을 수 있게 공개된다. 개인 데이터는 넣지 말 것(이 앱은 데이터를 브라우저에만 저장한다).
set -euo pipefail
: "${BUCKET:?BUCKET에 S3 버킷 이름을 넣으세요. 버킷 이름은 전 세계에서 유일해야 합니다.}"
REGION="${REGION:-us-east-1}"

# 1) 버킷 만들기. us-east-1만 LocationConstraint를 쓰지 않는다.
if [ "$REGION" = "us-east-1" ]; then
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION"
else
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" \
    --create-bucket-configuration "LocationConstraint=$REGION"
fi

# 2) 공개 읽기를 허용한다(정적 웹사이트 주소로 보려면 필요).
aws s3api put-public-access-block --bucket "$BUCKET" \
  --public-access-block-configuration \
  "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"

aws s3api put-bucket-policy --bucket "$BUCKET" --policy "{
  \"Version\": \"2012-10-17\",
  \"Statement\": [{
    \"Sid\": \"PublicRead\",
    \"Effect\": \"Allow\",
    \"Principal\": \"*\",
    \"Action\": \"s3:GetObject\",
    \"Resource\": \"arn:aws:s3:::${BUCKET}/*\"
  }]
}"

# 3) 정적 웹사이트 호스팅 켜기
aws s3 website "s3://${BUCKET}" --index-document index.html --error-document index.html

echo "준비 완료. 이제 BUCKET=${BUCKET} ./deploy.sh"
