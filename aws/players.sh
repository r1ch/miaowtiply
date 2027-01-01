#!/usr/bin/env bash
# Lists the saved games. Only ever reads. See README.md.
set -euo pipefail
REGION=eu-west-1 STACK=Miaowtiply PROFILE='' FULL=''
usage() { echo "Usage: ./players.sh --profile NAME [--full-ids]"; exit 2; }
while [ $# -gt 0 ]; do
  case $1 in
    --profile) PROFILE=${2:-}; shift 2 || usage ;;
    --full-ids) FULL=--full-ids; shift ;;
    *) usage ;;
  esac
done
[ -n "$PROFILE" ] || usage
TABLE=$(aws cloudformation describe-stacks --stack-name "$STACK" --profile "$PROFILE" --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='TableName'].OutputValue" --output text)
aws dynamodb scan --table-name "$TABLE" --profile "$PROFILE" --region "$REGION" --output json \
  --projection-expression 'pk, saved, #state' --expression-attribute-names '{"#state":"state"}' |
  node "$(dirname "$0")/players.mjs" $FULL
