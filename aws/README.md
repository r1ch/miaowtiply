# Miaowtiply's server

One Lambda behind an HTTP API, and one DynamoDB table, in eu-west-1. It saves each game under its player ID.

It is its own CloudFormation stack, `Miaowtiply`. It makes only new things: the API, the function, the function's role and the table. No other stack, table, role or domain is changed. The one thing it shares is a deploy bucket, where the code goes under `miaowtiply/`.

- **Cost:** pay per request, and throttled to 5 requests a second with bursts of 10.
- **Access:** browsers may call it only from https://bradi.sh. The player ID is the only key to a game, and is never logged.
- **Safety:** the table has deletion protection and point-in-time recovery, and stays if the stack is deleted.

## Deploy

You need:

- AWS command line, version 2 (2.32 or later if you sign in with `aws login`)
- `bash`, `git` and `curl`
- Node 20 or later to run the tests first; they are skipped without it
- a signed-in profile for the account that holds `YouStillGoToBlueCoatStack`, allowed to manage CloudFormation, Lambda, API Gateway, DynamoDB and IAM roles, and to write to the bucket
- an existing S3 bucket in eu-west-1 for the code

Then, from a fresh clone:

    ./aws/deploy.sh --profile PROFILE --bucket BUCKET

It checks the sign-in and the account (without printing its number), and stops if the stack already exists. At the end it makes a test call and prints:

    Working.
    ApiUrl: https://....execute-api.eu-west-1.amazonaws.com

Put that address in `api` in `js/config.js`, run `npm run stamp` and `npm test`, and push. That turns on online saving in the game.

To change a stack that is already there, add `--update`.

To undo an update, put back the server code from before it and deploy that:

    git checkout COMMIT -- aws/api && ./aws/deploy.sh --profile PROFILE --bucket BUCKET --update

## What it refuses

A save is refused with a 409, and nothing is changed, if it does not follow the latest revision, or if it has less `earned`, fewer `rounds` or an older save format than the game already there. Coins can go down, as they are spent. The game then fetches what is online and asks the player. Choosing the older game, or starting the whole game again, sends `replace: true`, which allows it.

## See the players

    ./aws/players.sh --profile PROFILE

It only reads, using your own AWS sign-in, and needs Node 20 or later. It lists each saved game by the last five characters of its player ID, which the game shows in Settings. `earned` and `rounds` count coins earned, and rounds and races finished, since save format 4. `--full-ids` prints whole IDs: treat those like passwords.

"First played" comes from the days recorded in the game. A device appears once it has been online with some progress. There is no web address that lists players, on purpose.

## Remove

First set `api` back to `''` in `js/config.js`, run `npm run stamp`, and push. Games carry on, saved on each device.

    aws cloudformation describe-stacks --stack-name Miaowtiply --query 'Stacks[0].Outputs' --profile PROFILE --region eu-west-1
    aws cloudformation delete-stack --stack-name Miaowtiply --profile PROFILE --region eu-west-1

The table stays, with every saved game in it. To delete those as well, **for good**, use the `TableName` from the first command:

    aws dynamodb update-table --table-name TABLE --no-deletion-protection-enabled --profile PROFILE --region eu-west-1
    aws dynamodb delete-table --table-name TABLE --profile PROFILE --region eu-west-1
