#!/usr/bin/env bash
# Puts Miaowtiply's server on AWS as its own stack, and touches no other stack. See README.md.
set -euo pipefail
cd "$(dirname "$0")"

REGION=eu-west-1 STACK=Miaowtiply
ACCOUNT_CHECK=YouStillGoToBlueCoatStack # a stack only the right account has
PROFILE='' BUCKET='' UPDATE=no PREVIEW='' EMAILS=''

usage() { echo "Usage: ./deploy.sh --profile NAME --bucket NAME [--update] [--preview] [--error-emails yes|no]"; exit 2; }
while [ $# -gt 0 ]; do
  case $1 in
    --profile) PROFILE=${2:-}; shift 2 || usage ;;
    --bucket) BUCKET=${2:-}; shift 2 || usage ;;
    --update) UPDATE=yes; shift ;;
    --preview) PREVIEW=--no-execute-changeset; shift ;; # says what would change, and stops
    --error-emails) EMAILS=${2:-}; shift 2 || usage ;;
    *) usage ;;
  esac
done
[ -n "$PROFILE" ] && [ -n "$BUCKET" ] || usage
stop() { echo "Stopped: $*" >&2; exit 1; }

# Hides account numbers in anything AWS prints
quiet() { sed -E 's/[0-9]{12}/<account>/g'; }
cf() { aws cloudformation "$@" --profile "$PROFILE" --region "$REGION"; }

command -v aws >/dev/null || stop "the AWS command line is not installed."
aws --version 2>&1 | grep -q '^aws-cli/2' || stop "this needs version 2 of the AWS command line."
aws sts get-caller-identity --profile "$PROFILE" >/dev/null 2>&1 || stop "profile '$PROFILE' is not signed in."
cf describe-stacks --stack-name "$ACCOUNT_CHECK" >/dev/null 2>&1 || stop "this account has no $ACCOUNT_CHECK stack in $REGION, or this profile cannot see it. Is it the right account?"
echo "Right account: it holds $ACCOUNT_CHECK."
aws s3api head-bucket --bucket "$BUCKET" --profile "$PROFILE" --region "$REGION" >/dev/null 2>&1 || stop "cannot use the bucket '$BUCKET'."
if cf describe-stacks --stack-name "$STACK" >/dev/null 2>&1; then
  [ $UPDATE = yes ] || stop "the $STACK stack already exists. Add --update to change it."
elif [ $UPDATE = yes ]; then stop "there is no $STACK stack to update."
fi

if command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; then
  node --test test/*.test.mjs >/dev/null || stop "the server tests failed. Run: npm test"
  echo "Server tests passed."
else echo "Server tests skipped: they need Node 20 or later."; fi

# Who gets the cost alerts: one address in a file that git ignores. Without the file, whatever was set before stays.
ALERT=()
[ -s alert-email.local ] && ALERT+=("AlertEmail=$(tr -d '[:space:]' < alert-email.local)")
[ -n "$EMAILS" ] && ALERT+=("ErrorEmails=$EMAILS")
[ ${#ALERT[@]} -gt 0 ] && ALERT=(--parameter-overrides "${ALERT[@]}")

trap 'rm -f packaged.yaml' EXIT
{ cf validate-template --template-body file://template.yaml >/dev/null
  cf package --template-file template.yaml --s3-bucket "$BUCKET" --s3-prefix miaowtiply --output-template-file packaged.yaml >/dev/null
  cf deploy --template-file packaged.yaml --stack-name "$STACK" --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset ${PREVIEW:+"$PREVIEW"} ${ALERT[@]+"${ALERT[@]}"}
} 2>&1 | quiet
if [ -n "$PREVIEW" ]; then
  SET=$(cf list-change-sets --stack-name "$STACK" --query 'sort_by(Summaries,&CreationTime)[-1].ChangeSetName' --output text)
  cf describe-change-set --stack-name "$STACK" --change-set-name "$SET" --query 'Changes[].ResourceChange.[Action,Replacement,ResourceType,LogicalResourceId]' --output text
  cf delete-change-set --stack-name "$STACK" --change-set-name "$SET"
  echo "Nothing has been changed."; exit 0
fi

URL=$(cf describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text)
# Ask for a player who cannot exist: a 404 from our own code means the function and the table both work
REPLY=$(curl -s --max-time 20 -w ' %{http_code}' -H 'x-player: 00000000-0000-4000-8000-000000000000' "$URL/game" || true)
case $REPLY in
  *'No saved game here.'*404) echo "Working." ;;
  *) stop "deployed, but the check failed. It answered: $REPLY" ;;
esac
echo "ApiUrl: $URL"
