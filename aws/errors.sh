#!/usr/bin/env bash
# Lists the errors devices have reported in the last 30 days, grouped. Only ever reads. See README.md.
set -euo pipefail
REGION=eu-west-1 STACK=Miaowtiply
[ "${1:-}" = --profile ] && [ -n "${2:-}" ] && [ $# = 2 ] || { echo "Usage: ./errors.sh --profile NAME"; exit 2; }
TABLE=$(aws cloudformation describe-stacks --stack-name "$STACK" --profile "$2" --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='ErrorsTableName'].OutputValue" --output text)
aws dynamodb scan --table-name "$TABLE" --profile "$2" --region "$REGION" --output json | node "$(cd "$(dirname "$0")" && pwd)/errors.mjs"
